---
name: careat-camera
description: 官方自由视角、AddViewLimitPitch 俯仰限制、近墙锁镜头、自由相机打转死路；震屏来源：炮弹不震屏，受击 DamageShakeClass + 爪击 PESkillTask_CameraShake、全局 Custom1 禁用
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：careat-camera-and-view

CarEat 自 2026-11-12 起只有官方第三人称自由视角，自建俯视相机整套已删。2026-12-08 起新增俯视/自由视角切换原型（未提交），默认仍是自由视角。

## 参数在哪
- 相机五项全在蓝图 `Asset/Blueprint/Buff/BP_TransformCar`（变身时 InitCamera 走 `AddCustomCameraData`）：`SpringArmLengthAdditive`、`Offset`、`SpringArmRotation(Pitch)`、`AdditiveOffsetFov`、`FadeInSpeed`。用户 2026-11-16 自己在蓝图调到臂长 3000 / Offset.Z 300。
- **蓝图 `SpringArmRotation` 改俯角不生效**：日志 `AddCameraOffsetDataEntry ... CameraRotationControlFlag=[7]`，7 = Pitch/Yaw/Roll 三轴全继承玩家 ControlRotation，所以蓝图俯角被覆盖。臂长/Offset/FOV 仍走 CameraData 生效。要改俯角只能动 ControlRotation。
- Lua 侧 `UGCPlayerPawn.lua` 已无任何相机数值/自建相机代码，只剩行为开关：`CONFIG_CAMERA_NO_COLLISION`、`CONFIG_CAMERA_NO_MOVE_SYNC`、`CONFIG_DISABLE_BUILDMESH_COLLISION`。
- 相机管理器是 `BP_PlayerCameraManager_UGC_C`（父类 `/Script/ShadowTrackerExtra.UGCCustomPlayerCameraManager`），PIE 里 `pc.PlayerCameraManager` 可取。

## 俯仰限制（2026-11-23 已实现，PIE 验证）
`UGCPlayerPawn:UpdateCameraPitchLimit` 调 `STExtraCameraUtils.AddViewLimitPitch(Controller, "CarEatPitchLimit", min, max, true, true, 0)`，客户端本地控制开局 + 2s 各加一次。`CONFIG_CAMERA_PITCH_MAX=0`（到平视不能再往下）、`CONFIG_CAMERA_PITCH_MIN=-70`（沿用官方 PoseViewPitchLimit 范围 -70~75）。

为什么走这个接口：官方视角限制作用在 ControlRotation 的 ProcessViewRotation，触屏拖视角和 AddPitchInput 都受管，`InConsiderFreeCamera=true` 连小眼睛一起限。`PlayerCameraManager.ViewPitchMin/Max` 不是这套；`SetFreeCameraPitchLimit` 只在自由相机模式生效。实测 `GetCurrentViewLimitsRange` 显示 -70/0，上推停在 0.00。**reloadlua 后文件里的 local 常量不更新，改完必须重启 PIE。**

## 左右拖不动 / 近墙锁镜头（2026-11-20 根因）
症状：水平拖屏无效、上下拖正常。根因是**车身附近 ~600 内有挡 `Visibility` 通道（ECC 索引 3）的物体**时，官方底层把镜头 yaw 拉回车头；离开 ≥850 就自由。逐通道试只有通道 3 触发，Camera/WorldStatic 都不触发；方向无关。已排除：我们 Lua Tick、ResetControlRotationReason、炮塔、怪、辅助瞄准、弹簧臂 TraceDist。

落地修复（未提交）：`UGCPlayerPawn:IgnoreSceneVisibilityTrace` 开局 + 2s/5s 双端把 StaticMeshActor 和 SkeletalMeshActor 的 Visibility 改 Ignore。代价：会影响依赖 Visibility 的射线（炮塔索敌/子弹），改之前要复核。

干净 PIE 排查技巧：PIE 里 DoString 注入 `AddYawInput`/`SetControlRotation`/改 `CachedViewControlRotation` 都会被官方触屏镜头下一帧覆盖，看着像"视角被锁死"——只能挂只读记录器让用户真手操作，或用 PowerShell 模拟拖拽（`pie_input.ps1`）。

## 自由视角打转的成因（别踩）
开车时官方镜头自动跟车头（只落后 3~4°）；若转向逻辑按"相对镜头的摇杆方向"开，镜头又跟车头 → 目标方向永远在前 → 车+镜头原地打转的正反馈。实测转速 400°/s = `RotationRate.Yaw` 的 4 倍，说明移动组件先于 Lua Tick 吃掉摇杆输入（推断）。所以**驾驶手感最终定坦克式**：左右推=100°/s 转向、上推=油门、无倒车，`Movement.RotationRate.Yaw=100`。

