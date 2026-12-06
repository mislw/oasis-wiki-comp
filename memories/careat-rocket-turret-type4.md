---
name: careat-rocket-turret-type4
description: CarEat 火箭塔（Car_Turret Type=4）已接入并 PIE 验证；俯仰仍是 F/FU/FD 三档姿势，炮管连续瞄准待修，炮口骨骼只 A 档有
metadata:
  node_type: memory
  type: project
  originSessionId: 2142a19f-d5ef-465c-ac41-e3aed62b4556
  modified: 2026-12-06T15:10:00.000Z
---

2026-12-06 火箭塔按 [[careat-turret-add-type-sop]] 的「按类型分支」流程接入完成，PIE 验证通过：装炮、索敌、锁定、发射火箭弹、落点范围伤害、三档模型切换全部正常，Lua 零报错。**剩一件事没做：炮管连续瞄准**（用户明确要求「肯定也是需要炮管瞄准的呢」），明天接着修。改动都还在工作区未提交，由用户本人提交推送。

**改了哪些文件**：`BP_CarTurretPawn.lua`（模型/攻击动画/12 向动画/炮口骨骼/几何量/炮口特效/`IsRocketTurret`/`GetAimPoseKey`/`GetAimGeometry`）、`BP_TurretShell.lua`（尾焰特效 + `BindMuzzle` 改用炮塔自己的炮口骨骼）、`GlobalConfig.lua`（`TurretExplosion[4]=350`）、`TurretPanel.lua`（`ShowcaseTurretMeshByType[4]`）、`Car_Turret.uasset`（新行 4）；另含炮塔槽位拆到 `Script/Common/PlatformTurret.lua` 的重构。

**表行 4**：Name 火箭塔 / Type 4 / Quality 1 / Range 90 / Radius 1400 / AttValue 10000 / SkillValue 300 / SkillCD 2.5 / BurstCount 1 / Icon `/Game/UGC/Arts/Turret/Icon/Icon_UGC_HJT_A`，范围半径在 `TurretExplosion` 不在表里。

**资源**（根 `/Game/UGC/UGCMobile/Increase/CG035/Turret/Arts_Player/`）：模型 `Mesh/HJT/SK_UGC_HJT_A|B|C`；攻击动画 `Anim/HJT/UGC_HJT_Attack_A|B|C`；12 向动画 `Anim/HJT/HJT01|02|03/`，键名统一 F/FU/FD/R/RU/RD/L/LU/LD/B/BU/BD，B、C 档的 B/BU/BD 换成 RE/REU/RED，B 档 FU 用 `Skeleton_FU`；特效 `Arts_Effect/Particle/P_CG035UGCM_Turret_HJT_A_01`（开火，缩放 4）、`_02`（尾焰，缩放 6）、`_03`（攻击动画 notify）。

**HJT 骨架实测（1 倍模型）**：三档都只有 8~10 根骨骼，`Root → body → M_barrel → 各侧管`；**三档都有 `M_barrel`**（A 索引 2、B 索引 3、C 索引 2），所有炮管都挂在它下面，绕模型 X 轴转 = 俯仰，它是连续瞄准唯一正确的转轴。两侧管座 Z≈109、Y≈-8。

**两个待修点**：
1. 俯仰现在是贴片方案：`UpdateBarrelPitch` 火箭分支只按 `GetAimPoseKey()` 播 F/FU/FD 三档姿势（阈值 `TurretPoseUpAngle=20`、`TurretPoseDownAngle=-5`），不转骨骼。首版照 SBT 写骨骼补偿，HJT 没那些骨骼名，刷 `Invalid Bone Name` 就整段跳过了。修法：拷完姿势后量 `M_barrel` 与炮口连线的当前俯仰，差值绕模型 X 轴 `SetBoneRotationByName('M_barrel', ...)`（同 SBT 分支 `:557-567` 写法，量炮管方向那条线）；改完三档姿势可去掉或只留 F。注意 PoseableMesh 的 SetBoneRotationByName 只能在 tick 里调，tick 外批量调触发 Ensure 卡死客户端。
2. 炮口骨骼（A 档独有中心顶端骨骼，`BP_CarTurretPawn.lua:210` 字面量）在 B、C 档骨架里**不存在**（`skeleton_find_bone_index` 验证：A=3、B=-1、C=-1），2/3 档炮口闪光和 `BP_TurretShell:BindMuzzle` 会退化，需要按档位覆盖炮口骨骼。

**调参位置**：几何量 `TurretBoneByType[4]`（fPivotForward 20 / fPivotUp 109 / fBarrelLength 55，均 ×TurretScale）；俯仰范围/转速/初始角在 GlobalConfig `TurretPitchMin/Max/Rate/Idle`；瞄准/停火角 `TurretAimAngle/TurretStopAngle`、锁定 `TurretLockTime`。

**验证注意**：炮位 1 扇区 center=150°、arc=60（左前），靶子要按 `GetSectorConfig()` 方向生成；客户端用 `UGCActorComponentUtility.GetAllActorsOfClass` 找炮塔；`GetBoneLocationByName` 只有 `PoseableMeshComponent` 有。相关：[[careat-turret-model-sbt]]、[[careat-turret-shell-fx]]、[[careat-turret-add-type-sop]]、[[careat-turret-base-class-plan]]。
