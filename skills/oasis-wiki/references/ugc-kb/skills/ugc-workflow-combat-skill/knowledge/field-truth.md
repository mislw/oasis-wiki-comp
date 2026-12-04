# Task/Picker 字段真值 + 枚举/结构体真值（合并自 component-field-truth 与 enum-truth，唯一真源）
---
# 字段真值速查表（component-field-truth）

> ⭐ 写入形态规范单源：`../../ugc-basic-editor-ops/knowledge/property-write-toolset.md`（ObjectToolset 优先，含标量）。
> ⚠️ **两套协议不要混用**：本表右列的 `{ ["$ref"] = ..., ["$class"] = ... }` 是**官方内联声明协议**（仅官方定义文件内使用）；
> 脚本侧（ue_py / ObjectToolset）走另一套：
> 对象引用值传 `"/包路径.对象名"`、类引用值传 `"/包路径.资产名.资产名_C"`、instanced 子对象传
> `{"InstancedClass": "/Script/Module.ClassName", "InstancedValues": {...}}`；
> 把 `$class` / `$ref` 传给 ObjectToolset 会被当普通键**静默跳过**（并收到 `[ToolsetWarning]`）。

---

## 1. PESkillTask_LaunchProjectile（发射抛体）

| 字段 | 类型 | 真值/写法 | 默认 |
|------|------|----------|------|
| `ProjectileClass` | TSoftClassPtr | `{ ["$ref"] = "<路径>", ["$class"] = "BlueprintGeneratedClass" }` | — |
| `Dir` | EPESkillLaunchProjectileDir | 选方向=`E_PESKILL_LaunchProjectileDir_SelectDirection`；其余 SelfForward/SelectTargets/SelectTransform/ClientWeaponAimTarget/ClientWeaponDirection | SelfForward |
| `AttachPos` | FMeshSocketSelector | `{ Offset = { Translation = {X,Y,Z}, Rotation={0,0,0,1}, Scale3D={1,1,1} } }` | 0 |
| `LaunchStartPos` | FPESkillTransformOffset | 右手挂点 `Offset.Translation = {75, 22, 70}` | 0 |
| `LaunchParams.bOverrideSpeedConfig` | bool | `true`（要覆盖速度才写） | false |
| `LaunchParams.Speed` | FFloatGetter | `{ Value = 1200.0 }` | — |
| `LaunchParams.GravityScale` | FFloatGetter | `{ Value = 1.0 }` | — |
| `LaunchParams.bOverrideDamageConfig` | bool | `true`（要覆盖伤害才写） | false |
| `LaunchParams.DamageValueWrapper` | FGameMagnitudeWrapper | 抛体伤害由抛体承担时**不写** | — |
| `LaunchParams.DamageTypeData` | FRestrictedDamageTypeData | `{ DamageTypeClass = { ["$ref"]="/Script/Engine.DamageType", ["$class"]="Class" } }` | — |
| `RotatorMin` / `RotatorMax` | FRotator | 随机旋转 | 0 |
| `SpawnLocationRandomRange` | FVector | 出生点随机 | 0 |
| `ProjectileCount` | FIntGetter | 多发 | 1 |

---

## 2. PESkillDirectionPicker_Spline（抛物线选方向）

| 字段 | 类型 | 真值/写法 | 默认 |
|------|------|----------|------|
| `Picker` | Instanced | `Picker = { ["$class"] = "PESkillDirectionPicker_Spline", ... }` | — |
| `PickerParam.DirectionType` | enum | Camera / AimTarget | — |
| `PickerParam.OffsetType` | enum | Pawn / Muzzle | — |
| `PickerParam.Offset` | FTransform | ⚠️ **值类型**，链式写分量无效，须 `off = pp.Offset; off.translation=...; pp.Offset=off` 整体赋回 | 默认 Z=88 |
| `PickerParam.GravityScale` | float | `1.0` | 1 |
| `PickerParam.ProjectileSpeed` | float | `1200.0` | 500 |
| `PickerParam.AimTraceDistance` | float | `1200.0`（最远可选距离） | 2000 |
| `PickerParam.EnableTraceByChannel` | bool | `true` | — |
| `PickerParam.TraceChannel` | ECollisionChannel | `20`（=ECC_GameTraceChannel7，**int 不是字符串**） | 20 |