## 自由相机（SetEyeRotationMode）与写 ControlRotation 的死路
- `UGCGameplayTaskSystem.Player.SetEyeRotationMode.NewTask(PC, Pawn, FreeCamera=true, ...)` 能让左右拖拽生效、行驶手感不变，但 `ControlRotation.Yaw` 被冻结，`UpdateCarDrive` 按 ControlRotation 分解摇杆会错位 → 原地打转。
- **每帧把相机 yaw 写回 ControlRotation 不可行**：实测 cyaw 以 ~200°/s 自增、pitch 顶到 -70，正反馈。正确方向是保留自由相机、把摇杆分解基准改成主相机组件朝向，不要写 ControlRotation。
- 备选实现（自由相机 + 按相机 yaw 分解 + 90°/s 自定义回正）已实测通过，备份 `C:\Users\Administrator\.codex\tmp\careat-camjump\UGCPlayerPawn.freecam.lua`；2026-11-23 用户要录屏给官方，`UGCPlayerPawn.lua` 已恢复原版，等官方答复再决定落不落。

## 2026-11-24 复核：「关掉 AutoFollow」的截图方案不成立
- 截图里的 `FVehicle3PSubModeConfig` / `AutoFollowMode` / `FullFollow` / `PivotYawLimits` / `LazyFollowSpeedThreshold`，在 `Binaries/Win64/ShadowTrackerExtraUGCEditor.exe` 和 `ShadowTrackerExtraUGCEditorBase.dll` 里都搜不到，这套载具 3P 子模式配置不在本 build；UGC 工程也只有 Asset/Script，改不了 C++。
- 玩家相机实际是 `BP_PlayerPawn` 继承的 `CustomSpringArm`，类 `CustomSpringArmComponent`（父类 STExtraSpringArmComponent），不是 `VehicleSpringArmComponent`；`bNeverAutoReturnSmartCamera` / `SetSmartCameraAutoReturn` 这些载具专用开关对它无效。
- 运行时实测：`CustomSpringArm` 的 `bUsePawnControlRotation=true`、`PerspectiveMode=TPP`、`FreeCamRotationReturnRate=500`；`BP_PlayerCameraManager_UGC_C` 的 ViewYaw 0~360 完全自由，ViewPitch -70~0（我们加的俯仰限制）。
- 09:24 / 09:46 两局 PIE 日志：零速停留时 ControlRotation 稳定（c=54/3 持续十几秒），p 与 c 差 ~30°，没看到「零速回写车身角」；09:28:16 的 c 54→33 回正是 v=503 行驶中发生。所谓「零速 FullFollow」与日志对不上，锁视角的已知根因仍是 Visibility 射线命中。
- 不碰驾驶逻辑的可调空间很小：`CustomSpringArmComponent` 上没有 AutoReturn 字段，`SetFreeCameraAutoReturn` / `SetSmartCameraAutoReturn` 只在载具弹簧臂上；`BP_SpringArmModifierTPP` 只管 Offset/FOV/插值；`EUGCCustomModeInputReason` 只有 Look/Skill/AutoAim/Movement 四个（Movement 已每帧重置）。项目 Lua 里没有任何 Visibility LineTrace，扩 Visibility 忽略对自家射线影响小，主要风险是怪的 AI 视线。

## 2026-11-24 卡视角真正根因：变身时进的动态状态锁死 yaw
症状：车内上下拖视角正常、左右完全拖不动；探针里 `dP` 正常、`dY` 恒 0、`c` 基本恒等于 `p`、`InputYawScale/PitchScale` 都是 1。人类形态不触发。
根因：`BP_TransformCar` 盒碰撞分支调了 `UGCPersistEffectSystem.EnterDynamicState(Pawn, "PawnState.Transformation.BoxCollision")`。引擎认识 `PawnState.*` 这个标签，进状态后把 `ControlRotation.Yaw` 钳死在 Pawn 朝向，pitch 不受影响 → 表现为“上下能动、左右不能”。
验证方法：服务端 `LeaveDynamicState` 后每 0.2s `PC:AddYawInput(5)`，控制朝向稳定累加 0→55；重新 `EnterDynamicState` 后同样 12 个 tick 一度不动（恒定 58.9）。
已排除：`SetControlRotationLimits(180,false)` 无效；臂长、Visibility 遮挡、胶囊半径都与它无关（之前追 Visibility 是错方向）。
当前修法（2026-11-24 已正式化）：`BP_TransformCar` 里把 `EnterDynamicState` / `LeaveDynamicState` 调用整段删掉，只留一行注释说明原因，不再有 DEBUG 开关。副作用待验：受击方向、落地检测。排查探针和其余调试开关（`ProbeCameraRotation`、`CONFIG_DEBUG_*`、红方块函数）已全部删干净，别再往 Tick 里加常驻打印。

