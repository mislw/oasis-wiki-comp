---
source_type: methodology
module: ugc-gameplay/mechanism
title: 消息事件机制（广播/监听/事件解耦）
---

# 机制：messaging（消息事件）

> 引用方：全部玩法（事件解耦基础设施）。解决「跨模块通信、事件广播、监听解绑」的选型问题。

---

## 1. API 族（UGCGenericMessageSystem——**源码勘误版**）

| API | 签名 | 生效范围 | 用途 |
|-----|------|---------|------|
| 监听全局 | `ListenGlobalMessage(WorldContextObject, Message, Listener, Callback)` | 服务器&客户端 | 监听引擎内置消息（底层=**GMP.GlobalMessage.BindStatic/BindUObject**，见 §3） |
| 监听对象 | `ListenObjectMessage(ListenedObject, Message, Listener, Callback)` | 服务器&客户端 | 监听指定对象广播（底层=GMP.ObjectMessage.*） |
| 广播全局 | `BroadcastUserDefinedGlobalMessage(Message, ...)` | 服务器&客户端 | 广播自定义全局消息（可变参） |
| 广播对象 | `BroadcastUserDefinedObjectMessage(ListenedObject, Message, ...)` | 服务器&客户端 | 广播自定义对象消息（⚠️ 会**连发**一次同 Message 的全局广播，lua:138） |
| 注册消息 | `RegisterUserDefinedMessage(Message)` | 服务器&客户端 | 把 Message 塞进 UserDefinedMessages 表（仅登记，无校验回调） |
| 解绑 | `UnListenMessage(Listener, Message)` | 服务器&客户端 | 双轨：UserDefined 走 Lua 表移除；内置消息走 `GMP.Unbind(Message, Listener)` |

**⭐ 源码关键语义（勘误）**：

- **`Listener == nil` 的形态**：内置消息 BindStatic（回调首参=WorldContextObject 后的消息参数）；UserDefined 是"纯回调静态监听"（lua:95 `Listener and WeakObjectPtr(Listener) or nil`）。
- **⭐⭐ 派发形态两态（源码实证 lua:227-234，文档此前缺失——球球案参数错位事故根因）**：
 - `Listener` 有效 → `callback(listener, ...)`——**首参=listener**
 - `Listener == nil`（静态回调）→ `callback(...)`——**不带首参**
 - ⚠️ cb 签名必须与所传 listener 形态匹配：传了 listener 就写 `function(lis, a, b)`；不传就写 `function(a, b)`。**签名与形态错一位=参数整体右移，静默 no-op**。
- **⭐⭐ worldContext 有效性派发门禁（源码实证 lua:225-226，文档此前缺失）**：派发时逐监听器 `worldContext:Get()` + `UE.IsValid` 校验，**无效（含注册时传 nil）→ 该监听器静默跳过**。UserDefined 监听的 WorldContextObject **必须传有效 UObject**（官方范例传 self）。
- **⭐ 弱引用防泄漏**：UserDefined 监听表里 listener/worldContext 一律 `WeakObjectPtr` 包装，派发前 `:Get()` + `UE.IsValid` 校验——**Lua 强引用 UObject 会阻止 GC，导致 ULevel Package 残留、LoadMap 重进崩溃**（lua:196-197 注释原文）。
- **注册门禁静默吞**：Broadcast 前消息不在 UserDefinedMessages 表 → 只 print 不广播（lua:215-218）——"广播前需注册"的根因，且**不抛错**。
- **对象广播泄漏全局**（lua:138）：`BroadcastUserDefinedObjectMessage` 末尾无条件再广播一次 `BroadcastUserDefinedGlobalMessage(Message, ...)`——对象消息**全局监听者也会收到**，设计隔离时注意误收。
- **ListenGlobalMessage 双分支 + 未注册拒绝（PIE 实测补勘，修正 误读）**：
 - 已注册 UserDefined → 转发 `ListenUserDefinedGlobalMessage`（监听建立）→ 继续查内置表 → 查不到 **print warn + return nil**——**warn 是噪音，监听已建立**（lua:151-157）；
 - **未注册 UserDefined → warn + return，监听不建立**——**必须先 Register 再 Listen**；
 - ⭐ 官方工程实战用法（DefendOasis DailyTaskComponent 实测可用）= **直接调 `ListenUserDefinedGlobalMessage(self, msg, self, cb)`**（无查表分支、ctx/listener 都传 self），不走 ListenGlobalMessage。