---

## 3. 抛体资产（已移交 entity，本域只读不建）

> 抛体蓝图资产（Skill/抛体）：EffectList / MovementPathTemplate / 轨迹 / 动作 / EventCondition / 阵营过滤。
> 本 skill 只做技能侧发射：`LaunchProjectile.ProjectileClass` 引**已有**抛体的类路径；没有可用抛体时，在方案中列为前置依赖（新建抛体的配置知识见 `../../ugc-basic-editor-ops/knowledge/projectile-editing.md`）。
> ⚠️ 跨域对比提醒：技能 TargetPicker 的 `CampFilter` 位掩码 Enemy=**4**(bit[2])；抛体 EffectList 的 `UniversalProjectileFilter_Camp.FilterCamp` 是 `ECampRelation` 枚举 Enemy=**2**，别混。
> 🔎 口径核验（2026-12-04，推断待实测）：引擎 `ECampRelation` 实测条目顺序为 Same(0) / Neutral(1) / Enemy(2)，CampFilter 按 `1<<n` 取位即 Same=1 / Neutral=2 / Enemy=4，与本表一致；部分官方文档把 `CampFilter` 写成 Enemy=2 / Neutral=4，实为混用了 `FilterCamp` 的枚举值。落地前用 PIE 放一友一敌各测一次 2 和 4 覆盖。

## 4. 取消不进 CD 的标准组合

| 配置点 | 真值 | 作用 |
|--------|------|------|
| CDO `ConsumeTime` | `E_PESKILL_ConsumeTime_Finish`（=1） | 只有完整结束才扣 CD，取消/超时不扣 |
| `PESkillTask_ShowCancelBtn.CancelAction` | `PSkillCancelTaskAction_Deactivate`（=0） | 取消 = 直接停用技能 |
| `PESkillCancelPath` | SoftClassPath，脚本直写失败 → 用默认 UI | 取消按钮样式（可留默认） |
| 兜底 Transition | `Indicator → Exit on SequenceEnd` | 超时自动退出，不进 CD |

---

## 5. 其他高频 Task 字段速查

> ⭐ **字段真值 = 推理起点**：落地前以 `ue_read` task_detail 查询或 `pskill_get_task_properties`
> 读实际 Task 对象复核；知识表与引擎冲突时以回读为准并把差异记回本表。

### PESkillTask_SelectTransform（选点）

- ⭐ **自有字段只有 2 个**：`SelectMode`（EPESkillTransformSelectMode：点选 / 自身位置 / 目标位置）+ `MaxDistance`（float）；其余继承自基类（LifeMode / DelayTime / TargetType）
- ⚠️ 历史记录的 `Interval`（默认 -1 / 设 0.2 跟手）**在该 Task 上实测不存在**——与其他周期 Task 的 Interval 混淆，勿照写
- ⚠️ `PESkillTransformPicker_Point` / `CircleRadius` / `MaxSlopeAngle` 均**不存在**；落点指示器由选取系统自带，不在 Skill Task 层配
- 落点写入变量池 `SelectTransform`，供下游 Task 读:位置

### PESkillTask_SelectDirection（选方向）
- `Picker`：Instanced，`PESkillDirectionPicker_*`（Spline/Joystick/Rectangle/RightJoystick）
- 输出 → 变量池 `SelectDirection`，供 `LaunchProjectile.Dir=SelectDirection` 消费

