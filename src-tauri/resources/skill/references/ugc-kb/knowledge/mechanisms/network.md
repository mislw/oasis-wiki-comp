---
source_type: methodology
module: ugc-gameplay/mechanism
title: 网络同步机制（Rep 属性三件套 / RPC 双向 / 私密分发）
---

# 机制：network（网络同步）

> 引用方：全域（任何跨端状态）。解决「DS→Client 属性同步、Client→Server RPC、点对点私密下发、监听 Host 差异」的问题。

---

## 1. 属性复制三件套（DS → 所有 Client 广播）

```lua
-- ① 蓝图 Lua 里声明 Replicated 属性（PS/GS/Actor 通用）
function UGCPlayerState:GetReplicatedProperties()
  return {"AliveState", "Lazy"}, {"LadderLevel", "Lazy"}  -- ⚠️ 必须返回 table+"Lazy"，纯字符串会静默失效
end

-- ② 服务器端：写字段 + 手动标脏
self.AliveState = UGCGameData.AliveState.Dead
UnrealNetwork.RepLazyProperty(self, "AliveState")

-- ③ 客户端：OnRep_Xxx 自动回调（属性名前缀 OnRep_）
function UGCPlayerState:OnRep_AliveState()
  UGCEventSystem:SendEvent("PlayerAliveChanged", self.PlayerKey, self.AliveState) -- 转事件总线给 UI
end
```

| 铁律 | 说明 |
|------|------|
| Lazy 标记必带 | `GetReplicatedProperties` 返回 **table + "Lazy"**；返回纯字符串会静默不复制（客户端恒旧值） |
| 写后必须标脏 | 只赋值不 `RepLazyProperty` 不同步 |
| OnRep 命名固定 | `OnRep_` + 属性名，引擎自动调 |
| Listen Host 单人 PIE | DS 即本机，OnRep **正常触发**（实测修正旧认知）；热重载后的 OnRep 不触发，需重启 PIE |
| 只读原则 | 客户端读 Rep 字段做表现，**绝不在客户端写**（写了不同步且下帧被覆盖） |

---

## 1.5 复制通道选型（定版）

**默认一律 Lua 声明制**（§1 三件套：`GetReplicatedProperties` + `RepLazyProperty` + `OnRep_Xxx`）。蓝图编辑器变量复制（`blueprint_add_member_variable` + `SetVariableReplication` + 编译资产）仅在"万不得已"三场景使用：

| 场景 | 为什么 Lua 通道不行 |
|------|-------------------|
| ① 引擎原生系统要读这个变量 | 行为树黑板（BlackboardKeySelector）/ 组件 UPROPERTY 配置 / 原生 UFUNCTION 参数，只认蓝图资产上的变量 |
| ② 蓝图 Graph（K2 节点）要连这个变量 | K2 节点引用的是蓝图成员变量，Lua self 字段反射不到 Graph |
| ③ 默认值要暴露在编辑器面板给策划改 | Lua self 字段不进 Details 面板 |

其余场景（纯 Lua 逻辑读写 + 跨端同步）**全部走 Lua 声明制，不动蓝图资产**。

> ⚠️ 两条通道勿混：Lua `self.XXX` 字段不进编辑器面板、无需编译；蓝图变量 Lua 也能读写但改声明必须重编译资产。同一个语义状态只声明一次，别两边各一份（双真相源）。

---

## 2. RPC 双向（UnrealNetwork.CallUnrealRPC 统一入口）

```lua
UnrealNetwork.CallUnrealRPC(LocalPC, TargetObject, "FuncName", args...)
-- 形态：Client 侧发起 = 调 Server 的 RPC_Server_Xxx；Server 侧发起 = 调目标客户端的 ClientRPC_Xxx
```

| 规则 | 说明 |
|------|------|
| **ServerRPC 必须白名单** | 函数必须在 `GetAvailableServerRPCs()` 返回字符串中（多个逗号拼一个串），**没登记客户端调不到（静默拒绝）** |
| **ClientRPC 免注册** | 不需要任何白名单声明（官方答疑 原话） |
| 第 1 参 = 本地 PC | SGLua 网络通道走 PC；第 2 参 = RPC 落点对象（任何 Replicated Actor，通常传目标自己） |
| 函数名严格一致 | 调用字符串必须与声明完全相同 |
| 服务器守卫 | ServerRPC 实现内 `HasAuthority()` 守卫，防客户端被反射直调 |
| **点对点私密下发** | Server 对指定 PC 的 ClientRPC 只有该客户端收到（PIE 实测：非广播通道，日志审计零泄漏） |

