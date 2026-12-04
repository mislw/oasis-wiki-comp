---
source_type: knowledge
module: ugc-gameplay/mechanism
title: 碰撞/Overlap 触发/挂接（区域检测与物体挂接机制）
status: active
meta:
 verified: BP_Flag 夺旗旗子需求 PIE 全链路实测 + 官方 wiki（OverlapCheckAreaComponent）+ 官方模板蒸馏（pickup_coin.lua/TaskAndStory）三源交叉
 editor_project: UI 工程（单人 Listen Host PIE）
---

# 碰撞 / Overlap 触发 / 挂接

> 三个主题一体：**碰撞配置**决定"谁跟谁产生事件"，**Overlap 触发**决定"怎么收到事件"，**挂接**决定"物跟人走"。
> ⚠️ 本文档是 BP_Flag 一次需求踩了 5 个坑后的固化（绑定顺序反/KeepRelative 语义错/表现体碰撞卡死玩家/初始重叠不触发/位置滞后误判瞬移），每条坑都有对照实验实证。
>
> ⭐ 写入形态规范单源：agent-profiles/skills/ugc-basic-editor-ops/knowledge/property-write-toolset.md（ObjectToolset 优先，含标量）。

---

## 0. 区域检测选型决策树（先选层，再动手）

```
L1 官方封装组件 OverlapCheckAreaComponent —— 要"类型过滤/运行端可选/进出场成对回调"时首选
L2 裸 Sphere/Box + OnComponentBeginOverlap 委托 —— 简单"碰触即触发"（BP_Flag/BP_Coin B 变体走这层）
L3 账本扫描 / 主动查询 —— 拾取范围要动态成长（PickupRange 属性）或一次性检测
```

| 层 | 方案 | 适用 | 代价 |
|----|------|------|------|
| L1 | **`OverlapCheckAreaComponent`**（官方功能组件，wiki 有专篇） | 区域玩法（法术场/安全区/占点/检测区）：类型+通道过滤、S/C/双端可选、进出场/每次检测/开关 三类回调 | 需挂组件+编辑器配置 |
| L2 | 裸 `SphereComponent`/`BoxComponent` + `OnComponentBeginOverlap` 委托（§2） | 碰触即得道具/触发器（BP_Flag 拾取圈） | 自己管过滤与回调 |
| L3a | 账本扫描：pawn ReceiveTick 遍历 `GameState.UncollectedCoins` + `VSizeSquared < PickupRange²`（BP_Coin 官方 A 机制） | 拾取范围要被 Buff/升级动态改 | GameState 账本 + tick 扫描 |
| L3b | 主动查询：`UGCActorComponentUtility.GetOverlappingActorsWithPrimitiveComponent(Comp, Transform, ObjectTypes, ClassFilter, Ignore)`（双端） | 一次性判定"现在谁在圈内" | 每次调用即时结果，无事件 |
| L3c | 球体扫描（**排除发起者**）：`QueryOverlapActorsBySphereWithFinder(WCO, Finder, Origin, Radius, Channel)` → `FHitResult[]` | 无载体组件的动态范围检测：**不需要把发起者算进目标集**时（绝大多数：扫敌/扫友军但不含自己） | 实证用法：ugc-workflow-gamemode `capture-point.md:41` / `payload-escort.md:93`（占点/护送区域扫描；技能/Buff 侧"范围内友军周期挂 Buff"同构——Periodic ECA + 本 API + AddBuffByClass） |
| L3d | 球体扫描（**不排除任何人**）：`QueryOverlapActorsBySphere(WCO, Position, QueryType, Radius, ActorsToIgnore, ActorClassFilter, OutActors)` → `bool, AActor[]` | 目标集含发起者、或"场上所有单位"一视同仁时 | 官方 high 样例（`template::RE_RogueShooting/Skill1level1.lua`）：`QueryOverlapActorsBySphere(self, Loc, nil, 2000, nil, PlayerPawnClass, OutList)`——`QueryType` 传 nil、`ActorsToIgnore` 传 nil（=不排除）、`OutActors` 传表接收 |

### ⭐ L3c / L3d 选型：排不排除发起者（立）

| 我要… | 用 |
|---|---|
| 目标集**不含**发起者（扫别人，最常见） | **L3c** `…WithFinder`，`Finder` 传发起者 |
| 目标集**含**发起者 / 谁都不排除 | **L3d** 无 Finder 版 |

⛔ 要含自己就**换 L3d**，不要给 L3c 的 `Finder` 传 nil（无默认值标注，属未确权用法）。

