---
source_type: methodology
module: ugc-gameplay/mechanism
title: 移动运动机制（跳跃/移速/重力/冲刺/冲量/滑铲）
---

# 机制：movement（移动/跳跃/跑酷）

> 需求词：跳高 / 移速 / 重力 / 冲刺 / 滑铲 / 旗挂身上不跟随 / 背挂 / 持旗 / 挂到玩家身上 / 物挂人跟随 / 移动平台
> 引用方：跑酷/运动会/平台跳跃/竞速/背挂持旗（物挂人跟随）。解决「多段跳、跳高、移速、重力、冲刺、弹跳、滑铲 + 物件挂接跟随」的选型问题。

---

## 1. API 族（蒸馏 Farm PawnDoing 框架）

### 跳跃

| 能力 | 实现 | 说明 |
|------|------|------|
| 多段跳 | `Pawn.JumpMaxCount = N` | 直接改 Pawn 字段（Farm `SetJumpCount`） |
| 跳高 | `UGCAttributeSystem.SetGameAttributeValue(Pawn, "JumpZSpeed", Scale)` | 跳跃速度是**属性**（JumpZSpeed） |
| 读跳高 | `UGCAttributeSystem.GetGameAttributeValue(Pawn, "JumpZSpeed")` | — |

### 移速

| 能力 | 实现 |
|------|------|
| 走路/蹲伏/匍匐/疾跑速度 | `UGCPawnAttrSystem.SetWalkSpeedScale` / `SetCrouchSpeedScale` / `SetProneSpeedScale` / `SetSprintSpeedScale(Pawn, Scale)` |
| 速度乘/加 | `MulSpeed` = `GetWalkSpeedScale * Speed`；`AddSpeed` = `GetWalkSpeedScale + Speed` |
| 摇杆疾跑 | `UGCPlayerControllerSystem.EnableJoyStickSprint(PC)` / `DisableJoyStickSprint` |

### 重力 / 冲量（弹跳）

| 能力 | 实现 |
|------|------|
| 设置重力 | `Pawn:SetGravityScale(GravityScale)`（0.001 = 去重力） |
| 读重力 | `Pawn.STCharacterMovement.GravityScale` |
| 冲量（蹦床弹跳） | `Pawn.CharacterMovement:AddImpulse(Direction * Power, true)` |

### 冲刺（异步任务，高级）

```lua
-- UGCGameplayTaskSystem.PlayerPawn.Sprint.NewTask
-- 参数：SpeedCurve 速度曲线 / LaunchDuration 时长 / GravityScale 重力 / TurnSpeed 转向 / 碰撞阵营忽略
local Task = UGCGameplayTaskSystem.PlayerPawn.Sprint.NewTask(
  TaskOwner, Pawn, SpeedCurve, LaunchDuration, InitDirection,
  GroundSprintMode, TurnSpeed, GravityEnable, GravityScale, ...)
-- 需客户端+服务器同时调用才生效
```

### 滑铲 / 禁移 / 传送

| 能力 | 实现 |
|------|------|
| 滑铲 | `Pawn.IsOpenShovelAbility = true` |
| 禁移/启移 | `SetCinematicMode(not IsCan, ...)` / `SetCharacterMovementEnable(Pawn, CanMove)` |
| 传送 | `UGCPlayerControllerSystem.TeleportTo(PC, X, Y, Z)` / `GameplayTask_TeleportCharacter` |
| 瞬移 | `Pawn:SetClientLocationOrRotation(Loc, Rot, ...)` |

---

## 2. 运动会/跑酷机关资产（find_assets）

| 资产 | id | 分类 | 用途 |
|------|-----|------|------|
| 加速圈 | 1776 | 玩法 | 过圈加速 |
| 加速带 | 1777 | 玩法 | 地面加速 |
| 蹦床 | 1340 | 玩法 | 弹跳（配 AddImpulse） |
| 转杆 | 1338 | 玩法 | 单杠体操 |
| 滑索 | 1603 | 玩法 | 滑行 |
| 跳跃平台 | 1887 | 装饰 | 跳台 |
| 竞技场1/2 | 1602/1699 | 建筑 | 运动会场地 |
| 终点飘带 | 1306 | 装饰 | 终点判定 |

---

## 3. 关键规则

- 跳高/移速是**属性/缩放**，不是独立移动系统：跳高走 `UGCAttributeSystem`（JumpZSpeed），移速走 `UGCPawnAttrSystem.SetXxxSpeedScale`。
- `AddImpulse` 是蹦床/击飞/弹跳的通用冲量，需要 Pawn 的 `CharacterMovement` 组件。
- 冲刺 NewTask 是异步任务（GameplayTask），比改速度更高级（带速度曲线/重力/碰撞控制），但需双端调用。
- `UGCPawnAttrSystem.GetJumpType` 已废弃，跳高判断用 `UGCAttributeSystem` 属性。