---

## 3. 私密分发 vs 广播（选型，PIE 实测定版）

```lua
-- ❌ 危险：写进 Rep 字段 = 全员可见（身份泄露）
GS.MurdererKey = key  -- 只要在 GetReplicatedProperties 里就广播

-- ✅ 正解：server 私有变量（不进 GetReplicatedProperties）+ 逐人 CallUnrealRPC
GS.InnerMurdererKey = key     -- server only
UnrealNetwork.CallUnrealRPC(pc, pc, "ClientRPC_RevealRole", role)
```

**PIE 反例实锤**：server 写 `GS.MM2TP_Inner = 'X'`（不声明 Rep）→ 客户端读到 `nil`。**「写字段 ≠ 广播」，不声明就不复制**——但同理，凡声明必广播，身份类数据永远不要声明。

---

## 4. 端判定的正确姿势

| 需求 | 用 | 别用 |
|------|-----|------|
| 我是不是服务器 | `self:HasAuthority()`（Actor/PC/PS 通用） | ~~UGCGameSystem.IsServer~~（存在但 Actor 语境优先 HasAuthority） |
| 服务器时间 | `UGCGameSystem.GetServerTimeSec()` | GetTimeSeconds（受时间膨胀，非真实时间） |
| 断线重连 | `PS.isLostConnection / isReconnected`（DFW 实装） | 自造心跳 |

---

## 3.5 子对象复制表（官方模板实证， ）

需要复制的若是**子对象列表**（SubObject），声明形态：

```lua
function MyActor:GetReplicatedProperties()
  return {"__SubObjectRepList", "Lazy"}  -- 子对象复制表专用键（Template_TopDown 实装）
end
```

> 用途：Actor 挂多个 Lua 子对象且需整体同步时，官方用该保留键声明；普通字段复制走常规三件套。

---

## 3.7 运动物的网络同步坑（；选型已迁至 movement.md）

> 移动方式选型（离散传送 / 引擎驱动 / 脚本路径）与组件 Mobility 铁律 → `movement.md` §4（按查找意图归位）。本节只留**网络复制层**的坑。

### 坑清单（实测）

1. **改了位置没反应/客户端不动**：第一排查组件 Mobility 是否 Movable（Static 组件运行时变换静默无效，铁律详见 `movement.md` §4）。
2. **路点运动器联机抽动**（submit-exp-00052 / 00364，TAPD 曾 reopen）：单机不复现仅联机。三层叠加根因：事件入队未及时消费（`HandleAllEvent` 应前置）/ while 循环未查暂停标记 / **DS-Client 时间源漂移**（DS `GetTimeSeconds` vs Client `GetServerWorldTime`）。修复必须**联机回归**单摆/缩放/变速等运动类型。
3. **位置同步精度**：DS/Client 位置差距 ~0.01 可致判定分歧（CG032 水体：DS 进了客户端没进，动画异常）——区域/碰撞判定留容差或以权威端为准。
4. **表现层分工**（开火车先例）：只同步队首权威位置，跟随者位置客户端动画处理——**同步最少的状态，其余推给表现层**。
5. **起止点无复制陷阱**（STExtraMoveAlongZiplineActor）：`MoveStartLocation` / `MoveEndLocation` 不复制，客户端须在 OnRep 回调里从源 Actor 重新取，勿直接读本地属性。

---

## 4.5 工程细节指针（gamemode 域）

Rep 的**工程细节**不在此重复维护，见 `{AGENT_ROOT}/skills/ugc-workflow-gamemode/knowledge/snippets/config/rep-sync.md`：子路径标脏（大表单字段）/ 高频字段独立成顶层 / ForceNetUpdate 即时推送 / [CS][S][C] 同步域标注法 / 写法 A（字符串多返回）官方存在但实测不可靠的证据。