⚠️ 两 API 已 VM 对齐（`tools/ugcvm/query_core.py` + `tests/test_query_core.py`）；其余查询族 API 未对齐，见 `VM_MANUAL.md`。

**L1 组件要点**（wiki `交互物/功能组件/OverlapCheckAreaComponent.md`）：
- 属性：BeginPlay 自动开始（不勾则 `self.OverlapCheckArea:StartCheck({self}, true)` 手动启）/ CheckType（**Event 固定频率 vs Tick 可调间隔**）/ RunSide（S|C|双端）/ ObjectTypes（如 Pawn，含子类）/ Overlap 组件（指定充当检测区的 Collision）/ 每次检测通知
- 回调三个：进出场（返回进入+离开的 Actors）/ 每次检测（返回范围内全部）/ 开启关闭
- ⚠️ **检测载具必须 CheckType=TICK**——载具移动不会主动触发其他 Actor 的 Overlap，需要主动去扫

---

## 1. 碰撞配置

### profile 速查（实测值）

| Profile | 行为 | 用途 |
|---|---|---|
| `PlayerTrigger` | CollisionEnabled=QueryOnly；对 **ECC_Pawn(通道 2)=Query(1) 响应**，对 WorldDynamic(1)=Ignore | 玩家触发区（BP_Coin 官方值；只检测不阻挡 ✅ overlap 可触发） |
| `NoCollision` | 全关 | **表现体专用**（旗子模型/特效外壳，见 §1.2 铁律） |
| `Trigger` | QueryOnly | 通用触发（BP_Coin Sphere 亦有此配置变体） |

运行时读法（Lua 可反射）：`comp:GetCollisionProfileName()` / `comp:GetCollisionEnabled()`（1=QueryOnly）/ `comp:GetCollisionResponseToChannel(通道号)`（**ECC_Pawn=2**，别传 1——1 是 WorldDynamic；返回 0=Ignore/1=Query/2=Block）。

### overlap 能触发的条件（缺一不可）

1. 检测方组件 CollisionEnabled 含 Query（QueryOnly 或 QueryAndPhysics）——**纯 Block 不产生 overlap 事件**；
2. 双方对彼此通道**都不是 Ignore**；
3. 至少一方 `bGenerateOverlapEvents=true`（Trigger 类 profile 默认开）。

### ⭐ 表现体无碰撞铁律

**挂在玩家身上/场景里纯展示的模型（旗子、装饰、特效外壳），必须 `NoCollision`。**
反面实证（BP_Flag）：旗杆 StaticMeshComponent 默认带模型碰撞，Attach 到 `spine_01` 后玩家被自身旗子的碰撞体卡住 → 摔死。修法：`BodyInstance.CollisionProfileName = "NoCollision"`。
同理**尺寸**：场景级模型（Bootcamp_FlagA 是 3m+ 大旗杆）挂人身上前必须按包围盒缩放（编辑器侧 `sm.GetBounds()` 在 PIE 环境可能返回垃圾值，用运行时组件 Bounds 或直接实测调 RelativeScale3D）。
**挂身缩放+偏移实操**（Attach 之后设，脱离时恢复 1,1,1—— CTF 实测）：
```lua
UGCActorComponentUtility.AttachToActor(flag, pawn, 2, 2, 2, '') -- SnapToTarget：先吸附
flag:SetActorScale3D({X=0.4, Y=0.4, Z=0.4})           -- 3m 旗杆 → 0.4 倍
flag:K2_SetActorRelativeLocation({X=-25, Y=0, Z=55}, false, {}, true) -- 背部偏移（-X=身后，Z 抬到背部高度）
```

**变体——在位需要碰撞、挂身时关**（实体在旗座/地面时要参与判定，仅挂身期间免碰撞）：挂接瞬间运行时切换 `actor:SetActorEnableCollision(false)`，回归/掉落时恢复 `true`（CTF 实测：不关则旗模型碰撞与玩家穿插，报「检测到单面墙」Server Error）。静态 NoCollision 配置满足不了"状态相关碰撞"时用这条。

---

## 2. Overlap 委托绑定（⭐ 本域最大坑区）

### 绑定姿势三档（全部实测）