### PESkillTask_SelectTargets（圈选目标）
- `Picker`：Instanced，`PESkillTargetPicker_*`（Sphere/Fan/Rectangle/Aim/RightJoystick）
- `Interval`：默认 -1（一次性），设正值变周期刷新
- 输出 → `SelectTargetActors`（供 `TakeDamage.TargetType=AllTarget` 消费 / `GetSelectTargetActor(1)` 读取）

#### PESkillTargetPicker_Fan（身前扇形圈选，近战/扇形 AOE 首选）

| 字段 | 类型 | 真值/写法 |
|------|------|----------|
| `CampFilter` | number（bitmask，继承自 Base）| `6`（中立+敌对）⚠️ **int 非字符串** |
| `Radius` | FFloatGetter | `{ Value = 300.0 }` |
| `Angle` | FFloatGetter | `{ Value = 180.0 }`（180=身前全范围）|
| `Height` | FFloatGetter | `{ Value = 200.0 }` |
| `ExclusionRadius` | FFloatGetter | `{ Value = 50.0 }`（反选半径，环形/月牙形挖内圈）|

### PESkillTask_TakeDamage（伤害）

| 字段 | 类型 | 真值/写法 |
|------|------|----------|
| `TargetType` | EPESkillSelectTarget | `"E_PESKILL_PickerType_AllTarget"`（打 SelectTargets 圈选结果）|
| `DamageValueWrapper` | FGameMagnitudeWrapper | `{ Value = 100.0 }`（Constant，直接写 Value）|
| `DamageTypeClass` | UClass* | `{ ["$ref"] = "/Script/Engine.DamageType", ["$class"] = "Class" }`（TakeDamage 直接字段）|
| `DamageTypeConfig.CurDamageType` | ERestrictedDamageType | ⚠️ **只读**，引擎从 DamageTypeClass 自动推导（技能伤害=3），不可写，勿在配置中声明 |
| `AttrFromCauserOrTarget` | EPEMagnitudeWrapperAttrSourceType | `"PEMagnitudeWrapperAttrSourceType_Causer"` |

### PESkillTask_ShowCancelBtn（取消按钮）
- `CancelAction`：PSkillCancelTaskAction（Deactivate=0）
- 放 **Indicate State** 中使用

### PESkillTask_DynamicStateChange（状态标签）
- `TagGroups.ActiveTag.GameplayTags`：`{ { TagName = "PawnState.ActivatingSkill.Selecting" } }`
- 标签需已注册

### PESkillTask_SpawnParticle（播特效）

| 字段 | 类型 | 真值/写法 |
|------|------|----------|
| `SoftTemplate` | UParticleSystem（软引用）| `"/Game/.../P_xxx.P_xxx"`（字符串路径）|
| `SpawnTarget` | EPESkillSpawnTargetType | 自身 `"E_PESKILL_SpawnTarget_Self"`；目标身上 `"E_PESKILL_SpawnTarget_SelectTarget"` |
| `ScaleType` | EPEAttachScaleRule | `"PEAttachScaleRule_KeepRelative"` |
| `Offset` | FTransform | 生成偏移（选点类型生效，可省略）|
| `AttachPos` | FMeshSocketSelector | 挂载位置（非选点类型生效，可省略）|

### PESkillTask_PlaySound（播音效）

| 字段 | 类型 | 真值/写法 |
|------|------|----------|
| `SoundPlayType` | EPSoundPlayType | `"EPSoundPlayType_All"`（双端都播）|
| `SpawnTarget` | EPESkillSpawnTargetType | `"E_PESKILL_SpawnTarget_Self"` |
| `Sound` | AkAudioEvent | `{ ["$ref"] = "/Game/.../Play_xxx.Play_xxx", ["$class"] = "AkAudioEvent" }` |

### PESkillTask_Lua（调用脚本函数）

| 字段 | 类型 | 真值/写法 |
|------|------|----------|
| `ActivateFunction.FunctionName` | string | `"OnCombo1HitCheck"`（Section 激活时调一次）|
| `TriggerFunction.FunctionName` | string | 周期触发（参数为 float）|
| `DeactivateFunction.FunctionName` | string | Section 结束时调 |