- **ListenGlobalMessage ctx=nil = 无效桶（球球案 PIE 实证 + 源码双证，lua:203/225-226）**：监听存储时 `worldContext = WorldContextObject and WeakObjectPtr(...) or nil`（lua:203）；派发时 `UE.IsValid(worldContext)`（lua:225-226）——**ctx=nil → 存 nil → IsValid(nil)=false → 监听建立但永不派发、零报错**。球球案真机全哑根因（VM 曾宽容=最大假阳性）。✅ 正解：ctx 用 BeginPlay/ReceiveBeginPlay 捕获的 actor 本体（`self` 或模块级捕获）；⛔ 禁传 nil、也**禁依赖 `UGCGameSystem.GameState` 全局的就绪时序**（GameInit 0.5s timer 时刻可能未赋值）。VM 对齐：ctx=nil 绑定打 `GMP-CTX-NIL` trace 且永不派发。
- `UnListRemoteMessage`（**拼写就是 UnList**，非 UnListenRemoteMessage，lua:522）。
- 对局退出/LoadMap 前调用 `ClearAllListeners()`（lua:1024）清空全部 UserDefined 监听表，防上一局 WeakObjectPtr 残留——框架在退出链调用，自建监听也应遵守 §4 纪律。

---

## 2. ⭐ 四套体系总辨析（源码确权，替代旧三层说法）

```
跨端消息（唯一真跨网络）：RemoteMessage（ListenRemoteMessage/SendClientMessage/SendAllClientMessage/SendServerMessage）
               ↑ RemoteProcedureImpl.CallRPC（RAF 框架，走 PC RPC）
引擎内置消息（同端）：UGC.* 全家 → GMP.GlobalMessage.Broadcast（C++ 引擎侧广播）
               ↑ ListenGlobalMessage/ListenObjectMessage（GMP 桥）
用户自定义消息（同端）：RegisterUserDefined + BroadcastUserDefined* → 纯 Lua 表（不走 GMP）
进程内事件总线：UGCEventSystem:SendEvent / AddListener / RemoveListener（Lua 层派发，UI/玩法解耦主力）
```

| 体系 | 跨端 | 底层 | 典型用途 |
|------|------|------|---------|
| **RemoteMessage** | ✅ **S2C/C2S** | `RemoteProcedureImpl.CallRPC(PC, "CustomMessageManager", RPC名, ...)`（RAF） | DS→指定客户端推 UI 数据、客户端→DS 上报 |
| **GenericMessage 内置**（`UGC.*`） | ❌ 同端 | **GMP**（C++ 桥 `GMP.GlobalMessage/ObjectMessage`） | 监听引擎事件（武器/出生/死亡/GamePart） |
| **GenericMessage 自定义**（UserDefined） | ❌ 同端 | 纯 Lua 表（WeakObjectPtr） | 模块间同端解耦 |
| **UGCEventSystem** | ❌ 进程内 | Lua Delegate | UI 订阅刷新、状态机派发 |

**选型**：跨端 → RemoteMessage；对接引擎事件 → ListenGlobalMessage；同端模块解耦 → SendEvent 或 UserDefined 自定义消息。**主干侧 MLMessage（Message.lua）= GMP 的主干门面（BroadcastGlobal/BindGlobal/BindObject/UnBind*），UGC 玩法不要直接用**——GenericMessageSystem 已封装 GMP。

### 3.1 RemoteMessage 跨端 API（lua:314-524 源码）

