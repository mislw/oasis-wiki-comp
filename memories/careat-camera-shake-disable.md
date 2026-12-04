---
name: careat-camera-shake-disable
description: CarEat 震屏来源不是炮弹：受击 DamageShakeClass + 怪物爪击 PESkillTask_CameraShake；全局禁用走 Custom1
metadata:
  node_type: memory
  type: project
  originSessionId: 32e9e5dc-f99c-4b84-92d9-ad79b7b4f1aa
  modified: 2026-11-30T01:21:08.147Z
---

2026-11-26 排查「炮弹震屏还在」，结论：**炮弹链路里没有震屏**。

- 战车炮技能 `Skill_CarCannon` 的任务只有 `PESkillTask_LaunchProjectile` 和 `PESkillTask_SelectTargets`；`CarCannonShell` / `BP_TurretShell` 的 `ActionTypeSet`、`ReplicatedActionEffect` 都是空的；炮塔只转炮管、播动画。
- 实际两处来源：
  1. **受击震屏**：玩家 Pawn 的 `DamageShakeClass = /Game/Arts_Player/Characters/Shake_Camera/CS_DamageCameraShake1`，官方角色默认，项目没覆盖，Scale 0.2。
  2. **怪物爪击技能震屏**：`Asset/Blueprint/Prefabs/Skills/PESkill_Monster_Claw` 的 `CastSkill_01` 里有 `PESkillTask_CameraShake`，用 `CameraShake_UGC_Random`，Scale 0.15，目标类型 `选中目标`，挠到玩家就震镜头。引用它的怪：`BP_TestMonster`、`BP_Monster_Car`。
- 客户端日志判据：`ClientPlayCameraShake` 66 次全部成对出现、时间差 0~30ms，一对就是「受击 + 爪击」。

**关法**：
- 怪物那半归黄哥：技能编辑器删/停 `PESkillTask_CameraShake`，或把目标类型改成「释放者自身」。
- 受击那半：清 `DamageShakeClass`，或用全局相机层禁用。
- 当前落地的是全局兜底：`UGCPlayerPawn:UpdateCameraShakeDisable` 在 `ReceiveTick` 里每帧 `PlayerCameraManager:SetCameraShakeDisabled(ECameraShakeDisableReason.Custom1)`，第一次压住时 `StopAllCameraShakes(true)`；开关在 GlobalConfig（原 `UGCPlayerPawn.lua` 顶部 `CONFIG_CAMERA_SHAKE_DISABLED`，11-27 配置迁移后随其他 CONFIG 进了 GlobalConfig）。副作用：爆炸、开炮等本来想保留的震屏也一起没了。
- 要精细化就改成「只在受击回调里停当次」，不要全局禁用。

相关 [[careat-camera-and-view]]、[[careat-carcannon-autotarget-damage]]、[[careat-hurt-smoke-particle]]。
