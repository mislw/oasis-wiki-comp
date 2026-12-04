# Task 组件清单

## 官方 Wiki 字段级真值（源：Action含义对照表 AI_Guide）

> 本节为 Task 字段/枚举的**字段级真值**。与下文分组表的旧归纳冲突处，以本节为准。

### 字段名对照（下文旧归纳 → 官方真值）

| Task | 旧归纳（下文分组表） | 官方真值 |
|------|---------------------|---------|
| Teleport | `TeleportType[ToTransform/Forward]` | `TeleportLocationType`：0=CasterLocation / 1=SelectLocation / 2=SelectTargetLocation；另有 `bSnapToGround` / `bSnapToNavmesh` / `NavmeshQueryExtent` / `bFindSafeSpot` |
| Consume | `ConsumeType[Item/Currency/Energy] / ItemID / Count` | `bConsumeCD` / `OverwriteCDConsume`(<0=用技能默认) / `bTickConsumeEnergy`(仅能量型 CD) / `bConsumeCost` / `OverwriteCostConsume{ConsumeAttrItems, ConsumeItems}` |
| CastSkill | `SkillClass(TSoftClassPtr)` | `SlotName`（FGameplayTag 技能槽位，触发槽位上的技能） |
| AttachActor | `AttachSocket/AttachRule` | `AttachPos`（FMeshSocketSelector）/ `SavedSocketName`(ReadOnly) / `EPEActorAttachEndType`：0=客户端 / 1=服务器 |

### 高频 Task 字段真值（分组表未展开的）

| Task | 字段真值 |
|------|---------|
| Sprint | `SpeedType`(0=Scalar/1=Curve)、`SprintDir`(0=AimForward/1=SelectDirection/2=SelectTransform/3=SelectTarget/4=SelfForward)、`GroundSprintMode`(0=ViewDirection/1=JoystickDirection/2=CustomDirection)、`FacingDirectionMode`(0=DashDirection/1=ViewDirection)、`CollisionCamp.IgnoreSame/IgnoreEnemy/IgnoreNeutral`、`AllowablePositionError`(客户端位置误差，反外挂) |
| MeleeAttack | `EPEMeleeAttackTrackType`：**1=OfflineAnimCurve(推荐，轨迹稳定)** / 2=RuntimeAnimation(仅 Client，轨迹不稳) / 3=RuntimeAnimCurve；`EMeleeAttackBoxType`：1=FromSocket / 2=FromWeaponComp(武器上挂 MeleeAttackBox Tag 的 Box)。顿帧为客户端模拟，不影响服务器 Sequence 时长 |
| LaunchProjectile | `EPESkillLaunchProjectileDir`：0=SelfForward / 1=SelectDirection / 2=SelectTargets / 3=SelectTransform / 4=ClientWeaponAimTarget / 5=ClientWeaponDirection；`RotatorMin/RotatorMax` 仅 Dir=2 生效。**坑：被动技能不推荐用客户端武器方向（4/5），抛体创建有延迟** |
| ScreenParticle | `EScreenParticleType`：0=LinearFade / 1=BreathFade / 2=BreathRotation / 3=VerticalFlow / 4=Custom；`EParticleDirection`：0=由下向上 / 1=由上向下；`EScreenParamType`：0=Scalar / 1=Color / 2=Texture；BreathRotation 的 Ratio 正数=向内收拢/负数=发散；Custom 的 Duration=0 跟随 Task 时长 |
| ProgressUI | `UPESkillTaskProgressUIType`：0=CountDown / 1=Bar / 2=Custom；`DescriptionText` 仅倒计时样式；`PESkillTaskProgressConfig` 颜色-进度映射仅进度条样式 |
| InputBuffer | `InputActionsWithPriority[]{InputAction(Tag), Priority, TimeOutLimit}`（InputAction 与技能 Slot 映射同源） |
| TraceTarget | `TraceType`：0=SelectTarget(转向+位移吸附) / 1=SelectDirection(仅转向) / 2=SelectTransform(仅转向)；`MaxTraceAngle / AngleTraceSpeed / MinTraceDistance / MaxTraceDistance / TraceDistanceIgnoreZAxis` |
| CameraShake | `EPESkillCameraShakeType`：0=随机 / 1=X / 2=Y / 3=自定义；`EPESkillCameraShakeTargetType`：0=Self / 1=SelectTargets / 2=SelectPoint(按距离) / 3=SelfAround；`ApplyDistance` |

