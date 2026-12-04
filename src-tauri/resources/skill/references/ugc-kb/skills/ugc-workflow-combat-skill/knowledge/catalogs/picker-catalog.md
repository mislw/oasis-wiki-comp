# Picker 组件清单

## 说明
- Picker 作为 **Instanced 子对象** 嵌入到 SelectTargets/SelectDirection/SelectTransform Task 中
- 编辑器操作时需用 `pskill_new_subobject` 创建 Picker 实例
- Picker 基类提供 Color/Progress/IndicatorType 等通用表现配置
- TargetPicker 基类提供 CampFilter/MaxNum/SortType/ExtraFilters 等通用过滤配置

---

## 分组 1: 目标选取器 (TargetPicker)

> 用于 `TASK_SELECT_TARGETS`，决定圈选形状和范围

| atom_id | 类名 | 用途 | tags | config_params | self_constraints | source |
|---------|------|------|------|---------------|-----------------|--------|
| `PICKER_TARGET_SPHERE` | 球形选取 / UPESkillTargetPicker_Sphere | 球形范围圈选目标 | `选取, 范围, 直接` | Radius(FFloatGetter) | 基类通用：MaxNum/CampFilter(bitmask)/SortType/ExtraFilters/StartTransform | [代码] | <!-- Picker/PESkillTargetPicker_Sphere.h -->
| `PICKER_TARGET_FAN` | 扇形选取 / UPESkillTargetPicker_Fan | 扇形范围圈选目标 | `选取, 范围, 直接` | Radius(FFloatGetter); Angle(FFloatGetter); Height(FFloatGetter); ExclusionRadius(FFloatGetter,反选半径) | 同上 | [代码] | <!-- Picker/PESkillTargetPicker_Fan.h -->
| `PICKER_TARGET_RECTANGLE` | 矩形选取 / UPESkillTargetPicker_Rectangle | 矩形范围圈选目标 | `选取, 范围, 直接` | Width(FFloatGetter); Length(FFloatGetter); Height(FFloatGetter) | 同上 | [代码] | <!-- Picker/PESkillTargetPicker_Rectangle.h -->
| `PICKER_TARGET_AIM` | 瞄准选取 / UPESkillTargetPicker_Aim | 射线检测选取单个目标 | `选取, 单体, 远程` | TraceDistance(FFloatGetter); SweepSphereRadius(float,默认≥1) | 同上 | [代码] | <!-- Picker/PESkillTargetPicker_Aim.h -->
| `PICKER_TARGET_RIGHT_JOYSTICK` | 右摇杆选取 / UPESkillTargetPicker_RightJoystick | 根据右摇杆方向选取 | `选取, 范围, 直接` | JoyStickRangeRadius(FFloatGetter)[默认=100]; RangeRadius(FFloatGetter)[默认=100]; RangeHeight(FFloatGetter)[默认=200]; RotateToJoystick(bool)[默认=false] | 同上 | [代码] | <!-- Picker/PESkillTargetPicker_RightJoystick.h -->

**TargetPicker 基类通用参数**：

| 参数 | 类型 | 说明 |
|------|------|------|
| MaxNum | FIntGetter | 最大选取数量 |
| CampFilter | int32 (Bitmask) | 快速阵营过滤（⚠️ `2`=中立非敌对，见下方速查）；与 FILTER_CAMP 二选一 |
| SortType | EPESkillTargetsSortType | 排序方式 |
| SortFunction | FBindFunctionSelector | 自定义排序（SortType=Custom时） |
| ShouldBeVisible | bool | 是否需要可见 |
| ExtraFilters | TArray<UPESkillFilter*> (Instanced) | 额外过滤器列表 |
| StartTransform | FPESkillTransformOffset | 选取中心来源（枚举值见 `../field-truth.md` §8 `EPESkillTransformSourceType`） |

**`CampFilter` 位掩码速查**：

```
bit[0]=1 = 同阵营 (Same)     ← 一般不单独用
bit[1]=2 = 中立   (Neutral)  ← ⚠️ 别和枚举 Enemy=2 搞混！
bit[2]=4 = 敌对   (Enemy)    ← 这才是"打敌人"的 bit
```

| 目标 | CampFilter 值 | 说明 |
|------|--------------|------|
| 只打敌人 | **6** (=2+4) | 最常用，中立+敌对 |
| 打所有人 | **7** (=1+2+4) | 含同阵营 |

**`CampFilter` vs `FILTER_CAMP` 选型**：

| | CampFilter (bitmask) | FILTER_CAMP (enum 子对象) |
|------|---------------------|--------------------------|
| 位置 | Task 基类直接属性 | ExtraFilters 中的 Instanced 子对象 |
| 类型 | `int32` 位掩码 | `ECampRelation` 枚举 |
| Enemy 值 | **4** (bit[2]) | **2** (`ECampRelation.Enemy`) |
| 创建方式 | 直接设属性 | `pskill_new_subobject(state, track, sec, 'ExtraFilters', 'PESkillFilter_Camp')` |
| 何时用 | 简单场景（只需阵营过滤） | 需要组合多个 Filter 时（如同时过滤 ActorClass + Camp） |
| ⚠️ | **二选一，不要同时配置** | 同上 |

---

## 分组 2: 方向选取器 (DirectionPicker)

> 用于 `TASK_SELECT_DIRECTION`，决定方向获取方式