---

## 查询路由

1. **写 Task 字段** → 先查本表；本表无 → `catalogs/task-catalog.md` 对应 Task 条目核对参数。
2. **写 Picker** → 本表 §2 / §5-Fan；`catalogs/picker-catalog.md` 仅作选型参考，字段取值以本表为准。
3. **写抛体** → 本 skill 不制作抛体资产；方案中引用已有抛体路径，不存在时列为前置依赖（新建抛体的配置知识见 `../../ugc-basic-editor-ops/knowledge/projectile-editing.md`）。
4. **写枚举字段** → 查本文件「枚举真值速查表」（条目名 + 数值 + 语义，命中即停，不翻 LuaHelper 反射）。
5. **本表也查不到 + 样本盲区** → 才回 `catalogs/task-catalog.md` 保底。

---
# 枚举真值速查表（enum-truth）

> 定位：**技能域全部枚举的「条目名 + 数值 + 语义 + 坑」唯一真值源**，替代「翻 LuaHelper 反射文件确认枚举值」。
> 用法：配置/产出方案时遇到枚举字段，查本表选对字符串枚举名（如 `"E_PESKILL_SpawnTarget_Self"`），
> 只有少数 bitmask/通道字段（`CampFilter`、`TraceChannel`）才传 **int**。
>
> ⚠️ 数值来源：均为声明顺序 0 起递增。§1-§4（配置字段枚举）经 `ue.find_enum` 反射实测；
> §5-§8（运行时/状态/事件枚举）数值来自历史沉淀，配置时用字符串枚举名即可，无需关注数值。
> 条目名/语义来源：`PersistEffectSkillTypeDefine.lua`、`PESkillCDBase.lua`、`PESkillTask_PlaySound.lua`。

---

## 1. CD 相关

### EPESkillConsumeTimeType（CD 扣减时机，CDO `ConsumeTime`）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 0 | E_PESKILL_ConsumeTime_Activate | 激活时扣（直接释放技能默认，命中/落空都进 CD）|
| 1 | E_PESKILL_ConsumeTime_Finish | 结束时扣（选点/取消场景，取消/超时**不扣**）|
| 2 | E_PESKILL_ConsumeTime_Custom | 自定义（Lua 手动控 CD）|

### EPESkillCDType（CD 类型，`SkillCD.CDType`）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 0 | CDT_NONE | 空 |
| 1 | CDT_Timer | 计时 |
| 2 | CDT_Energy | 能量 |

> ⚠️ **有冷却必须写 `CDType = "CDT_Timer"`**。默认 CDT_NONE(0)，只写 CDRecoveryTime 不写
> CDType 会导致冷却不生效。

---

## 2. 目标相关

### EPESkillSpawnTargetType（特效/音效生成目标，`SpawnTarget`）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 0 | E_PESKILL_SpawnTarget_Self | 技能施法者（自身）|
| 1 | E_PESKILL_SpawnTarget_SelectTarget | 全部技能 Target（命中目标身上播特效用这个）|
| 2 | E_PESKILL_SpawnTarget_SelectTransform | 全部技能位置 |

### EPESkillSelectTarget（目标选择类型，`TargetType` / `GetSelectTargetActor` 参数）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 0 | E_PESKILL_PickerType_Self | 技能施法者 |
| 1 | E_PESKILL_PickerType_AllTarget | 全部技能 Target（SelectTargets 圈选结果）|

> `GetSelectTargetActor(1)` 即取 `SelectTargets` 圈选出的全部目标数组（`ULuaArrayHelper<AActor>`）。

---

## 3. 表现相关

### EPSoundPlayType（音效播放类型，`SoundPlayType`）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 0 | EPSoundPlayType_All | 模拟端 + 主控端均播放 |
| 1 | EPSoundPlayType_Autonomous | 仅主控端播放 |
| 2 | EPSoundPlayType_Simulation | 仅模拟端播放 |