### 选取器枚举数值（picker-catalog 补充）

`EPESkillIndicatorVisiable`：0=Invisible / 1=AuthorityVisible / 2=ClientVisible；`EPESkillIndicatorType`：0=Activate 瞬时 / 1=Progress 进度；`EPESkillTargetsSortType`：0=Random / 1=DistancePrior / 2=AnglePrior / 3=Custom；`EPESkillPointPickerType`：0=圆形 / 1=静态Mesh / 2=骨骼Mesh；MultRing：`RandomTimes` / `bShowRing`(仅 PIE) / `SnapToNavMeshRadius`。

---

## 说明
- Task 基类 `UPESkillTaskBase` 提供 BlueprintImplementableEvent: `OnActivate_BP()`, `OnDeactivate_BP()`
- 周期基类 `UPESkillTaskPeriod` 额外提供: `OnTrigger_BP(Delta)`, 以及 `Interval` 属性（默认-1）
- config_params 中使用引擎封装类型（FGameMagnitudeWrapper/FFloatGetter/FBindFunctionSelector/Instanced Picker*），AIGC 操作需通过 `pskill_set_task_property` 或链式直写

---

## 分组 1: 伤害与战斗

| atom_id | 类名 | 用途 | tags | inputs | outputs | lifecycle | config_params | self_constraints | source |
|---------|------|------|------|--------|---------|-----------|---------------|-----------------|--------|
| `TASK_TAKE_DAMAGE` | 造成伤害 / PESkillTask_TakeDamage | 对选中目标造成一次伤害 | `伤害, 范围, 直接, 读:目标` | SelectTargetActors(变量池) | — | 一次性 | TargetType(EPESkillSelectTarget); DamageTypeConfig(FRestrictedDamageTypeData); DamageValueWrapper(FGameMagnitudeWrapper); AttrFromCauserOrTarget(EPEMagnitudeWrapperAttrSourceType: Causer=以施法者属性为基准, Target=以目标属性为基准); OnHurtEffectAsset(UOnHurtEffectsDataAsset*) | DamageType 需注册；DamageValueWrapper 非裸 float | [代码] | <!-- PESkillTask/PESkillTask_TakeDamage.h -->
| `TASK_MELEE_ATTACK` | 近战攻击 / PESkillTask_MeleeAttack | 生成攻击盒检测命中 | `伤害, 范围, 近战, 写:目标` | 自身位置+方向 | → SelectTargetActors | 持续 | CampFilter(Bitmask)[敌对+中立]; MeleeAttackBoxType(enum)[FromSocket/FromWeapon]; BoxConfigsWithSocket(TArray<FMeleeAttackBoxConfigWithSocket>); MeleeAttackTrackType(enum)[RuntimeAnimCurve]; DamageTypeConfig(FRestrictedDamageTypeData); DamageValueWrapper(FGameMagnitudeWrapper); AttrFromCauserOrTarget(enum)[Causer]; bEnableHurtEffect(bool)[true]; OnHurtEffectAsset(UOnHurtEffectsDataAsset*); HitStop{PlayRate(float),Duration(float)} | — | [代码] | <!-- PESkillTask/PESkillTask_MeleeAttack.h -->
| `TASK_LAUNCH_PROJECTILE` | 发射抛体 / PESkillTask_LaunchProjectile | 发射飞行抛体物 | `伤害, 远程, 抛体, 读:方向` | SelectDirection(变量池) | — | 一次性 | ProjectileClass(TSoftClassPtr); LaunchParams(FPESkillLaunchParams){bOverrideSpeedConfig, Speed(FFloatGetter), GravityScale(FFloatGetter), bOverrideDamageConfig, DamageValueWrapper}; LaunchCount(int); LaunchInterval(float) | 需预先创建抛体蓝图 | [代码] | <!-- PESkillTask/PESkillTask_LaunchProjectile.h -->
| `TASK_PROJECTILE_MODIFIER` | 抛体修改 / PESkillTask_ProjectileModifier | 修改已发射抛体行为 | `逻辑, 抛体, 无依赖` | 当前抛体引用 | — | 持续 | ProjectileModifier(FProjectileModifier,修改参数包); ProjectileListGetter(FArrayGetter,抛体列表输入) | 仅本技能发射的抛体；父类为 PESkillTaskPeriod | [代码] | <!-- PESkillTask/PESkillTask_ProjectileModifier.h -->