| atom_id | 类名 | 用途 | tags | config_params | self_constraints | source |
|---------|------|------|------|---------------|-----------------|--------|
| `PICKER_DIR_JOYSTICK` | 摇杆方向 / UPESkillDirectionPicker_Joystick | 从摇杆输入获取方向 | `选取, 自身, 直接` | (无额外参数) | — | [代码] | <!-- Picker/PESkillDirectionPicker_Joystick.h -->
| `PICKER_DIR_RECTANGLE` | 矩形方向 / UPESkillDirectionPicker_Rectangle | 矩形区域内获取方向 | `选取, 自身, 直接` | (继承 DirectionPickerBase 通用参数) | — | [代码] | <!-- Picker/PESkillDirectionPicker_Rectangle.h -->
| `PICKER_DIR_RIGHT_JOYSTICK` | 右摇杆方向 / UPESkillDirectionPicker_RightJoystick | 从右摇杆获取方向 | `选取, 自身, 直接` | JoyStickRangeRadius(FFloatGetter)[默认=100]; DirectionType(ERightJoystickDirectionType)[Arrow/Fan]; Width(FFloatGetter)[默认=30,Arrow模式]; HalfAngle(FFloatGetter)[默认=30,Fan模式]; RotateToJoystick(bool) | — | [代码] | <!-- Picker/PESkillDirectionPicker_RightJoystick.h -->
| `PICKER_DIR_SPLINE` | 样条方向(抛物线) / UPESkillDirectionPicker_Spline | 抛物线投掷方向选取 | `选取, 自身, 直接` | PickerParam(FSplinePickerParams){DirectionType(enum)[Camera/AimTarget]; OffsetType(enum)[Pawn/Muzzle]; Offset(FTransform)[默认Z=88]; GravityScale(float)[默认=1]; ProjectileSpeed(float)[默认=500]; AimTraceDistance(float)[默认=2000]} | — | [代码] | <!-- Picker/PESkillDirectionPicker_Spline.h -->

---

## 分组 3: 位置选取器 (TransformPicker)

> 用于 `TASK_SELECT_TRANSFORM`，决定选点方式

| atom_id | 类名 | 用途 | tags | config_params | self_constraints | source |
|---------|------|------|------|---------------|-----------------|--------|
| `PICKER_TRANS_POINT` | 点选取 / UPESkillTransformPicker_Point | 地面点选（最常用） | `选取, 范围, 直接` | MaxDistance(FFloatGetter); CircleRadius(FFloatGetter); TargetAreaType(EPESkillPointPickerType); IgnoreOverlap(bool); MaxSlopeAngle(float); CollisionActorFilter; OverlapActorTypes | — | [代码] | <!-- Picker/PESkillTransformPicker_Point.h -->
| `PICKER_TRANS_MULT_RING` | 多重环形 / UPESkillTransformPicker_MultRing | 多点随机选取 | `选取, 范围, 直接` | MinDistance(float); MaxDistance(float); CountMin(int); CountMax(int); CircleRadius(float); bCanReach(bool); bSnapToNavMesh(bool); MaxSlopeAngle(float) | — | [代码] | <!-- Picker/PESkillTransformPicker_MultRing.h -->
| `PICKER_TRANS_RIGHT_JOYSTICK` | 右摇杆位置 / UPESkillTransformPicker_RightJoystick | 右摇杆控制位置 | `选取, 范围, 直接` | JoyStickRangeRadius(FFloatGetter)[默认=100]; RotateToJoystick(bool); IgnoreOverlap(bool)[默认=true]; TargetAreaType(EPESkillPointPickerType); CircleRadius(FFloatGetter)[默认=100,Circle模式]; MaxSlopeAngle(float)[默认=20]; OverlapActorTypes(FGameplayTagContainer); CollisionActorFilter(FProjectileFilterContainer) | — | [代码] | <!-- Picker/PESkillTransformPicker_RightJoystick.h -->

---

## 分组 4: 目标过滤器 (Filter)

> 嵌入 TargetPicker 的 ExtraFilters 中使用

| atom_id | 类名 | 用途 | tags | config_params | self_constraints | source |
|---------|------|------|------|---------------|-----------------|--------|
| `FILTER_ACTOR_CLASS` | Actor类过滤 / UPESkillFilter_ActorClass | 按 Actor 类型过滤 | `过滤, 范围, 直接` | ActorClass(TArray<TSubclassOf<AActor>>) | — | [代码] | <!-- Picker/PESkillFilter.h -->
| `FILTER_CAMP` | 阵营过滤 / UPESkillFilter_Camp | 按阵营关系过滤（单值枚举，放入 ExtraFilters） | `过滤, 范围, 直接` | FilterCamp(ECampRelation): Same=0 / Neutral=1 / Enemy=2 | — | [代码] | <!-- Picker/PESkillFilter.h -->
| `FILTER_ENTITY_TYPE` | 实体类型过滤 / UPESkillFilter_EntityType | 按实体类型Tag过滤 | `过滤, 范围, 直接` | IncludedEntityTypes(FGameplayTagContainer) | — | [代码] | <!-- Picker/PESkillFilter.h -->
| `FILTER_BIND_FUNCTION` | 自定义条件过滤 / UPESkillFilter_BindFunction | Lua 自定义过滤逻辑 | `过滤, 范围, 直接` | TriggerFunction(FBindFunctionSelector) | 需绑定返回 bool 的 Lua 函数 | [代码] | <!-- Picker/PESkillFilter.h -->
| `FILTER_NOT_TEAMMATE` | 非队友过滤 / UPESkillFilter_NotTeammate | 排除队友 | `过滤, 范围, 直接` | — | — | [代码] | <!-- Picker/PESkillFilter.h -->
| `FILTER_ACTOR_HAS_STATE` | 状态Tag过滤 / UPESkillFilter_ActorHasState | 按状态Tag过滤 | `过滤, 范围, 直接` | CheckStateTags(FGameplayTagContainer) | — | [代码] | <!-- Picker/PESkillFilter.h -->

---

