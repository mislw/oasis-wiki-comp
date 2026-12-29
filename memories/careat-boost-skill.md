---
name: careat-boost-skill
description: Skill_CarBoost 独立技能+自动油门+车头车尾粒子；86 个 CONFIG 迁 GlobalConfig；12-03 已停用撞击伤害
metadata:
  node_type: memory
  type: project
  originSessionId: 149cd2ee-dee1-429b-ace2-6a2c2c3dc18d
  modified: 2026-12-21T00:48:20.000Z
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

**加速撞击伤害（2026-12-02 加，12-03 已停用）**：
- `Skill_CarBoost.lua` 曾加 `StartBoostDamage`：仅服务端，每 `HIT_INTERVAL=0.1s` 把车盒内怪按 `HIT_DAMAGE=30` 打一次，同一只怪 `HIT_COOLDOWN=0.5s`；范围用 `CarRig.Get` 的实测半尺寸，**不用** Buff 的 `CarBoxWorldExtent`（那是碾压余量，Y 768 远大于车宽 562，会隔空掉血）。
- 12-03 `2a8027990` 把 `self:StartBoostDamage()` 注释掉，改由车体碾压统一结算（攻击力 × 50%），技能不再额外扣血。函数体保留没删，要恢复只需打开那行。判怪条件里 `Monster.nSlot == nil` 排除车上炮塔（炮塔也是怪物模板）。

**车体碾压公式改了口径（2026-12-03）**：`UpdateCarRam` 从「基础值 + 速度×系数，再按车体大小归一」改成「战车攻击力 × `RamDamageRatio`（50%）」，车速低于 `RamMinSpeed` 不判定。见 [[careat-car-movement-and-collision]]。

**遗留**：2026-11-27 当时注释掉的平台/头部部件构建，到 12-03 已经整段删除，现在炮塔只走 `UGCPlayerPawn:UpdatePlatformTurrets`（服务端按炮位档位补建/清掉，挂了后跟车走，见 [[careat-car-model-config]]）。

相关 [[careat-car-movement-and-collision]]、[[careat-chariot-parts-design]]、[[careat-main-flow-status]]。

## 2026-12-24~25 补充：转向、HUD 特效
- **加速转向**（12-24，Codex）：加速期间转向倍率调到 3.5x 等；转向角用 `math.atan(y,x)`（UGC Lua 没有 atan2）。
- **加速 HUD 特效**（12-25）：新增 `CarBoostHUD.lua` + BoostFX 贴图，绑定在加速技能状态上；`SPEED_PEAK` 4.5 → 3.0。
- 12-03 起撞击伤害已停用（上文），加速本身不再带撞击伤害。
- 相关：[[careat-fx-audio-and-anim-fixes-2026-12]]、[[careat-progress-2026-12-29]]