## 分组 2: Buff 与状态效果

| atom_id | 类名 | 用途 | tags | inputs | outputs | lifecycle | config_params | self_constraints | source |
|---------|------|------|------|--------|---------|-----------|---------------|-----------------|--------|
| `TASK_ADD_BUFF` | 添加Buff / PESkillTask_AddBuff | 给目标添加 Buff | `增益, 单体, Buff, 读:目标` | SelectTargetActors(变量池) | — | 一次性 | AddBuffInfo(FPEBuffAddConfig,Buff配置); TargetType(EPESkillSelectTarget)[默认=Self] | 需预先创建 Buff 资产；父类为 PESkillTaskPeriod | [代码] | <!-- PESkillTask/PESkillTask_AddBuff.h -->
| `TASK_REMOVE_BUFF` | 移除Buff / PESkillTask_RemoveBuff | 移除目标 Buff | `减益, 单体, Buff, 读:目标` | SelectTargetActors(变量池) | — | 一次性 | RemoveBuffInfo(FPEBuffRemoveConfig); TargetType(EPESkillSelectTarget)[默认=Self] | — | [代码] | <!-- PESkillTask/PESkillTask_RemoveBuff.h -->
| `TASK_MODIFY_ATTRIBUTE` | 永久改属性 / PESkillTask_ModifyAttribute | 永久修改属性值 | `增益, 单体, 直接, 读:目标` | SelectTargetActors(变量池) | — | 一次性 | TargetType(EPESkillSelectTarget); AttrItems(TArray<FPESkillAttributeItem>) | 属性名需在 AttributeSet 中注册 | [代码] | <!-- PESkillTask/PESkillTask_ModifyAttribute.h -->
| `TASK_MODIFY_TEMPORARY_ATTR` | 临时改属性 / PESkillTask_ModifyTemporaryAttribute | 临时修改属性到期恢复 | `增益, 单体, 直接, 读:目标` | SelectTargetActors(变量池) | — | 持续 | CalculatorClass(TSubclassOf<USTExtraGameMagnitudeCalculation>,属性公式); AttrItems(TArray<FPESkillAttributeItem>,属性修改列表) | 到期自动恢复；实现 ILocalCalculationVariableExecutorObjInterface | [代码] | <!-- PESkillTask/PESkillTask_ModifyTemporaryAttribute.h -->

## 分组 3: 选取与定位

| atom_id | 类名 | 用途 | tags | inputs | outputs | lifecycle | config_params | self_constraints | source |
|---------|------|------|------|--------|---------|-----------|---------------|-----------------|--------|
| `TASK_SELECT_TARGETS` | 圈选目标 / PESkillTask_SelectTargets | 按形状和阵营圈选 | `逻辑, 范围, 直接, 写:目标` | 自身位置 | → SelectTargetActors | 一次性/周期(Interval>0) | Picker(UPESkillTargetPickerBase*, Instanced) — 子类: Sphere/Fan/Rectangle/Aim/RightJoystick; Interval(float)[默认=-1, 设正值后周期刷新 SelectTargetActors] | Picker 需 pskill_new_subobject 创建 | [代码] | <!-- PESkillTask/PESkillTask_SelectTargets.h -->
| `TASK_SELECT_DIRECTION` | 获取方向 / PESkillTask_SelectDirection | 获取释放方向 | `逻辑, 自身, 直接, 写:方向` | 输入/摇杆 | → SelectDirection | 一次性 | Picker(UPESkillDirectionPickerBase*, Instanced) — 子类: Joystick/Rectangle/RightJoystick/Spline | Picker 需 pskill_new_subobject 创建 | [代码] | <!-- PESkillTask/PESkillTask_SelectDirection.h -->
| `TASK_SELECT_TRANSFORM` | 获取位置 / PESkillTask_SelectTransform | 获取地面选点 | `逻辑, 自身, 直接, 写:位置` | 屏幕触摸/摇杆 | → SelectTransform | 持续 | Picker(UPESkillTransformPickerBase*, Instanced) — 子类: Point/MultRing/RightJoystick; Interval(float)[默认=-1] | Interval默认-1需设正值(如0.2) | [代码] | <!-- PESkillTask/PESkillTask_SelectTransform.h -->
| `TASK_TRACE_TARGET` | 追踪目标 / PESkillTask_TraceTarget | 持续追踪目标位置 | `逻辑, 单体, 直接, 读:目标` | SelectTargetActors(变量池) | — | 持续 | TraceSpeed(float)[100~3000, 常用=1000] | — | [代码] | <!-- PESkillTask/PESkillTask_TraceTarget.h -->