| API | 方向 | 底层 RPC |
|-----|------|---------|
| `GetRemoteMessageHandle(Message)` | — | 句柄单例（RemoteMessageHandle，可 `:Listen/UnListen/SendClient/SendAllClient/SendServer`） |
| `SendServerMessage(Message, ...)` | C→S | `C2S_Reli_Send`（CallRPC on 本地 PC；服务器调用直接 return） |
| `SendAllClientMessage(Message, ...)` | S→所有C | `S2C_ReliMcast_Send`（遍历 GetAllPlayerController 逐 PC CallRPC） |
| `SendClientMessage(Message, PlayerKey, ...)` | S→指定C | `S2C_Reli_Send`（按 PlayerKey 取 PC） |
| `ListenRemoteMessage(Message, Callback, CallbackOwner)` | 双端 | 委托 `UGCDelegateUtility.CreateCommonDelegate`；**服务器监听回调首参=PlayerKey** |
| `UnListRemoteMessage(Message, Callback, CallbackOwner)` | 双端 | ⚠️ 拼写 UnList |

三个 RPC 名：`S2C_Reli_Send / S2C_ReliMcast_Send / C2S_Reli_Send`（RemoteProcedureImpl.RegisterRPCFunctions 注册，lua:450-451）。`Reli`=可靠通道（非多播尽力而为）。

### 3.2 引擎内置消息完整清单（源码 Messages 表实装详单，lua:561-965）

> 常量树：`UGCGenericMessageSystem.Messages.UGC.*`（禁裸字符串）。标注"对象"的表示 ListenObjectMessage 可指定 ListenedObject 过滤，不指定=全局收。

**玩家/角色族（服务器为主）**：
| 消息 | 参数 |
|------|------|
| `UGC.Player.PlayerEnter / PlayerExit / PlayerLost / PlayerReconnect` | `PlayerKey`（PlayerLost/Reconnect=掉线/重连，离场清理与重连恢复挂点） |
| `UGC.PlayerPawn.PawnSpawn` / `PawnRespawn` | `PlayerKey` |
| `UGC.PlayerPawn.PawnDefeat` | `VictimPlayerKey, InstigatorPlayerKey, DamageType` |
| `UGC.PlayerPawn.Pre/PostTakeDamage`（对象） | `Victim, DamageCauser, EventInstigator, Damage, FGameMagnitudeContext` |
| `UGC.PlayerPawn.Pre/PostRecoverHealth`（对象） | `RecoverValue, RecoveryInstigator, RecoveryCauser, RecoverTags` |
| `UGC.MobPawn.Spawn`（服务器&客户端，对象） | `MobPawn` |
| `UGC.MobPawn.Pre/PostTakeDamage`、`Pre/PostRecoverHealth`（对象） | 同上结构 |
| `UGC.MobPawn.PostBeKilled`（对象） | `MobPawn, Killer(Controller)` |
| `UGC.MobPawn.StateChange`（对象） | `MobPawn, OldState, NewState` |

**波次/刷怪族（服务器）**：`UGC.MobSpawner.WaveStart / WaveEnd`（`MobSpawnerManager, WaveIndex`）、`AllWaveEnd`、`AllMobDie`

**系统族**：`UGC.Game.GameStart / GameEnd`、`UGC.Client.MainUI.InitMainUI`（客户端，`PC`）、
`UGC.GamePart.GamePartLoaded` / `GamePartLoadedForPlayer`（**GetGamePartGlobalActor 的合法时机**，后者带 PC 区分客户端模块）、
`UGC.Attribute.GlobalAttrChanged`（对象=属性，`OwnerActor, AttrName, CurValue`）、
`UGC.LevelFlow.LevelBegin`（`CurrentStage`）/ `GameBegin`、
`UGC.Weapon.Fire/StopFire/BulletHit/Reload/ScopeIn/ScopeOut/SwitchWeapon/PostEquipWeapon`（参数序见 weapon 域 events.md）、
`UGC.Task.TaskCreated`（对象）、`UGC.PersistEffect.Apply/UnApplyPersistEffect/ChangeState`（对象）、
`UGC.Team.TeammateLogin`（`PlayerKey, TeamID`）、
`UGC.AirDrop.SuccessfullyGenerated/Destroyed/PickedUpAirDrop`（`InsID[, Box]`）、
`UGC.TowerWave.WaveChanged/StateChanged/CountdownChanged`（客户端本地）/ `AllComplete` / `RequestRoundEnd`