---

## 角色速度/重力缩放（官方 TDM 基类 API， 源码核验）

```lua
Character:SetSpeedScaleSync(Scale)  -- 移动速度缩放（Sync 后缀=带同步；服务器调用）
Character:SetGravityScale(Scale)   -- 重力缩放（低重力玩法/按队伍差异化）
```

> 缩放值建议走 Cur/Max/Min 三值钳制（官方 TDM 参数表 `GetFinalValue` 范式，防房间设置滑条越界）。

---

## 4. 物件移动与位置同步选型（自 network.md 迁入）

> 查找意图归位：做"滑索/移动平台/受击弹飞球/往返门/**背挂/持旗/旗挂身上不跟随（物挂人）**"先查本节；网络复制层坑（抽动/时间源/精度）见 `network.md` §3.7。

### ⭐ 前置铁律：组件 Mobility 必须设 Movable

运行时要动 / 要同步位置的 Actor，其根组件（及参与运动的组件）**Mobility 必须 Movable**——蓝图默认 Static 组件，引擎拒绝运行时变换：`K2_SetActorLocation` / ReplicatedMovement / 运动组件驱动**全部静默无效**（不报错但就是不动）。编辑器 Blueprint 细节面板 → 组件 → Mobility 改 Movable。

### 三形态选型——先问"谁在动、怎么动"

| 形态 | 场景 | 做法 |
|------|------|------|
| **离散传送** | 传点/归位/跳变（无需平滑） | 服务器 `K2_SetActorLocation` / `SetActorTransform`（Set 族仅服务器语义），靠 Actor Replication 同步终值 |
| **引擎驱动运动** | 物理弹飞（受击球）/抛体飞行 | 蓝图勾 `Replicate Movement`（= `SetReplicateMovement(true)`），引擎同步位置/速度/旋转 + 客户端插值 |
| **脚本路径运动** | 矿车/空投/移动平台/滑索/往返门 | 官方 `CustomActorMoveComponent`（见下） |
| **挂接跟随（物挂人）** | 背挂/持旗/旗帜/挂件——物件 Attach 到角色/载具身上随其移动（⚠️ 方向＝物挂人，与交互物"玩家挂到挂接位/FakePossess"相反） | **三配置全开缺一不可**：bReplicates + bReplicateMovement + 根组件 Mobility=Movable——缺 Mobility 时 K2_SetActorLocation/ReplicatedMovement 全部静默无效（不报错但客户端不跟随）。CTF 持旗实证：三配置全缺 → 旗挂身上客户端不跟。Attach 时关自身碰撞防穿插：拾起 `SetActorEnableCollision(false)`，放下/归还恢复 |

### CustomActorMoveComponent（官方运动组件，cjugcwiki 功能组件文档）

| 端 | API / 参数 |
|----|-----------|
| S 端 | `StartMove` / `StopMove` / `SetPosition(InStart, InEnd)` / `SetGlideTime(GlideTime)`（定滑行时长反推速度）/ `SetMoveSpeed(InSpeed)` |
| S&C 端 | `IsMoving()` |
| 委托 | `ActorMoveEvent`（移动状态变化） |
| 细节面板 | `Rep Time`（移动同步频率）/ `Acceleration` / `Use NewAcceleration` / `Actor Start Look to Forward` |

> 完整落地范式（Spline 采样 + 5 态状态机 + 中断体系 + 挂载/脱离 + OwnerPC Replicated+OnRep）：交互物域 `reference-actors/BP_CustomMoveBase.md` + `STExtraMoveAlongZiplineActor.md`（滑索官方 Actor）。

### ✅ 已裁决：UGCPawnAttrSystem 整库废弃（源码实证）

trunk 源码 `ugc/UGCAPI/UGCPawnAttrSystem.lua` L1：`---@class UGCPawnAttrSystem @【废弃】角色属性系统接口库`——**全库每个函数都带"【废弃】请使用 UGCAttributeSystem"注释**（含 SetWalkSpeedScale/SetSprintSpeedScale/SetCrouchSpeedScale/SetProneSpeedScale/SetSwimSpeedScale 全族）。RAG 佐证官方 Wiki 同口径。

**裁定**：函数体仍完整实现（官方旧模板未迁移、功能可用），但**新代码一律走 `UGCAttributeSystem` 属性路径**（见 [[attribute]]）；本文件移速表保留仅作旧代码阅读参考。

## 关键规则