### EPEAttachScaleRule（特效缩放规则，`ScaleType`）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 0 | PEAttachScaleRule_KeepRelative | 保持相对缩放 |
| 1 | PEAttachScaleRule_KeepSelf | 保持原始缩放 |

---

## 4. 数值/伤害相关

### EPEMagnitudeWrapperAttrSourceType（伤害属性来源，`AttrFromCauserOrTarget`）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 0 | PEMagnitudeWrapperAttrSourceType_Causer | Causer（伤害用施法者属性）|
| 1 | PEMagnitudeWrapperAttrSourceType_Target | Target |

### EPESkillValueCalculatorType（数值计算方式，`FGameMagnitudeWrapper.CalculatorType`）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 0 | EPESkillValueCalculatorType_Constant | 常数（`Value` 直接生效，最常用）|
| 1 | EPESkillValueCalculatorType_Plus | 加法（⚠️ 已废弃）|
| 2 | EPESkillValueCalculatorType_Multiply | 乘法（⚠️ 已废弃）|
| 3 | EPESkillValueCalculatorType_Calculator1 | 公式 ValueA×属性值+ValueB |
| 4 | EPESkillValueCalculatorType_CallLua | Lua 方法 |

### ECompareOperation（比较操作）
Equal / NotEqual / GreaterThan / LessThan / GreaterThanOrEqual / LessThanOrEqual

---

## 5. 状态机 / 输入 / 蓄力

### EPESkillDeActivateReason（技能失效原因，Lua 回调参数）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 0 | E_PESKILL_DeActivateReason_Normal | 正常结束 |
| 1 | E_PESKILL_DeActivateReason_Interrupt | 状态互斥打断 |
| 2 | E_PESKILL_DeActivateReason_Cancel | 主动取消 |
| 3 | E_PESKILL_DeActivateReason_Disable | 技能被 Disable |
| 4 | E_PESKILL_DeActivateReason_Unknown | Unknown |

### EPESkillInputType（技能输入类型，技能层）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 0 | E_PESKILL_INPUTTYPE_Trigger | 点按（每次按下触发 NextStep）|
| 1 | E_PESKILL_INPUTTYPE_PressAndRelease | 按下抬起（按下触发 Activate，抬起触发 DeActivate）|

### EPESkillEventInputType（输入事件触发时机，`PESkillEvent_Input` 事件的 `InputType` 属性）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 0 | EPESkillEventInputType_Click | 点击 |
| 1 | EPESkillEventInputType_Press | 按下 |
| 2 | EPESkillEventInputType_Release | 抬起 |
| 3 | EPESkillEventInputType_LongPress | 长按 |

> transition `on = "Input"` 用本枚举。**"按下选点/蓄力、松开释放"** = `on="Input"` + `event_props = { InputType = "EPESkillEventInputType_Release" }`
> （落地通道会自动补设事件属性并解析枚举，配置步骤说明中可直接给枚举名。）

### EPersistEffectClientEvent（客户端事件，Lua 回调/客户端侧）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 1 | InputPress | 按键按下 |
| 2 | InputRelease | 按键抬起 |

> ⚠️ `InputRelease` 是**本枚举的条目名**（客户端事件），**不是** transition `on` 的合法取值。
> 历史文档曾把 `on="InputRelease"` 误当 transition 事件名（会报 `Event class 'InputRelease' not found`），
> 正确写法是 `on="Input"`（事件类 `PESkillEvent_Input`）。

### EPESkillChargeState（蓄力状态，Lua 回调参数）
| 值 | 条目名 | 语义 |
|----|--------|------|
| 0 | PE_Charge_Failed | 蓄力失败（低于 MinChargeTime）|
| 1 | PE_Charge_Succ | 蓄力成功 |
| 2 | PE_Charge_Full | 满蓄 |
| 3 | PE_Charge_Max | 超过上限 |

---

## 6. 方向 / 属性修改 / 被动