## 分组 4: 生成与召唤

| atom_id | 类名 | 用途 | tags | inputs | outputs | lifecycle | config_params | self_constraints | source |
|---------|------|------|------|--------|---------|-----------|---------------|-----------------|--------|
| `TASK_SPAWN_ACTOR` | 生成Actor / PESkillTask_SpawnActor | 生成 Actor | `召唤, 范围, 直接, 读:位置` | SelectTransform(变量池) | — | 一次性 | ActorClass(TSubclassOf<AActor>); SpawnTarget(EPESkillSpawnTargetType); Offset(FTransform); ActorList(FArraySetter,输出) | 需蓝图资产 | [代码] | <!-- PESkillTask/PESkillTask_SpawnActor.h -->
| `TASK_SPAWN_PARTICLE` | 生成特效 / PESkillTask_SpawnParticle | 生成粒子特效 | `表现, 范围, 音视觉, 读:位置` | SelectTransform(变量池) 或 Attach | — | 随Section | SoftTemplate(TSoftObjectPtr<UParticleSystem>,粒子模板); bIsHardReference(bool)[默认=false]; SpawnTarget(EPESkillSpawnTargetType); Offset(FTransform,偏移); AttachPos(FMeshSocketSelector,挂载位置); ScaleType(EPEAttachScaleRule)[默认=KeepRelative]; SetterActors(FArraySetter,输出粒子列表) | 父类为 PESkillTaskPeriod | [代码] | <!-- PESkillTask/PESkillTask_SpawnParticle.h -->
| `TASK_SPAWN_MONSTER` | 生成怪物 / PESkillTask_SpawnMonster | 召唤怪物 | `召唤, 范围, 直接, 读:位置` | SelectTransform(变量池) | — | 一次性 | ActorClass(TSubclassOf<AActor>); SpawnTarget(EPESkillSpawnTargetType)[默认=SelectTransform]; Offset(FTransform); bIsSetEnemyTarget(bool)[默认=true]; SpawnedMonsterList(FArraySetter,输出) | 跨域依赖 monster | [代码] | <!-- PESkillTask/PESkillTask_SpawnMonster.h -->
| `TASK_SPAWN_MAGIC_FIELD` | 生成法术场 / PESkillTask_SpawnMagicField | 创建区域持续效果 | `召唤, 范围, 法术场, 读:位置` | SelectTransform(变量池) | — | 一次性 | MagicFieldClass(TSoftClassPtr); Duration(float)[1~30, 常用=5]; Radius(float)[100~2000, 常用=500] | 需预先创建法术场资产 | [代码] | <!-- PESkillTask/PESkillTask_SpawnMagicField.h -->

## 分组 5: 移动与位移