- 玩家 Pawn / 怪物移动由引擎 MovementComponent / AI 自带同步，**不手写位置 Rep**。
- **禁高频手动 Rep 位置字段自造插值**——用 ReplicatedMovement 或运动组件。
- 带宽优化先例（CG016 侦察鸟）：抛体飞行 0.2 秒后关服务器 `ReplicateMovement` 不再同步位置——"动的时候同步，稳了就关"。
- 起止点类配置属性（如 MoveStartLocation/MoveEndLocation）通常**不复制**，客户端须在 OnRep 回调里从源 Actor 重新取（STExtraMoveAlongZiplineActor 陷阱）。
- 网络复制层坑（联机抽动/时间源漂移/0.01 精度分歧/表现层分工）→ `network.md` §3.7。

---

## 自定义移动模式（GMP 范式， 补录）

给角色加"引擎外的移动模式"（飞行/贴墙/蹦床弹跳）的 UGC 正统路径是 **GMP 消息启动 CustomMovement**，不是 C++ 注册：

```lua
-- 依据 wiki《UGC Lua 开发技巧指南》:760-765（GMP.ObjectMessage.Broadcast 范式）
GMP.ObjectMessage.Broadcast(FlyingMovment, "Arts_Timeliness.CustomMovement.StartMovement",
              self.CustomMovementRequestParam, false)
```

- 主干语义参照：`ECustomMovmentMode` 60+ `CUSTOM_MOVE_SkillN` 槽位 + Push/Pop **堆栈** + Tag↔Mode 动态映射（源码注释明令"禁止私自加枚举，统一走 Tag"）——UGC 只暴露消息启动入口，槽位管理引擎自管。
- 蹦床样例（wiki《蹦床交互物蓝图详解》:58,90）：起跳用 CustomMovement + **到最高点重置重力与 CustomMovement**（还原成对，防永久滞空）。
- ⚠️ `UGCEntitySystem.SetTempCustomMovementMode`：**PIE 运行时确认不存在**（doluastring `~= nil` 探测 false，叠加 RAG+反射双查无）——勿用。UGC 侧确认入口 = 上面的 GMP 消息（wiki 实证）。
- ⚠️ 搬运红线：`RegisterCustomMovement / SetMovementMode(MOVE_Custom)` 是 C++ 主干 API（仅见 `wiki/cjbattle/`），**禁止当 UGC 能力写入文档**。
- 变身类"移动模式替换 + 还原"的完整组合 → `ugc-workflow-combat-skill/knowledge/transform-skill.md`。

## 攀爬/贴墙（补录）

UGC **有攀爬能力但此前零记载**（qa-record 12 条实证：开启攀爬、攀爬独立模式、隐藏攀爬键、攀爬时传送失败）。两条路线：

| 路线 | 做法 | 适用 |
|---|---|---|
| 官方攀爬 | 角色设置开启攀爬 + `PawnState.Action.Vault`（只读状态）+ qa 12 条坑（独立模式/隐藏键/传送互斥） | 通用墙面攀爬 |
| 自定义贴墙移动 | GMP CustomMovement 范式（上行）+ 变身组合（`ugc-workflow-combat-skill/knowledge/transform-skill.md`） | 贴墙行走类英雄技能 |

- 翻越/攀爬的**可编程控制**主干有（`EDoubleVaultState` 双段翻越 / MOVE_Custom Vault 分支），UGC 侧只有**只读状态**——主动触发走上面两条路线。
- 依据 wiki《UGC角色设置》:84,90 + 《UGC角色预埋状态、属性说明》:57 + qa-record 攀爬 12 条（gap-c13 B8/D4）。

## 运动物客户端平滑插值范式（补录，自 c14 B2）

需要**脚本自管运动物同步**时（DS 低频权威下发位置），客户端侧的正确范式（主干平滑组件 `UMoveableBaseSmoothComp`/`UObserverSmoothComponent` 语义蒸馏）：

```
DS：低频权威下发（运动器/OwnRep 位置，勿高频自造 Rep——movement.md §4 禁令仍有效）
Client：双帧缓存（前一次收到的位置/时间 + 本次的位置/时间）
  → 渲染位置 = 按时差在两帧间 Lerp（SmoothNetUpdateTime 内插值）
  → 偏差超阈值（瞬移/丢包）→ 直接 Snap 到最新
  → 静止收敛后停止插值（"动的时候同步，稳了就关"）
```

- 反面实证：`network.md:122` 路点运动器**仅联机**抽动（DS/Client 时间源漂移，TAPD 曾 reopen）——按本范式做时间源统一（用服务器时间戳而非本地 Tick 累计）。
- 复制量预算/同步形态 → `network.md`（互链：那边管"发多少"，本节管"收到怎么演"）。

## 关联机制

- `attribute`：跳高/移速本质是属性
- `input`：移动/跳跃/滑铲按键绑定
- `scene`：运动会机关资产摆放
- `world-play`：传送/瞬移同属移动控制