---

## 5. 典型范式（组合）

```lua
-- Client → Server 上行（ServerRPC 白名单示例）
function UGCPlayerController:GetAvailableServerRPCs()
  return "RPC_Server_BuyItem,RPC_Server_Respawn"
end
function UGCPlayerController:RPC_Server_BuyItem(ItemID)  -- 客户端调用名必须与声明一致
  if not self:HasAuthority() then return end      -- 服务器守卫
  -- 校验 → 扣钱 → 发货（全 server 侧）
end
```

---

## 6. 复制量预算与膨胀防线（补录）

UGC 模式 **50 KB/s 硬上限**（服务端下发流量，不可改）。超限直接丢包 → 掉线断连。

**已实证事故**：`源仓库踩坑记录（未随包提供，结论已内联于本文）:29-33`——阵营数组 71 个成员全量同步 → 单包 25KB → 一口气吃掉一半预算 → 丢包断线。

### 膨胀防线（主干增量同步语义 → UGC 设计口径）

主干对大数组用 DirtyPool + 增量 RPC + 槽位复用（`FIncNetArrayNew`），移动用坐标分块压缩（`FRepMovementNew`）——UGC **无增量复制 API**，只能靠设计：

| 防线 | 做法 |
|---|---|
| 拆小字段 | 大 table 拆成多个小 Replicated 变量；改谁标谁（`RepLazyProperty` 单字段标脏），别一个变量背着全家桶 |
| 高频字段独立 | 变化频繁的字段（倒计时/坐标）单独一个 Rep 变量，避免带动大结构整体重发 |
| 降频 | 秒级以下的变化聚合到 0.5~1s 一次（Timer 节流，→ `performance-tick.md`）；位置类走运动器自带同步（→ `movement.md` 插值范式） |
| 点对点 | 只与相关玩家的通信走定向 RPC（CallUnrealRPC 指定目标），不上广播 |
| 数值瘦身 | 列表存 int/短串，渲染资源（材质路径等）客户端查表，不进 Rep |

### 可操作阈值（经验口径）

单条 Replicated 变量变更单包建议 < 2KB；全工程稳态流量按 50KB/s 倒推（每秒至多 ~25 个 2KB 变更）。`[待验证]`：编辑器是否有网络统计面板可直接看实时 KB/s（wiki 弱网工具/性能工具目录）。

## 4.6 断线重连（创作侧动作清单， 补录）

`PS.isLostConnection / isReconnected` 检测（本篇 §4）之外，**重连瞬间引擎只补最终值**：

| 重连后必做 | 原因 |
|---|---|
| UI 全量刷新 | OnRep 只给最新值，中间变化收不到——UI 别假设收到了"过程" |
| 本地 RPC 状态重推 | Client 端 RPC 态随断线丢失，需要 DS 主动重发（进 `UGC_InitializationCompleteEvent` / `UGC.Player.PlayerReconnect` 监听里做） |
| 玩法状态机禁依赖中间态 | 只依赖"当前值"驱动（幂等），不做"从 A 到 B 的过程"假设 |
| 背包/相机等组件重取 | 组件引用失效 → Timer 延迟重取（→ `backpack.md` §5 坑 2：重连延迟 ~3s 重绑） |

- 详细机制与 wiki 全文指针：wiki《UGC网络重连机制使用指南》+《网络重连》（主干两阶段接口 + `bHasDataNeedToRecover` 缓存后转发语义作参照）。
- 弱网模拟验证 → `contracts/debug.contract.md` 弱网回归段（PktLoss/PktLag 等指令现成）。

---

## 关联机制

- `blackboard-selection`：跨端"数据放哪"的选型索引（BT 黑板/Rep/Tag 对照）
- `messaging`：单端内解耦用消息/事件系统；**跨端一律 RPC + Rep**（消息系统不跨网络）
- `backpack`：所有增删必须服务器侧（本机制的直接应用）
- `archive`：SavePlayerArchiveData 仅服务器
- `ugc-workflow-ui/knowledge/ui-data-binding`：OnRep → 事件总线 → UI 刷新的完整链
- `economy`：余额字段同步遵循本机制三件套