| atom_id | 类名 | 用途 | tags | inputs | outputs | lifecycle | config_params | self_constraints | source |
|---------|------|------|------|--------|---------|-----------|---------------|-----------------|--------|
| `TASK_TELEPORT` | 瞬移 / PESkillTask_Teleport | 瞬移到目标位置 | `位移, 自身, 直接, 读:位置` | SelectTransform(变量池) | — | 一次性 | TeleportType(enum)[ToTransform/Forward]; Offset(FVector) | 不检测NavMesh | [代码] | <!-- PESkillTask/PESkillTask_Teleport.h -->
| `TASK_SPRINT` | 冲刺 / PESkillTask_Sprint | 定向冲刺移动 | `位移, 自身, 直接, 读:方向` | SelectDirection(变量池) | — | 持续 | SprintSpeed(float)[500~3000, 常用=1500]; Duration(float)[0.1~3.0, 常用=0.5] | 冲刺期间默认禁用输入 | [代码] | <!-- PESkillTask/PESkillTask_Sprint.h -->
| `TASK_ADD_IMPULSE` | 施加冲量 / PESkillTask_AddImpulse | 击退/击飞目标 | `控制, 范围, 直接, 读:目标` | SelectTargetActors(变量池) | — | 一次性 | ImpulseDir(EPESkillImpulseDir: SelectTransform=选中位置方向, SkillOwner=施法者反方向, SelectedDirection=选中方向); HitBackParam(FOnHurtEffect_HitBack) | — | [代码] | <!-- PESkillTask/PESkillTask_AddImpulse.h -->
| `TASK_PULL` | 拉拽 / PESkillTask_Pull | 拉拽目标到自身 | `控制, 范围, 直接, 读:目标` | SelectTargetActors(变量池) | — | 持续 | TargetType(EPullTargetLocationType)[Caster/SelectTransform]; SpeedType(EPullSpeedType)[Scalar/Curve]; LaunchSpeed(FFloatGetter)[常用=300]; FaceToTargetLocation(bool)[默认=true] | — | [代码] | <!-- PESkillTask/PESkillTask_Pull.h -->
| `TASK_CURVE_ROOTMOTION_MOVE` | 曲线位移 / PESkillTask_CurveRootMotionMove | 曲线RootMotion移动 | `位移, 自身, 直接, 无依赖` | — | — | 持续 | CurveAsset(UCurveVector*); Duration(float)[0.2~5.0, 常用=1.0] | 需配合动画 | [代码] | <!-- PESkillTask/PESkillTask_CurveRootMotionMove.h -->

## 分组 6: 动画与表现

| atom_id | 类名 | 用途 | tags | inputs | outputs | lifecycle | config_params | self_constraints | source |
|---------|------|------|------|--------|---------|-----------|---------------|-----------------|--------|
| `TASK_PLAY_SHARING_ANIM` | 播放动画 / PESkillTask_PlaySharingAnim | 播放共享动画 | `表现, 自身, 音视觉, 无依赖` | — | — | 随Section | AnimSequence(UAnimSequence*); PlayRate(float)[0.5~3.0, 常用=1.0] | — | [代码] | <!-- PESkillTask/PESkillTask_PlaySharingAnim.h -->
| `TASK_CAMERA` | 相机控制 / PESkillTask_Camera | 控制FOV/偏移 | `表现, 自身, 音视觉, 无依赖` | — | — | 持续 | CameraMode(enum); FOV(float)[60~120, 常用=90]; BlendTime(float)[0~2.0, 常用=0.3] | — | [代码] | <!-- PESkillTask/PESkillTask_Camera.h -->
| `TASK_CAMERA_SHAKE` | 相机震动 / PESkillTask_CameraShake | 相机震动 | `表现, 自身, 音视觉, 无依赖` | — | — | 一次性 | ShakeClass(TSubclassOf); Scale(float)[0.1~5.0, 常用=1.0] | — | [代码] | <!-- PESkillTask/PESkillTask_CameraShake.h -->
| `TASK_PLAY_SOUND` | 播放音效 / PESkillTask_PlaySound | 播放音效 | `表现, 自身, 音视觉, 无依赖` | — | — | 一次性 | SoundAsset(USoundBase*); Volume(float)[0~2.0, 常用=1.0] | — | [代码] | <!-- PESkillTask/PESkillTask_PlaySound.h -->
| `TASK_SCREEN_PARTICLE` | 屏幕特效 / PESkillTask_ScreenParticle | 全屏后处理粒子 | `表现, 全局, 音视觉, 无依赖` | — | — | 持续 | ParticleClass(TSoftObjectPtr); Duration(float)[0.5~10, 常用=2.0] | 屏幕空间非世界空间 | [代码] | <!-- PESkillTask/PESkillTask_ScreenParticle.h -->

## 分组 7: UI 与交互

