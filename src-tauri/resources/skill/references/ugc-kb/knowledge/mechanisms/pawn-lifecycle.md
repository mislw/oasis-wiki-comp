---
source_type: methodology
module: ugc-gameplay/mechanism
title: 玩家状态机（倒地救援/背人搬运/FPP·TPP/复活族/无敌/死亡盒）
---

# 机制：pawn-lifecycle（玩家生命周期状态）

> 引用方：BR/战术射击/任何带倒地救援的玩法。解决「倒地-救援-濒死淘汰、背人搬运、视角切换、复活、无敌」的实现问题。

---

## 1. PawnState 状态切换族

```lua
HasPawnState(Pawn, State) / AllowPawnState(Pawn, State)   -- 查询/是否允许进入
EnterPawnState / LeavePawnState(Pawn, State)        -- 进入/退出（服务器）
DisabledPawnState(Pawn, State, IsDisabled)         -- 禁用某状态（锁跑/锁跳的底层）
SwitchPoseState(Pawn, PoseState)              -- 姿态切换（站/蹲/趴）
```

## 2. ⭐ 倒地救援系统（16 API，和平精英核心）

```lua
-- 救援配置（全部服务器）
SetRescueInterruptable(InPawn, bCanBeInterrupt, CanBeInterruptWhenOverRadius) -- 救援可否被打断（离开范围也算）
SetRescueOtherDuration(InPawn, Duration)          -- 救队友耗时
SetRescuingSelfCDTime(InPawn, CD)             -- 自救 CD（用自救物品）
ConfirmRescueOther(InPawn, InTargetPawn)          -- 开始救援
ConfirmRescueOtherImmediately(InPawn, InTargetPawn)    -- 立即救起（跳过时长——DefendOasis 倒地救援样板同款）
SetIsDirectlyDie(InPawn, bIsDirectlyDie)          -- 直接死亡（跳过倒地，如爆头/毒圈）
```

> 流程：受致命伤 → 进倒地态（见 pawn-state.md 的 Dying Tag）→ 队友 ConfirmRescueOther → Duration 计时（可被打断）→ 救起回战斗态；`SetIsDirectlyDie(true)` 的伤害直接跳过倒地。

## 3. ⭐ 背人/搬运系统（14 API）

```lua
SetCarryOtherEnabled(InPawn, bEnable)    -- 允许背人
SetBeCarriedEnabled(InPawn, bEnable)     -- 允许被背
SetCarryDetectRange(InPawn, Radius, Angle, Offset)  -- 背人检测范围（扇形）
ConfirmCarryOther(InPawn, InTargetPawn)   -- 背起
ConfirmPutDownCarried(InPawn)        -- 放下
InterruptCarry(InPawn, bIsCarrier)      -- 打断（承运方视角）
BreakAwayFromCarrier(InPawn)         -- 挣脱（被背方主动）
SetBreakAwayCooldown(InPawn, Cooldown)    -- 挣脱 CD
-- 状态查询
GetCarryState / GetCarryTarget / GetCarriedByWho / IsBeingCarried / IsCarryingOther
-- ⭐ 背负状态变化事件（服务器监听）
AddOnCarryStateChanged(InPawn, Callback, Context)  -- 回调 (Character, bIsCarrier, LastState, NewState)
RemoveOnCarryStateChanged(InPawn, Callback, Context)
-- ECarringState 枚举: None(0)/Waitting(1)/PuttingUp(2)/Carring(3)/PuttingDown(4)
-- 开始: LastState~=Carring → Carring(3)；结束: Carring(3) → None(0)（放下/脱离/自杀/中断全走这个转换）
IsCarriedByAI(InPawn)                -- 被 AI 背负（AI 扛人玩法判定）
```

## 3.5 ⭐ 搬运死亡盒子（CarryDeadBox，撤离玩法核心）

```lua
-- 全局开关（双写：GS.bEnableCarringDeadBoxFunction + CVar "Character.EnableCarringDeadBox"）
SetCarryDeadBoxEnabled(InPawn, bEnable)
-- 搬起/放下/中断（服务器；检测范围=扇形 Radius/Angle/Offset；放下检测=盒半边长/前向/向下三参）
ConfirmCarryDeadBox(InPawn, InTargetDeadBox)  -- InTargetDeadBox 是 PlayerTombBox
ConfirmPutDownDeadBox(InPawn)
InterruptCarryDeadBox(InPawn)
SetCarryDeadBoxDetectRange(InPawn, Radius, Angle, Offset)
SetCarryDeadBoxPutDownParams(InPawn, HalfExtent, ForwardDist, DownwardDist)
-- 状态查询（双端）
GetCarryDeadBoxState(InPawn) → ECarringState / GetCarriedDeadBox(InPawn) → PlayerTombBox / IsCarryingDeadBox(InPawn)
-- 事件监听（服务器）
AddOnCarryDeadBoxStateChanged(InPawn, Callback, Context)  -- 回调 (Character, LastState, NewState)
RemoveOnCarryDeadBoxStateChanged(InPawn, Callback, Context)
```