## 官方接口实测备注
- `ASTExtraPlayerController:SetControlRotationLimits(MaxDeltaYawBetweenControlAndActor, bWaistFollowingController)`：能把 yaw 钳在 Pawn 朝向 ±N（N=5 拖拽无效，N=180 自由）。但翻遍当天日志官方自身零调用，不是卡视角根因；该字段不是 UPROPERTY，Lua/Python 读不到，只能写。
- 把 `FreeCamRotationReturnRate` 写到**类**上会断言崩客户端；正确做法是写组件实例 `arm.FreeCamRotationReturnRate = 500`，配合 `arm:SetFreeCameraAutoReturn(true)`。
- `UGCActorComponentUtility.GetComponentsByClass(actor, '/Script/Engine.PrimitiveComponent')` 可枚举任意 Actor 全部碰撞组件读各通道响应。

## 2026-12-08 俯视/自由视角切换原型（已 PIE 验证，未提交）
- 入口：主界面右上角独立小按钮 `Button_CameraMode`（挂在 `CanvasPanel_Left`，坐标 1797,465，98×98，文字「视角」），点一次切俯视/自由并弹提示；`MainUI.lua` 优先取它，缺控件时退回 `Button_Dungeon`。
- **必须挂在 `CanvasPanel_Left`**：副本/爬塔/传送三个图标都在 `CanvasPanel_Left` 里，根 `CanvasPanel_0` 的坐标/缩放不是同一套。直接挂 `CanvasPanel_0` 时控件在运行时存在、可见性 0，但 (1443,324) 落到屏幕外，看不见。
- 新 TextBlock 的字体默认 Roboto，中文会变方块；要从任意现有中文 TextBlock 克隆 Font，FontObject 换 `/Game/UMG/Fonts/ZZGF.ZZGF`、TypefaceName=`Font`。
- 反射 `set_property` 改 Font 不标脏：要再用 `ue.widget_set_property` 写一次不同文案再写回，`UGCAskQAssetToolset.IsDirty(AssetPath=...)` 返回 true 后 `SaveAssets(AssetPaths=[...])`。
- 新增 `Script/Common/CarCamera.lua`：状态 `PC.bCarTopDownMode`（客户端本地，Pawn 重建沿用）；俯视生成 `/Script/Engine.CameraActor` + `SetViewTargetWithBlend`，每帧跟车；切回 `SetViewTargetWithBlend(Pawn)` 并恢复 ControlRotation。
- `GlobalConfig` 参数（12-08 按用户截图调到远景）：`CameraTopDownDefault=false`、`Distance=4000`、`Pitch=-60`、`Yaw=0`、`Fov=90`。
- 驾驶基准：俯视模式 `UpdateCarDrive` 用固定 `CameraTopDownYaw` 分解摇杆，不再读 ControlRotation；自由模式不变。
- 必踩坑：`CameraActor.bConstrainAspectRatio` 默认 true 会出黑边，生成后置 false；`reloadlua` 不重跑 Construct，按钮绑定要重启 PIE 才生效；**PIE 运行时对 WBP `compile_blueprint`+`save_package` 会触发 ShaderCodeLibrary 断言把编辑器整崩**，改 WBP 一律先停 PIE。
- 已验证：ViewTarget 切到 CameraActor、相机跟车；运行时 `inst.Button_CameraMode.OnClicked:Broadcast()` 两次，日志 `CarCamera: Toggle TopDown=true/false`，俯视截图车在正中、宏观视角，切回自由视角正常、提示「视角：自由」。
- 未验证：手机触屏拖视角是否被 `SetIgnoreLookInput(true)` 完全屏蔽、死亡/复活后模式保持、俯视相机不做碰撞会穿建筑/桥、按钮排在 1920 设计坐标的实际手感。

## 已废弃的俯视方案（要换回时参考）
赤壁原版 `MobaCameraActor`（PlayerController InitCamera SpawnActor + SetViewTargetWithBlend），GlobalConfig `CameraPosOffset={850,850,1600}`、`CameraPitch=-57`、`CameraYaw={225,45,135,315}` 按队伍。CarEat 曾用 Lua 每帧 UpdateCarCamera + 引擎 CameraActor。坑：`bConstrainAspectRatio` 默认 True 会出黑边要关；出生/变身会重置控制朝向；滑屏要 `SetIgnoreLookInput(true)`。

调参入口见 [[careat-tuning-doc]]；相关 [[careat-car-movement-and-collision]]、[[careat-main-hud-reference-spec]]。

---

## 附录：careat-camera-shake-disable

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

## 2026-12-22 补充
- 复活相机拉近：`BP_TransformCar:InitCamera` 在 `carRespawnFX` 期间把 fade speed 调 1000，复活不拖沓。
- 未解决：固定视角 ↔ 自由视角切换时拖动锁冲突（切到自由视角后拖动锁没释放/没接管）。
- 资源路径相关：相机 `string.find` 判断场景对象 `:PersistentLevel.SM_Wall9 ` 结尾有空格，保留尾空格（[[careat-resource-paths-published-2026-12]]）。