### EDirection8（八方向）
Center / F（前）/ RF（右前）/ R（右）/ RB（右后）/ B（后）/ LB（左后）/ L（左）/ LF（左前）

### FPESkillAttributeModifyMethod（属性修改方式）
FPESkillAttributeModifyMethod_Temporarily（临时）/ _Forever（永久）/ _Continuous（持续）

### 被动技能枚举
| 枚举 | 条目 |
|------|------|
| EPEPassiveSkillDisplayType | Hidden(0) / AlwaysShow(1) / ShowWhenActive(2) / ShowOnTrigger(3) |
| EPEPassiveSkillTagsMatchType | And / Or |
| EPEPassiveSkillMergeType | TheOne（唯一）/ NoMerge（共存）|
| EPESkillMergeBehaviorType | Stack（堆叠）/ AddDuration（追加时长）/ RefreshDuration（刷新时长）|

---

## 7. 关键结构体（配置常用，字段照抄）

### FPESkillCDWapper（`SkillCD`，CDO 顶层）
| 字段 | 类型 | 说明 |
|------|------|------|
| CDType | EPESkillCDType | CD 类型（Timer/Energy）|
| CDRecoveryTime | number | CD/充能时间 |
| AllowRecoveryDuringActivation | boolean | 激活期间是否恢复 CD |
| MaxLayer | number | 最大充能层数 |
| CurLayer | number | 当前层数（⚠️ 多层充能必须写，否则初始层数静默丢失）|
| CDEnergyConsume | number | 持续消耗型每秒扣除速率 |
| AllowConsumeMinEnergy | number | 能量型最低消耗阈值（0~100）|

### FPESkillUIInfo（`UIInfo`，CDO 顶层）
| 字段 | 类型 | 说明 |
|------|------|------|
| SkillName | string | 技能名 |
| OverwriteSkillName | string | 覆盖名（非空时 UI 优先显示）|
| SkillDetail | string | 技能描述 |
| SkillIcon | FSoftObjectPath | 技能图标 |
| bUseSkillUISlot | boolean | 是否用预设 UI 槽位 |
| PESkillUIAsset | FSoftClassPath | 默认技能 UI 类 |
| SkillUISlot | FGameplayTag | 预设 UI 槽位 |

### FPESkillConsume（消耗，CDO 顶层）
| 字段 | 类型 | 说明 |
|------|------|------|
| ConsumeAttrItems | TArray<FPESkillConsumeAttribute> | 属性消耗（属性名 + 值）|
| ConsumeItems | TArray<FPESkillConsumeItem> | 物品消耗（ID + 数量）|

子结构：
- `FPESkillConsumeItem`：`ItemID`(int) + `ItemNum`(int)
- `FPESkillConsumeAttribute`：`GameAttribute`(FGameAttributeContainer) + `ConsumeValue`(number)

### FGameMagnitudeWrapper（数值 Wrapper，`DamageValueWrapper` 等）
| 字段 | 类型 | 说明 |
|------|------|------|
| CalculatorType | EPESkillValueCalculatorType | 计算方式（伤害写 Constant 即可）|
| Value | number | 数值（伤害直接写这个）|
| GameAttribute | FGameAttributeContainer | 属性名（公式用）|
| ValueA / ValueB | FFloatGetter | 公式参数 |
| TriggerFunction | FBindFunctionSelector | Lua 回调 |

---

## 8. 运行时 / 状态 / 事件枚举（Lua 回调参数 + 条件判定）

> 本组配置时通常不直接用字符串名，主要供 Lua 回调判断参数值 / 理解条件语义。