> ⭐ **官方注释原话铁律**：ConfirmCarryDeadBox 的返回值「**是否调用了 RPC，不代表搬起成功，需用 GetCarryDeadBoxState 验证**」——引擎级印证"接口调用 ≠ 行为成功"，搬运/救援类 API 一律状态回查。

## 3.6 描边与透视（客户端表现）

```lua
DrawOutline(InPawn, bIsDrawOutline, OutlineThickness, OutlineColor)  -- 玩家描边（内部挂 avatar
                    -- OnAvatarAsyncLoadingFinished 委托——异步外观加载完成后再描边，防覆盖）
AddOcclusionHighlight(TargetCharacter, Causer, Type, Color) → ID   -- 透视/穿墙高亮
-- EPEBuffOcclusionHighlightType: 仅 Causer 可见 / Causer 及队友可见 / 所有人可见；ID<=0 无效，移除用 ID
```

## 4. 复活族（与 parachute-respawn 两级出生配套）

```lua
RespawnPlayer(PlayerKey, RespawnDelayTime, IsDestoryAlivePawn, DestroyDelayTime) -- 单人
RespawnAllPlayers(RespawnDelayTime, IsDestroyAlivePawn, DestroyDelayTime)     -- 全员（回合重置）
SetDefaultPlayerSpawnPointSelectionMethod(Method, SpawnMethodInfo, PlayerStartInfo) -- 出生点选择（与复活点选择是两个 API！）
SkipSpawnDeadTombBox(PlayerPawn, bIsSkip)      -- 跳过死亡盒生成（BR 物资回收替代方案）
```

### 4.1 ⭐ 复活与状态清理语义（外网工程实证）

**两层结论——"复活清状态"分两层，别混**：

- **pawn 级状态免费清**：`RespawnPlayer(Key, 0, IsDestoryAlivePawn=true)` = 销毁旧 pawn 重建满血 pawn——血量/死亡状态/PawnState 随旧 pawn 消亡，引擎侧免费。
- **业务级状态必须显式重置**：背包/效果/商店/PlayerState/战斗 HUD 等挂 PC/PS 的对局数据，引擎不清——需业务钩子逐层重置（①对局数据钩子 ②PlayerState 重置钩子 ③HUD 回等待态钩子）。
- **重建后传送时序**：传送 API 传 StalePawn（旧 pawn 引用）参数，保"重建→传送"时序正确。
- **副本内读秒自复活范式**（玩法层组装）：死亡记录原地 → 读秒（可配）→ 到点 RespawnPlayer + 传送回死亡原地；读秒期间副本已结算/玩家已离开则放弃；全灭取消所有在途读秒；复活成功钩子恢复存活计数。
- 完整整机用法见 `gameplay-patterns/ectype-slot.md` §6（副本内自复活 + 退出复活双场景）。

## 5. 视角 / 无敌 / 外观速查

```lua
GetIsFPP/SetIsFPP(Pawn, IsFPP, bForce) / GetIsTPP/SetIsTPP  -- 第一/三人称（bForce 强制锁视角）
GetIsInvincible/SetIsInvincible(Pawn, Bool)          -- 无敌
HideBoneByBoneName(Pawn, BoneName, bHide)           -- 隐藏骨骼
SetAvatarVisibility(Pawn, bVisible, ExcludingAvatarSlot)    -- 整体外观显隐（可排除某部位槽）
ChangeAvatarMesh(Pawn, SkeletalMesh, bIsUseBoneRetarget)    -- 运行时换网格（骨骼重定向可开）
RecoverAvatarMesh(Pawn) / GetPartTypeSockets(Character)    -- 恢复 / 部位插槽查询
```

---

## 关联机制

- `pawn-state`：状态 Tag 层（Dying 等）与本机制的切换 API 配合
- `parachute-respawn`：出生/复活点两级配置
- `economy`：救援/复活的经济化包装见 gamemode `snippets/progression/respawn-economy.md`
- `camera-view`：FPP/TPP 与 ViewTarget 的组合
