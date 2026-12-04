---
name: careat-boost-skill
description: CarEat 加速技能从 RPC 改成独立技能 Skill_CarBoost（自动油门+车头车尾粒子），以及 CONFIG 大迁移
metadata:
  node_type: memory
  type: project
  originSessionId: 149cd2ee-dee1-429b-ace2-6a2c2c3dc18d
  modified: 2026-11-30T01:21:08.118Z
---

CarEat 加速技能 2026-11-27 从「按钮 + ServerRPC」改成独立技能。

**旧实现**：`MainUI` 点按钮先本地扣 CD，再 `ServerRPC_Boost`；服务端把 `UGCGeneralMoveSpeedScale` 乘 1.8 写回，2 秒后写回旧值，冷却 8 秒。参数是 GlobalConfig 的 `BoostSpeedScale` / `BoostDuration` / `BoostCD`。没有任何表现，只有 HUD 灰环。

**新实现（已 PIE 验证）**：
- 资产 `Asset/Blueprint/Prefabs/Skills/Skill_CarBoost.uasset`，逻辑全在 `Script/Blueprint/Prefabs/Skills/Skill_CarBoost.lua`。
- 激活时置 `playerPawn.bSkillAutoDrive = true`；`UGCPlayerPawn:UpdateCarDrive` 里当 `InputSize < 0.01` 时接管油门（`RawThrottle=1, Steer=0`），玩家一推杆立刻交还摇杆。`StopBoostAcceleration` 清标记。
- 删掉了 `UGCPlayerController` 的 `ServerRPC_Boost` 和冷却字段；`MainUI` 改接技能实例和图标；GlobalConfig 删旧三项只留注释；`ReferenceAssetList.txt` 登记车头/车尾粒子；`UGCLuaBindFiles.txt` 登记 `Skill_CarBoost.lua`（编辑器自动写）。
- 注意：只在客户端本地按技能时置 flag。DS 直接 `ActivateSkill()` 不会回调客户端 `OnActivateSkill_BP`，GM/AI 代放技能要额外同步。

**粒子参数**（`Skill_CarBoost.lua` 顶部）：`FX_FRONT_SCALE=1.8`、`FX_REAR_SCALE=2.2`、`FX_REAR_INTERVAL=0.25`、`FX_FRONT_CM=340`、`FX_REAR_CM=-330`、`FX_HEIGHT=45`。车半长 490（车头端 +466、车尾端 -514），再往里收会插进车壳，约 250 是极限。
粒子路径：车头 `/Game/UGC/Repository/CG032/PVPTemplate/Arts_Effect/Particle/P_CG032_UGCPVP_Section_01`，车尾 `/Game/UGCLibrary/CG037/UGCGame/Skill/VehicleSkill/VehSkill_Sprint/Arts_Effect/Particle/P_CG037UGC_VehSkill_Sprint_01`。

**CONFIG 迁移（同日）**：`UGCPlayerPawn.lua` 顶部 86 个 `CONFIG_*` 全搬到 `GlobalConfig.lua`，按功能分 13 区（变身/驾驶/加速/碾压/模型动画/相机/场景/车痕/部件/炮塔/头部炮/动力核/主界面）。引用名一个没改，Pawn 只留一行 `require`，文件从 1253 行降到 1086 行。PIE 验证 86 个值全部读到、无 Lua 报错。

**遗留**：平台部件和头部部件的 `BuildPlatformParts` / `BuildHeadParts` 调用仍被注释（`parts=0`、`turrets=0`），炮塔挂点也依赖平台，六炮塔暂时不出；是改动前就有的状态。

相关 [[careat-car-movement-and-collision]]、[[careat-chariot-parts-design]]、[[careat-main-flow-status]]。