| 枚举 | 值（名称=整数，关键注释） |
|------|--------------------------|
| EPersistEffectClientEvent | InputPress=1（按下）/ InputRelease=2（抬起）；⚠️ 从 1 起始，无 0 值 |
| EPESkillActivatableReason | OK=0（可触发）/ InvalidParam=1 / CD=2（CD 未就绪）/ Cost=3（消耗不足）/ ActiveTag=4（Tag 不满足）/ Blueprint=5（定制逻辑不满足）/ Disable=6 / Activating=7（激活中）/ CustomCheck=8（自定义不满足）/ Unknown=9 |
| EPESkillTransformSourceType | SkillOwner=0（释放者自身，默认）/ SelectTransform=1（⚠️ 选点落点，火球/AOE 必须设此值，否则伤害中心在玩家身上）/ SelectTarget=2（选中目标位置）/ ClientMuzzlePos=3（客户端枪口） |
| ECampRelation | Same=0（同阵营）/ Neutral=1（中立）/ Enemy=2（敌对，最常用）|
| ESkillEventTargetCampType（类名） | 值名前缀 `ESkillEventCampRelationType_`：Same=0（所有友军阵营）/ Enemy=1（所有敌人）/ All=2（全部含自己）。**被动事件 `TargetCamp` 字段专用**，配置用值名 `ESkillEventCampRelationType_Enemy` |
| EPESkillInputStateType | Press=按下 / Release=抬起 / LongPress=长按（区别于 `EPESkillInputType`，此为条件判定用）|
| EPullTargetLocationType | Caster=拉到施法者身边 / SelectTransform=拉到选中位置 |
| EPullSpeedType | Scalar=匀速 / Curve=曲线 |
| EPESkillEventLongPressType | Continuous=持续检测（按住超阈值即触发）/ Release=抬起时检测（松开才判定）|
| EPESkillImpulseDir | SelectTransform=选中位置方向 / SkillOwner=施法者反方向 / SelectedDirection=选中方向 |
| EPESkillTargetConditionType | Valid=有合法目标 / Invalid=无合法目标 |
| EPersistEffectUnApplyReason | Buff/持续效果结束原因（`OnUnApply_BP(Owner, Reason)` 第二参）。主干参照六值：Normal/Cancel/Interrupt/SwitchDS/Recycled/Reset——**UGC 侧数值未实测**，写分支前 PIE 打印确认，勿按主干值盲写（官方答疑:24 官方文档入口） |

---

## 8.5 ⚠️ 三个「阵营」枚举/掩码易混（Enemy 值各不相同）

| 场景 | 类型 | Enemy 值 | 配置用值名 |
|------|------|---------|------------|
| 被动事件 `TargetCamp` 字段 | 枚举 `ESkillEventTargetCampType` | **1** | `ESkillEventCampRelationType_Enemy` |
| 抛体 `FilterCamp` | 枚举 `ECampRelation` | **2** | `ECampRelation.Enemy` |
| TargetPicker `CampFilter` | bitmask（int） | **4**(bit[2]) | `CampFilter = 6`（中立+敌对） |

> 别把事件的 1 当 Picker 的敌对用；Picker 敌对用 `6`（见本文件「字段真值速查表」Fan Picker 节 / picker-catalog）。
> ⭐ `ECampRelation` 真值源 = 引擎头 `UE4181/Engine/.../Engine/GameModeGeneralDataAsset.h:10-15`（Same=0/Neutral=1/Enemy=2）；
> 阵营关系**判定机制**（同 ID→Same 硬编码优先 / InvalidCampID→Neutral / 查表双向 / 默认 Enemy / 玩家阵营=队伍映射）
> 单源 = monster 域 `camp-relation.md` 定谳节——配阵营敌对关系前先读它，别按本表数字直接推语义。

---

## 快速检索指引

> 🔒 **命中即停**：枚举字段查本表 → 选对字符串枚举名 → 停，**不再翻 LuaHelper 反射**。
> 本表未覆盖的枚举 → `ue_read enum:` 或 `ue.find_enum` 反射兜底，命中后写回本表沉淀。
> bitmask/通道字段例外：`CampFilter`（int，6=中立+敌对）、`TraceChannel`（int）等**不是本表的枚举**，
> 见本文件「字段真值速查表」。