**UserDefined 族常量表**：`UserDefinedMessages.UGC.UGCDSShutDownManager.DSCloseNotify`（`DSRemainingTime` 表参，DS 关停存档窗口）。

> KeyLog 埋点：`SetupUGCGMPKeyLogTracing`（PostGameStateSetDelegate 自动挂）给所有 `UGC.*` 前缀消息绑 trace 监听——PIE 里 `[GMP Broadcast]` 打印即内置消息触发实证。

---

---

## 4. 监听生命周期纪律

- **防重复监听**：同一 (Listener, Message) 重复 Listen 会叠加回调——注册前先 `UnListenMessage` 或用 `_initialized` 守卫（只注册一次）；
- **清理时机**：Actor 销毁/玩家离场/模式切换时按 Listener 批量解绑；Widget 侧监听随 `RemoveListener` 退订（ugc-workflow-ui/knowledge/ui-data-binding.md）；
- **LoadMap 前必清**：UserDefined 监听表持 WeakObjectPtr——上一局残留监听引用已销毁 UObject/ULevel 会致重进崩溃；框架层用 `ClearAllListeners()` 收口（lua:1024），玩法自建监听在退出链同步解绑；
- **RemoteMessage 回调首参差异**：客户端监听回调=消息参数；**服务器端监听回调首参=PlayerKey**（来源标识，lua:512 注释）——两端共用回调函数时注意参数错位；
- 广播参数跨端无效：GenericMessage 的参数只在同端回调可读——**跨端用 RemoteMessage（其参数经 RPC 序列化真实传输）**。

---

## 5. 典型范式

```lua
-- 注册 + 监听（服务端）
UGCGenericMessageSystem.RegisterUserDefinedMessage("MyGame.OnBossKilled")
UGCGenericMessageSystem.ListenGlobalMessage(self, "MyGame.OnBossKilled", self, self.OnBossKilled)

-- 广播（带参数）
UGCGenericMessageSystem.BroadcastUserDefinedGlobalMessage("MyGame.OnBossKilled", BossPawn, KillerUID)

-- 回调
function UGCGameMode:OnBossKilled(BossPawn, KillerUID)
  -- 掉落/结算/成就...
end
```

---

---

## 工具箱与补充（RAG 蒸馏）

- **LuaQuickFireEvent("GameEnd", self)**：快速事件触发（DFW GameEnd 实装）——与 `UGCEventSystem:SendEvent` 并存的另一事件入口，跨模块广播用；
- **UGCAsyncUtility.InsertItemIntoSequenceList**：时序逻辑链（条件满足→执行函数的异步编排），等待 GamePart 加载/Actor 就绪的标准工具（gamepart-access.md §2）；
- **内置消息命名空间常量**：不写裸字符串，用常量表取消息——`UGCGenericMessageSystem.UserDefinedMessages.UGC.UGCDSShutDownManager.DSCloseNotify`（DFW 实装形态）；
- 内置消息清单 += `UGC.Task.Level.Badge`（关卡徽章达成上报，BPC_LevelPack 监听）。

### 生命周期钩子与委托源（DefendOasis 实装）

```lua
-- 玩家登出钩子（GM 委托管理器单例）：任务进度保存/离场清理的标准挂点
UGCGameSystem.GetSTExtraGMDelegatesMgr().GetInstance().OnPlayerLogoutDelegate:AddInstance(Callback, Owner)

-- 虚拟货币增减委托（VirtualItemManager GamePart 的全局 Actor）：
local VIM = UGCGamePartSystem.VirtualItemManager.GetGlobalActor()
VIM.AddItemResultDelegate:Add(self.OnCurrencyAdd, self)   -- 加钱回调
VIM.RemoveItemResultDelegate:Add(self.OnCurrencyConsume, self) -- 扣钱回调

-- 大厅/对局模式分流（DefendOasis 登录任务用）：
UGCMultiMode.GetModeID() == EGameMode.Game  -- 玩法中？（否则是大厅）
```