| atom_id | 类名 | 用途 | tags | inputs | outputs | lifecycle | config_params | self_constraints | source |
|---------|------|------|------|--------|---------|-----------|---------------|-----------------|--------|
| `TASK_SHOW_UI` | 显示UI / PESkillTask_ShowUI | 显示自定义Widget | `信息, 自身, UI, 无依赖` | — | — | 持续 | UISlot(FUISlotSelector); WidgetClass(TSubclassOf<UUserWidget>) | 需预先创建Widget；LifeMode=NotDeactivated | [代码] | <!-- PESkillTask/PESkillTask_ShowUI.h -->
| `TASK_PROGRESS_UI` | 进度条 / PESkillTask_ProgressUI | 显示进度条 | `信息, 自身, UI, 无依赖` | — | — | 持续 | FillDuration(float)[0.5~10, 常用=2.0] | — | [代码] | <!-- PESkillTask/PESkillTask_ProgressUI.h -->
| `TASK_SHOW_TIPS` | 飘字提示 / PESkillTask_ShowTips | 显示飘字 | `信息, 单体, UI, 读:目标` | SelectTargetActors(变量池) | — | 一次性 | TipsText(FText); Duration(float)[0.5~5.0, 常用=2.0] | — | [代码] | <!-- PESkillTask/PESkillTask_ShowTips.h -->
| `TASK_SHOW_CANCEL_BTN` | 取消按钮 / PESkillTask_ShowCancelBtn | 显示取消按钮 | `信息, 自身, UI, 无依赖` | — | — | 持续 | — | Indicate State中使用 | [代码] | <!-- PESkillTask/PESkillTask_ShowCancelBtn.h -->

## 分组 8: 控制与逻辑

| atom_id | 类名 | 用途 | tags | inputs | outputs | lifecycle | config_params | self_constraints | source |
|---------|------|------|------|--------|---------|-----------|---------------|-----------------|--------|
| `TASK_CAST_SKILL` | 释放技能 / PESkillTask_CastSkill | 触发另一个技能 | `逻辑, 自身, 直接, 无依赖` | — | — | 一次性 | SkillClass(TSoftClassPtr); TargetType(enum)[Self/SelectTarget] | — | [代码] | <!-- PESkillTask/PESkillTask_CastSkill.h -->
| `TASK_STATE_BRANCH` | 状态分支 / PESkillTask_StateBranch | 条件跳转State | `逻辑, 自身, 直接, 无依赖` | — | — | 一次性 | BranchCondition(UObject*); TargetState(FName) | — | [代码] | <!-- PESkillTask/PESkillTask_StateBranch.h -->
| `TASK_CHARGE` | 蓄力 / PESkillTask_Charge | 按住期间蓄力 | `逻辑, 自身, 直接, 写:数值` | 输入按住时长 | → ChargeValue | 持续 | MinChargeTime(float)[常用=0]; FullChargeTime(float)[常用=1.0]; MaxChargeTime(float)[常用=1.0]; bAutoNextStepWhenChargeMax(bool) | NotBlueprintType | [代码] | <!-- PESkillTask/PESkillTask_Charge.h -->
| `TASK_INPUT_BUFFER` | 输入缓冲 / PESkillTask_InputBuffer | 缓冲窗口连招 | `逻辑, 自身, 直接, 无依赖` | — | — | 持续 | BufferDuration(float)[0.1~1.0, 常用=0.3] | — | [代码] | <!-- PESkillTask/PESkillTask_InputBuffer.h -->
| `TASK_DYNAMIC_STATE_CHANGE` | 动态状态标签 / PESkillTask_DynamicStateChange | 运行时改角色状态标签 | `增益, 自身, 直接, 无依赖` | — | — | 持续 | StateTag(FGameplayTag); ChangeType(enum)[Add/Remove] | 标签需已注册 | [代码] | <!-- PESkillTask/PESkillTask_DynamicStateChange.h -->

## 分组 9: CD 与消耗

