---
name: careat-car-model-config
description: 一车型一行：车壳/车盒/胶囊/6 炮位挂点/主炮/车痕/PartMounts 挂件点；胶囊 500/250、悬挂骨会跟轮子转、R_hang4 与 1 号炮位冲突
metadata:
  node_type: memory
  type: project
  modified: 2026-12-21T00:48:20.000Z
  originSessionId: f9ca26ab-d1c9-48e9-8241-799a9ef5e38a
---

2026-12-01 换皮卡模型时把车型相关配置从 `UGCPlayerPawn.lua` 抽成 `Script/GameConfigs/CarModelConfig.lua`，12-02 继续通用化（那次 `UGCPlayerPawn.lua` 净删约 650 行）。

**一个车型 = 一行数据**，字段：
- `szMesh` / `szAnim` / `MeshTransform`：车壳网格、动画、相对角色变换（美术原值；胶囊压矮的补偿由变身 Buff 按 `BoxExtent.Z` 自动加）。
- `BoxExtent`：车盒初值，也决定车壳和相机高度补偿；Pawn 量到车壳后会按实测包围盒重设车盒。
- `Capsule`：半径/半高，不填走 GlobalConfig 的 `CarCapsule*`；半高决定角色原点离地。2026-12-15 起 1~12 阶统一 **500/500**（2 阶缩小车 250/250 的占位已改回和 1 阶同尺寸，只换色，见 [[careat-car-model-upgrade-2026-12]]）。
- `PartMounts`：挂件挂载点预设（2026-12-11 加）。等级表 `PartBone` 填挂点名；`szBone` 不填就按挂点名当骨骼名，`Offset` 是相对该骨骼的模型坐标（厘米，乘车壳缩放前），`Rotation`/`Scale` 可选。`B_hang`/`C_hang` 是美术蓝图验证过的车体挂点，零偏移直接贴。
- `RigHalfSize`：网格包围盒不准的车型填实测半尺寸（装甲车网格比车身大一倍，填 310/233/175）。
- `tbTrail`：车痕后轮位置（相对车壳中心，`fRear` 负=车尾、`fSide` 左右、`fScale` 宽度）。
- `fTurretScale`：炮塔缩放，不填按平台倍率 × 车体尺寸算。
- `Mounts`：6 个炮位，**顺序全车型统一**：1 车尾右、2 车尾左、3 车身中右、4 车身中左、5 车头右、6 车头左（炮塔界面按这个顺序摆）。
  - 两种写法：`szBone`（车壳骨架挂点，炮塔底部贴骨骼）或 `tbOffset`（相对角色原点，X 车头 / Y 车右 / Z 炮塔底部高度）。
  - `fArcCenter` 索敌扇区中心（相对车头，正右 90、车尾 180），不填按挂点方位自动算；`fArcAngle` 张角；`fUp` 该炮位上下修正，会乘车体缩放。
- `MainTurret`：车顶主炮纯表现件（`szMesh` + 车壳骨骼 `szBone` + Offset/Rotation/Scale），双端本地建，不走 Actor 复制；细节见 [[careat-chariot-parts-design]]。

**取用**：`CarModelConfig.Get(nModelID)`（没有回落 `DEFAULT_ID`）、`CarModelConfig.IsCarMeshAsset(mesh)`（按网格反查车型）。

**换车型要动的地方**：加一行 Models → 确认挂点骨骼名/朝向 → 扇区按**实际方位**填（模型原生朝向可能和车头相反）→ `ReferenceAssetList.txt` 登记模型和动画 → 重启 PIE（核心 Pawn 不能 reloadlua）。

**坑**：
- 皮卡骨架 `L_`/`R_` 和车身左右是**镜像**的，`hang4` 在车尾、`hang2` 在车头；照 L/R 字面理解会左右反。
- 炮管朝向已由 `CONFIG_TURRET_YAW=-90` 保证对齐 actor +X，扇区别再额外加 180。
- `MeshTransform.Z` 是相对角色的原值，胶囊半高变化后由 Buff 自动补差，别手工重复补。
- 挂件别挂悬挂骨：`hang1`/`hang5` 会跟着轮子转，挂上去就"跟着轮子转"。`hang2/3/4` 被炮塔占用，`R_hang4` 同时是 1 号炮位（车尾左），挂件会和炮塔重叠。
- 挂件偏移别靠估：直接抄美术蓝图里摆好的骨骼坐标。2026-12-11 `Side_FL` 最后用的是 `Root_pk` + `(32.43, 15.26, 21.92)`（美术蓝图 R_hang4 原位），之前按悬挂骨 XY 估的 `Side_FR/RL/RR` 还没在 PIE 校准。
- `PartBone` 的挂点名要有语义：`Side_FL` 现在实际挂在车尾，改名前等级表 `Level_46` 也要同步。

**Why**：之前车型参数散在 `UGCPlayerPawn`、`BP_TransformCar`、`GlobalConfig` 三处，换一次车要改三个文件还容易漏。
**How to apply**：接到"换车/加车型/改炮位"先改 `CarModelConfig` 对应行，逻辑代码只在字段缺失时兜底；改完按上面的清单验一遍再 PIE。

相关 [[careat-chariot-parts-design]]、[[careat-car-movement-and-collision]]、[[careat-turret-add-type-sop]]、[[careat-turret-base-class-plan]]。