```lua
-- ✅ 写法一：双参，函数在前 self 在后（官方 TaskAndStory/pickup_coin.lua 模板同款，实测可用）
sphere.OnComponentBeginOverlap:Add(self.Sphere_OnBeginOverlap, self)

-- ✅ 写法二：单参闭包（BP_Flag 实测可用；要捕获 self 时最稳）
sphere.OnComponentBeginOverlap:Add(function(OverlappedComp, OtherActor)
  self:OnSphereBeginOverlap(OverlappedComp, OtherActor)
end)

-- ❌ 写法三：self 在前函数在后 —— 静默无效！不报错、回调永不触发
sphere.OnComponentBeginOverlap:Add(self, self.OnSphereBeginOverlap)
```

**BP_Flag 对照实验实锤**：写法三跑了 20 分钟 overlap 零触发（玩家反复进出圈），换成写法二立竿见影。症状识别：**拾取/触发类交互完全无反应 + 无 LuaException + 无其他异常** → 第一 suspect 就是绑定顺序。

### 回调签名

```lua
function M:Sphere_OnBeginOverlap(OverlappedComp, OtherActor, OtherComp, OtherBodyIndex, bFromSweep, SweepResult)
  -- 常用前两参：OtherActor 判定进场者（UGCGameSystem.GetPlayerKeyByPlayerPawn(OtherActor) > 0 = 玩家）
end
```

### 初始重叠陷阱

**Spawn 时对方已在圈内不会触发 BeginOverlap**（UE 只在"进入瞬间"触发）。BP_Flag 实测：旗子 spawn 在玩家旁 120cm（半径 150 内），玩家不动 → 永不触发；玩家一动（哪怕传送出去再回来）→ 触发。
解法：① spawn 后主动 `GetOverlappingActorsWithPrimitiveComponent` 补一次初始判定；② spawn 在圈外靠玩家走进；③ 用 L1 组件的"每次检测"回调（天生无此问题）。

### EndOverlap 对称

进出成对需求（读条打断/区域内持续 Buff）绑 `OnComponentEndOverlap` 同款姿势，参考 `orchestration-patterns.md` 模式 7（PortalDoor 读条打断）。

---

## 3. 挂接（Attach）

> API 速查与官方 Socket 配置见 `object-component.md` §4/§4.1；本节写**机制层规则**。

### 前置三铁律

1. **挂接体 root 及全部组件 Mobility 必须 Movable**（UE 规则：Movable 只能挂 Movable 下；Static root 无法被挂走——**不能赌默认值，DSL/蓝图里显式指定**）。关联 `movement.md` §4 前置铁律。
2. **挂接体表现组件必须 NoCollision**（见 §1.2，否则挂人身上=人形碰撞陷阱）。
3. **网络同步三开关**（缺一客户端钉原地；DS 日志 `attachTo` 正常极具迷惑性—— CTF 旗实测）：
  三处全开 = 挂接关系才走 Movement 复制通道到客户端；单人 Listen Host 下 DS attach 即所见（无需此配置）。
  **配置实操**（ue_py，全部在蓝图资产层）：
  ```python
  # ①② CDO 两开关：走 generated class 的 get_cdo（Blueprint 对象无 get_cdo）
  cls = ue.load_class('/<工程>/Asset/.../BP_X.BP_X_C'); cdo = cls.get_cdo()
  # ❌ 旧（标量直赋，守卫放行但统一改 Toolset 风格）：cdo.bReplicates = True; cdo.bReplicateMovement = True
  from toolset_proxy import ToolsetProxy
  obj_ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')
  obj_ts.SetProperties(InstancePath=cdo.get_path_name(),
    ValuesJson='{"bReplicates": true, "bReplicateMovement": true}')
  # ③ Mobility：走 SCS 组件模板（注意 SCS_Node 无 GetName 方法，用 str(nd)；Mobility 枚举传 int：Movable=0）
  scs = bp.SimpleConstructionScript
  for nd in scs.RootNodes:
    # ❌ 旧：nd.ComponentTemplate.Mobility = 0；nd.ComponentTemplate.CollisionEnabled = 0
    obj_ts.SetProperties(InstancePath=nd.ComponentTemplate.get_path_name(),
      ValuesJson='{"Mobility": 0, "CollisionEnabled": 0}')
    # Mobility=0 Movable（Static 则 ReplicatedMovement 静默无效）；CollisionEnabled=0 纯表现体顺带 NoCollision（§1）
    # ⚠️ 组件模板 InstancePath 解析不到时按例外处理：直写 + compile_blueprint + 回读
  ue.compile_blueprint(bp); bp.save_package()
  # 回读校验（Toolset 返回的属性名列表 ≠ 写入成功）：
  # obj_ts.GetProperties(InstancePath=cdo.get_path_name(), PropertyNames='bReplicates,bReplicateMovement')
  ```
  改完**必须重启 PIE**（cook 缓存）；客户端验证旗跟随才算闭环（DS 端 attachTo 正常不代表同步通）。