| atom_id | 类名 | 用途 | tags | inputs | outputs | lifecycle | config_params | self_constraints | source |
|---------|------|------|------|--------|---------|-----------|---------------|-----------------|--------|
| `TASK_CONSUME` | 消耗资源 / PESkillTask_Consume | 消耗物品/货币 | `消耗, 自身, 直接, 无依赖` | — | — | 一次性 | ConsumeType(enum)[Item/Currency/Energy]; ItemID(int); Count(int)[1~99, 常用=1] | 失败可阻止释放 | [代码] | <!-- PESkillTask/PESkillTask_Consume.h -->
| `TASK_CHARGE_CD_ENERGY` | 充能CD / PESkillTask_ChargeCDEnergy | 给充能型CD充能 | `逻辑, 自身, 直接, 无依赖` | — | — | 一次性 | EnergyAmount(float)[0.1~10, 常用=1.0] | — | [代码] | <!-- PESkillTask/PESkillTask_ChargeCDEnergy.h -->

## 分组 10: Lua 扩展

| atom_id | 类名 | 用途 | tags | inputs | outputs | lifecycle | config_params | self_constraints | source |
|---------|------|------|------|--------|---------|-----------|---------------|-----------------|--------|
| `TASK_LUA` | Lua回调 / PESkillTask_Lua | 通用Lua回调Task | `逻辑, 自身, 直接, 无依赖` | 全部变量池(Lua中读写) | — | 周期 | ActivateFunction(FBindFunctionSelector); DeactivateFunction(FBindFunctionSelector); TriggerFunction(FBindFunctionSelector,param=float); Interval(float,继承自PESkillTaskPeriod)[默认=-1] | Interval>0=周期调TriggerFunction；≤0=仅首尾各调一次；绑定：`task.XxxFunction.FunctionName='Name'`链式直写 | [代码] | <!-- PESkillTask/PESkillTask_Lua.h -->
| `TASK_CUSTOM_LUA` | 自定义Lua / PESkillTask_CustomLuaTask | 自定义LuaTask(支持RPC) | `逻辑, 自身, 直接, 无依赖` | 取决于子类 | — | 持续 | LuaScriptPath(FString); 暴露事件:InitTask_BP(),TaskSupportRPC_BP()→bool; API:GetTaskSectionInfo(),GetPlayRate() | 支持RPC；需继承实现InitTask_BP | [代码] | <!-- PESkillTask/PESkillTask_CustomLuaTask.h -->

## 分组 11: 武器相关

| atom_id | 类名 | 用途 | tags | inputs | outputs | lifecycle | config_params | self_constraints | source |
|---------|------|------|------|--------|---------|-----------|---------------|-----------------|--------|
| `TASK_AUTO_AIM` | 自动瞄准 / PESkillTask_AutoAim | 辅助瞄准 | `逻辑, 自身, 直接, 无依赖` | — | — | 持续 | AimSpeed(float)[1~20, 常用=10]; AimAngle(float)[5~60, 常用=30] | — | [代码] | <!-- PESkillTask/PESkillTask_AutoAim.h -->
| `TASK_SWITCH_NONE_WEAPON` | 收起武器 / PESkillTask_SwitchNoneWeapon | 切换空手 | `逻辑, 自身, 直接, 无依赖` | — | — | 一次性 | SwitchType(enum)[Hide/Show] | — | [代码] | <!-- PESkillTask/PESkillTask_SwitchNoneWeapon.h -->
| `TASK_SWITCH_PERSON_PERSPECTIVE` | 切换视角 / PESkillTask_SwitchPersonPerspective | 切换人称 | `逻辑, 自身, 直接, 无依赖` | — | — | 一次性 | PerspectiveType(enum)[1st/3rd] | — | [代码] | <!-- PESkillTask/PESkillTask_SwitchPersonPerspective.h -->
| `TASK_SWITCH_POSE` | 切换姿态 / PESkillTask_SwitchPose | 切换站/蹲/趴 | `逻辑, 自身, 直接, 无依赖` | — | — | 一次性 | PoseType(enum)[Stand/Crouch/Prone] | — | [代码] | <!-- PESkillTask/PESkillTask_SwitchPose.h -->
| `TASK_WEAPON_ATTR_MODIFY` | 改武器属性 / PESkillTask_Weapon_AttrModify | 修改武器属性 | `增益, 自身, 直接, 无依赖` | 当前武器 | — | 持续 | AttrName(FName); Value(float); ModifyType(enum)[Add/Set/Mul] | 跨域依赖weapon | [代码] | <!-- PESkillTask/Weapon/PESkillTask_Weapon_AttrModify.h -->