---

---

## ⚠️ GMP 与 Unified 层（源码勘误）

- **GMP 与 GenericMessageSystem 是"包装"关系，非"并存不通用"**（勘误旧结论）：`Message.lua`（MLMessage）是主干侧 GMP 门面（`BroadcastGlobal/BindGlobal/BindGlobalStatic/UnBindGlobal` + `BroadcastObject/BindObject/BindObjectStatic/UnBindObject`，全部直调 `GMP.GlobalMessage/ObjectMessage.*`）；而 GenericMessageSystem 的**内置消息监听同样走 GMP**（lua:57/63/163/170）。区别只在：主干 MLMessage 直接裸用 GMP（无注册门禁），UGC 侧套了注册门禁 + WeakObjectPtr。**UGC 玩法仍统一走 GenericMessageSystem**，MLMessage 供主干/gameplay 域（如 CG35 双刀 GMP 监听）使用；GMP 的 `GMP.Unbind(Message, Listener/ID)` 支持对象或数字 BindID 双形态；
- GMP 桥本体（`GMP.GlobalMessage.Broadcast/BindUObject/BindStatic/UnBind`）是 C++ 暴露层——主干广播如 `"Arts_Timeliness.SuperPeople.SkillSucc"`、技能侧 `UAESkillAction_BroadcastGMPEvent` 都走它；UGC 内置消息能被 ListenGlobalMessage 收到，正是引擎 C++ 广播到 GMP 的结果；
- MLMessage 另有**系统通知**（DS→Client RPC `PC:ClientOnSystemNotify(Tag, Content, Level)`，`SendSystemMessageToPlayer/ToAll`，需 HasAuthority）与客户端 `ShowTip`（FancyTipTable 配置化提示）——UI 通知类需求的另一入口；
- **UnifiedUGCAPI / UnifiedUGCCore**（`ugc/Unified*` 33 文件）= Blockly 图形化积木脚本的 Lua 后端，**当前 WIP/原型阶段**——手写 Lua 玩法不要依赖该层。

---

## 主干事件系统三层补充（蒸馏，UGC 缺哪层补哪层）

| 层 | 语义 | UGC 现状 |
|---|---|---|
| **Delegate**（`common/Delegate.lua`） | 多播 + **广播前深拷贝防迭代时增删崩** + `xpcall` 隔离单监听异常 + `Compact` 惰性清扫失效 UObject（防调已回收对象崩） | ✅ UGCEventSystem 已具备 |
| **RoutedEvent**（`common/RoutedEvent/`） | "事件定义"与"对象实例"分离；`Tunnel/Bubble/Direct` 三种传播方向（Bubble 沿 `GetOuter` 冒泡）；**`bHandled` 责任链中断**（某层处理上层不再收）；监听挂对象 `__RoutedEventHandlerContainer__`（弱键防泄漏） | ❓ 需确认 UGC 是否支持"可中断传播 + 对象级监听容器"——**层级 UI/场景事件传播缺则补** |
| **GMP 双层总线** | GlobalMessage（全局）/ ObjectMessage（以 Target 为作用域）+ **BindID**（UnBind 传整数或 Listener） | ✅ 已被 GenericMessageSystem 内置消息链复用（§2）；主干直接用 MLMessage |

选型一句话：**对象内多播 → Delegate；父子/包含层级传播 → RoutedEvent；同端全局解耦 → SendEvent/GenericMessage；跨端 → RemoteMessage。**

---

## 关联机制

- `gamemode`：空壳状态机用消息解耦各阶段
- `quest`：任务进度上报（`UGC.Task.Player.Respawn` 等）
- `achievement`：成就进度监听全局消息
- `ugc-workflow-ui/knowledge/ui-data-binding`：SendEvent/AddListener 的订阅纪律（三段链的数据源侧）
