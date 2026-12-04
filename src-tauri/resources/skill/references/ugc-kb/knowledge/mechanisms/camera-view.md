---
source_type: methodology
module: ugc-gameplay/mechanism
title: 相机与视角（ViewTarget 双姿势 / 视角限制 / 等待生成范式）
---

# 机制：camera-view（相机与视角）

> 引用方：观战/大厅相机/载具视角/切场景演出。解决「切视角、限制视角、等相机 Actor 就绪」的问题。

---

## 1. 切视角双姿势（选型）

| 姿势 | API | 端 | 适用 |
|------|-----|-----|------|
| **A. PC 原生** | `PC:SetViewTargetWithBlend(CameraActor)` | 客户端（本地视角） | 大厅镜头/演出镜头/本地观战 |
| **B. PawnSystem 封装** | `UGCPlayerPawnSystem.SetUpSubViewTargetServer(InPawn, bSetUp, TargetActor, BlendTime)` | **服务器生效** | **死亡观战**（DS 权威把死者视角交给观战目标，网络同步无需客户端配合） |

```lua
-- 姿势 A 官方实装（DefendOasis 大厅相机，含"等 Actor 生成"范式）：
local PromiseFuture = require("common.PromiseFuture")
PromiseFuture.New():Set(function(P)
  while true do
    local PC = UGCGameSystem.GetLocalPlayerController()
    local CameraActor = UGCActorComponentUtility.GetAllActorsOfClass(UGCGameSystem.GameState, self.LobbyCameraClass)[1]
    if CameraActor then
      PC:SetViewTargetWithBlend(CameraActor)   -- 原生 UFUNCTION，带 Blend 过渡
      return
    else
      P:Yield()                  -- 相机还没生成 → 挂起下轮再试
    end
  end
end):AutoResume()
```

**PIE 实测（姿势 B）**：切 GameState → 客户端 `PC:GetViewTarget()` 即可读；复位=切回自身 Pawn；`bSetUp=false + Target=nil` 会抛错（详见 snippets/social/role-concealment-spectate.md）。

---

## 2. 视角限制（载具 FPP 案例）

```lua
-- PC.PlayerCameraManager 上的视角限制字段（UGCCameraManagerSystem 封装读取）
local pitchMin = UGCCameraManagerSystem.GetInVehicleFPPViewPitchLimitMin()  -- 载具第一人称 Pitch 下限
-- 同族：GetInVehicleFPPViewPitchLimitMax 等
```

---

## 3. 调试可视化（相机/布点排查利器）

```lua
UGCDebugSystem.DrawDebugCoordinateSystem(AxisLoc, AxisRot, Scale, Duration) -- 画坐标系（Scale 缺省 100）
-- 同族 DrawDebug*：PIE 下排查相机朝向/落点/区域边界的标准工具
```

---

## 3.5 交互物占用期视角接管（拍照点/展示位/驾驶位通用， 补录）

"玩家被交互物 FakePossess/占位期间，镜头切到交互物的相机；退出后归还"——三相机模式 + 两种落地姿势：

### 主干三相机模式（语义参照）

| 模式 | 载体 | 典型参数 |
|---|---|---|
| 等待相机 | 交互物上 SpringArm + Camera | 臂长 300，Yaw ±75 / Pitch ±45（VisitTemplate） |
| 序列相机 | CineCamera（状态序列驱动） | 拍照/演出推拉镜（FocalLength/Aperture 可配） |
| 自由相机 | FreeCameraConfig | 自由观察 |

自动激活语义：视角切到交互物时 `BecomeViewTarget` **自动激活全部 Arm**（`bAutoActiveArm` 可关）——主干 `UActivitySpringArmComponent` 在 UGC 蓝图组件列表的可见性 `[待验证]`（编辑器 AddComponent 搜类名）。

### UGC 两种落地姿势（三选一决策）

| 姿势 | API | 端 | 适用 |
|---|---|---|---|
| 本地切换 | `PC:SetViewTargetWithBlend(Target, ...)`（§1） | 客户端 | 单机体验类（拍照位）：占位者各自本地切，最简单 |
| DS 权威 | `UGCPlayerPawnSystem.SetUpSubViewTargetServer`（§1） | 服务器 | 需要所有旁观者也看到"谁被展示"（颁奖台/舞台） |
| 交互物自带 Arm | `UActivitySpringArmComponent` + `bAutoActiveArm` | 跟随 ViewTarget | `[待验证]` 组件可见后，做"挂在交互物上的电影位" |

### 占用期接管 + 退出归还的时序

```
占位开始（OnPossess_Wait）──▶ 切视角（姿势二选一）
   │
演出/等待中（视角归交互物相机）
   │
退出（OnUnPossessWithReason，Reason 分支见 lua-patterns §5.6③）
   └─▶ 归还视角：SetViewTargetWithBlend(玩家 Pawn) / LeaveSubViewTarget
```

⚠️ 归还必须覆盖**所有退出分支**（含中断/断线）——把"还镜头"写进 `OnUnPossessWithReason`，不要写在正常流程末尾（中断就漏了）。

- 拍照舞台完整素材（Position0~3 + CineCamera 参数）→ 交互物域 `reference-actors/BP_DatangTakePhotoPosBase.md`
- 第几人称切换 → `fpp-perspective.md`（本篇管"镜头看谁"，那篇管"第几人称"）

## 4. 选型决策

| 场景 | 用 |
|------|-----|
| 死亡观战（DS 权威） | 姿势 B（SetUpSubViewTargetServer） |
| 大厅/结算镜头（纯本地表现） | 姿势 A（SetViewTargetWithBlend）+ PromiseFuture 等待 |
| 相机 Actor 还没生成 | PromiseFuture while+Yield 轮询（官方形态，别手写 SetTimer 轮询） |
| 载具内视角上下限 | PlayerCameraManager 的 PitchLimit 字段族 |

---

## 关联机制

- FPP/TPP 视角切换：`UGCPlayerPawnSystem.Get/SetIsFPP·SetIsTPP(Pawn, b, bForce)`（pawn-lifecycle.md §5）
- `pawn-lifecycle`：倒地救援/搬运与观战视角的玩法组合

- `world-play`：寻路导航（相机跟随的邻居能力）
- `vehicle`：载具视角限制的应用场景
- `snippets/social/role-concealment-spectate.md`（gamemode）：姿势 B 的 PIE 实测全记录