## 分组 12: 其他

| atom_id | 类名 | 用途 | tags | inputs | outputs | lifecycle | config_params | self_constraints | source |
|---------|------|------|------|--------|---------|-----------|---------------|-----------------|--------|
| `TASK_ATTACH_ACTOR` | 附加Actor / PESkillTask_AttachActor | 将Actor附加到插槽 | `表现, 单体, 直接, 读:目标` | SelectTargetActors(变量池) | — | 持续 | AttachSocket(FName); AttachRule(enum) | — | [代码] | <!-- PESkillTask/PESkillTask_AttachActor.h -->
| `TASK_RECOVER_HEALTH` | 恢复生命 / PESkillTask_RecoverCharacterHealth | 恢复HP | `治疗, 单体, 直接, 读:目标` | SelectTargetActors(变量池) | — | 一次性 | TargetType(EPESkillSelectTarget); ModifierValueWrapper(FGameMagnitudeWrapper); RecoverTags(FGameplayTagContainer) | FGameMagnitudeWrapper非裸float | [代码] | <!-- PESkillTask/PESkillTask_RecoverCharacterHealth.h -->
| `TASK_ON_NEXT_HEALTH` | 下次血量变化 / PESkillTask_OnNextHeatlh | 等待血量变化触发 | `逻辑, 自身, 直接, 无依赖` | — | — | 等待 | TriggerType(enum)[OnDamage/OnHeal/Any] | — | [代码] | <!-- PESkillTask/PESkillTask_OnNextHeatlh.h -->
| `TASK_OVERWRITE_SKILL_UI` | 覆写技能UI / PESkillTask_OverwriteSkillUIInfo | 动态覆盖技能图标/名称/描述，停用时自动还原 | `信息, 自身, UI, 覆盖, 图标, 技能UI, 动态换图, 无依赖` | — | — | 持续(Period基类) | OverwriteSkillIcon(UTexture2D*,覆盖图标,为空还原默认); OverwriteSkillName(FName,覆盖名称,为空还原默认); OverwriteSkillDetail(FString,覆盖描述,为空还原默认) |仅客户端生效；激活时调用OverwriteSkillUIInfo覆盖→触发OnUIInfoChange广播→PESkillWidget.RefreshSkillUI()刷新；停用时自动还原原始UI信息；蓄力阶段切换图标时放在对应Track的ActiveConditions控制激活/停用 | [代码] | <!-- PESkillTask/PESkillTask_OverwriteSkillUIInfo.h -->
| `TASK_BACKPACK_OPERATE` | 背包操作 / PESkillTask_BackpackOperate | 增删使用物品 | `消耗, 自身, 直接, 无依赖` | — | — | 一次性 | OperateType(EPESkillTaskBackpackOperateType)[添加物品=0/销毁物品=1/使用物品=2/丢弃物品=3]; ItemIDWrapper(FIntGetter); CountWrapper(FIntGetter,非Use时生效); EnableTips(bool,Add时弹Tips); ForceOperate(bool,非Use时强制) | 跨域依赖backpack；父类PESkillTaskPeriod | [代码] | <!-- PESkillTask/Backpack/PESkillTask_BackpackOperate.h -->
| `TASK_UGC_MOBILE_PLAY_SOUND` | UGC音效 / PESkillTask_UGCMobilePlaySound | UGC移动端独立音效播放 | `表现, 自身, 音视觉, 无依赖` | — | — | 持续 | SoundPlayType(EPSoundPlayType)[模拟端和主控端均播放/仅主控端播放/仅模拟端播放,默认=均播放]; SpawnTarget(EPESkillSpawnTargetType); Sound(UAkAudioEvent*); Volume(float)[默认=1.0]; AttenuationDistance(float)[默认=0]; bDistanceAttenuation(bool)[默认=true] | 每Task实例创建独立AkComponent，不接触角色共享组件；父类PESkillTaskPeriod；暴露API: GetSkillOwnerActor()→AActor* | [代码] | <!-- PESkillTask/UGCMobile/PESkillTask_UGCMobilePlaySound.h -->