### EAttachmentRule 语义（选错=旗子飞到天边）

| 规则 | 语义 | 用错症状 |
|---|---|---|
| **`SnapToTarget`** | 相对变换清零，**直接吸附到挂接点/socket** | ✅ "扛在背上/戴头上"的语义 |
| `KeepRelative` | 保留挂接前的相对变换 | ⚠️ 官方 TestRequire3 样例用它是因为两 Actor 本来就摆好相对位置；**世界坐标生成再挂接的物**用它 = 旗子保持"以玩家为原点 + 原绝对坐标偏移"飞到天边 |
| `KeepWorld` | 保持世界位置换算 | 挂接瞬间不跳变 |

```lua
-- 背旗标准姿势（BP_Flag 实测）
UGCActorComponentUtility.AttachToActor(self, Pawn,
  EAttachmentRule.SnapToTarget, EAttachmentRule.SnapToTarget, EAttachmentRule.SnapToTarget,
  "spine_01")  -- Socket 真名来源：UGCPlayerPawn CDO 的 MeshSocketSelectorConfig（head/spine_01/calf_r）
-- 校验：local Parent = self:GetAttachParentActor()
-- 掉落：先 GetRootComponent(self) 再 DetachFromParent(root, true, true) ⚠️ Detach 收组件不收 Actor
```

### 挂接后的位置采样陷阱

**`K2_SetActorLocation(bTeleport=true)` 后位置更新滞后一帧**——挂接/拾取瞬间对 Pawn 快照 `K2_GetActorLocation()` 可能拿到旧坐标（BP_Flag 实测：拾取前传送 600cm，Pickup 里快照拿到传送前位置 → 0.2s 后瞬移检测误判 dist=600 掉旗）。
解法：**事件处理里不急着快照，首个定时器 tick 只记录不判定**（`LastCarrierPos = nil`，tick 里 nil 分支纯记录）。

---

## 4. 坑速查表（症状 → 根因）

| 症状 | 根因 | 修法 |
|---|---|---|
| overlap 完全无反应，无任何报错 | `Add(self, fn)` 参数顺序反 | `Add(fn, self)` 或单参闭包（§2） |
| 玩家碰旗子被卡死/摔死 | 表现体默认碰撞 + 尺寸未缩 | NoCollision + 按包围盒缩放（§1.2） |
| 旗子挂上后飞到天边/远离玩家 | KeepRelative 用在了世界坐标生成的物体上 | SnapToTarget（§3） |
| spawn 在玩家脚下却不触发拾取 | 初始重叠不产生 BeginOverlap | 主动查询补判/圈外 spawn（§2） |
| 拾取瞬间瞬移检测误判 | K2_SetActorLocation 位置滞后一帧 | 首 tick 只记录不判定（§3） |
| 检测不到载具 | 载具移动不触发他人 overlap | L1 组件改 CheckType=TICK（§0） |
| `UE.LoadClass(路径)` 返回 nil | 路径缺 `.Name_C` 后缀 | 完整类路径（挂接相关链路常见） |
| DS 端 `GetAttachParentActor` 正常但客户端物钉在原地不跟随 | bReplicates / bReplicateMovement / Mobility 三开关缺一 | 蓝图 CDO 三配置全开（§3 铁律 3） |
| 挂身后弹「检测到单面墙」Server Error | 挂身模型碰撞未关 | 挂接时 `SetActorEnableCollision(false)`，脱离恢复（§1.2 变体） |
| `IsGenerateOverlapEventsEnabled`/`GetOverlapCount` 调用 nil | 非 UFUNCTION，反射不到 | 用 profile 判定或 GetOverlappingActors 主动查询 |

---

## 关联机制

- `object-component.md` §4/§4.1：Attach 三件套 API 速查 + 玩家可挂接 Socket 官方配置
- `movement.md` §4：组件 Mobility 铁律 + 物件移动与位置同步选型
- `pickup.md`：地面拾取物（掉落/采集/Wrapper 体系——与本文档"碰触触发"互补）
- `network.md`：挂接/状态的跨端同步（Rep 三件套）
- wiki `交互物/功能组件/OverlapCheckAreaComponent.md`：L1 组件官方专篇
