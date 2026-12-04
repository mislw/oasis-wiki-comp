---
source_type: methodology
module: ugc-gameplay/mechanism
title: 玩家 Pawn 组件地图（60+ 组件分类速查）
---

# 机制：player-pawn-components（玩家角色组件地图）

> 玩家角色 Pawn（和平 3C）上 60+ 组件的分类速查。定制角色行为前先查这张图找对应组件。

---

## 必须关注（玩法定制高频）

| 组件 | 职责 | 关联机制 |
|------|------|---------|
| `AttrModifyComp` | 角色属性及属性修改 | attribute.md |
| `PersistClientStateComponent` | 技能2.0：技能/状态互斥/输入映射 | pawn-state.md / combat-skill skill-input |
| `STCharacterMovement` | 角色移动（CustomMovementManager 击退等自定义运动模式在此配） | on-hurt-effects.md |
| `OnHurtComponent` | 受击效果 | on-hurt-effects.md |

## 按模块速查（按需关注）

| 模块 | 组件 |
|------|------|
| 碰撞 | CapsuleComponent（移动检测）/ ProneBoxComponent（匍匐）/ SecondCapsuleCollision / HitBox_Stand / HitBox_Prone |
| 模型 | MeshContainer（父组件）/ Mesh（第三人称）/ NewFPPMesh（第一人称） |
| 相机 | CustomSpringArm / STExtraScopeSpring（开镜）/ NewFppSpringArm / ShoulderCameraOffset（肩射挂点）/ CameraSettingComponent |
| 濒死救援 | NearDeatchComponent（濒死行为，注意拼写）/ RescueOtherComponent（救援行为） |
| 背负搬运 | CarryOtherComponent / BP_CarryDeadBoxComponent |
| 跟随 | AutoFollowComponent 与 NewAutoFollowComponent（**两个场景/实现有区别**，选型先反射看差异） |
| 跳伞 | PerachuteComponent（注意拼写）/ ParachuteFollowComp |
| 枪械 | PlayerGunCollision（怼墙收枪/开镜自动 Peek）/ BP_WeaponOwnerComponent / BP_WeaponManagerComponent（拾取/切换） |
| 部位伤害 | PartHitComponent |
| 近战 | MeleeAttackComponent |
| 拾取 | BP_PickupManager |
| 掉落 | UGCPresetCommonDropItemComponent |
| 动画 | CharacterAnimList_Base / CharacterAnimList_Parachute / CharacterAnimList_Skill |
| 输入 | AimHoldComp / PeekHoldComp（探头）/ AimAndFireComponent（一键开火）/ AngledSightHoldComp |
| 其他 | Vault_Controller（翻越）/ BP_SwimController（游泳）/ EmoteComponent（表情）/ ScreenAppearanceComp（屏幕特效）/ CharacterFieldApply（关卡场源） |

## 无需关注（了解即可）

BuffSystemComponent（旧 Buff）/ UAESkillManager（技能 1.0）/ LagCompensationComponent、MoveAntiCheatComponent、SecuryComponent（安全反外挂）/ TickControlComp、VelocitySimulatorSmooth、MoveableBaseSmooth、ObserverSmooth（性能平滑）/ NavigationInvokerComponent（AI 接管时动态 Navmesh）/ CrowdAgent（动态避障）/ CompManagerComponent / NewEffectComponent / LevelActive / PlayerSecurityInfoCollector / BP_CharacterFieldOfViewNotificationComponent（视野检测埋点）/ BuildSystemComp_BP / GiftGiverComp_BP

## 避坑

| ❌ | ✅ |
|----|----|
| 在 Pawn 上找技能组件用 get_blueprint_all_components | 原生组件（如 PersistClientStateComponent）走 `cdo.get_components()` 类名过滤 |
| AutoFollow/NewAutoFollow 混用 | 先反射对比两者字段差异再选 |
| 想关反外挂组件省性能 | 安全组件别动 |
