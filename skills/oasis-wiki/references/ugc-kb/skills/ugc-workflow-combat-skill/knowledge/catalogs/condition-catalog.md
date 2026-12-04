# Condition 组件清单

## 说明
- Condition 基类 `UPESkillConditionBase` 提供两个共用属性：`ConditionCompareType`(比较条件) 和 `ConditionResultType`(返回结果)
- Condition 无 BlueprintImplementableEvent（逻辑全在 C++ 中）

### 条件组合方式

| 逻辑 | 实现方式 | 说明 |
|------|---------|------|
| **AND** | 同一 ECA 链路中串联多个 Condition | 链路内所有 Condition 必须全部通过才触发 Action |
| **OR** | 配置多条独立 ECA 分支（同一被动技能内多组 Event→Condition→Action） | 任一分支通过即触发对应 Action |
| **AND+OR 混合** | 多分支 + 各分支内串联 | 分支间 OR，分支内 AND |
| **复杂嵌套** | `COND_CUSTOM`（Lua 返回 bool） | 当声明式组合无法表达时的兜底方案 |

>编辑器中配置：被动技能→添加多组 Event/Condition/Action 即为 OR 分支；同组内添加多个 Condition 即为 AND。

---

## 分组 1: 属性/数值条件

| atom_id | 类名 | 用途 | tags | config_params | self_constraints | source |
|---------|------|------|------|---------------|-----------------|--------|
| `COND_ATTR_PERCENT` | 属性百分比比较 / UPESkillCondition_AttrPercentComparer | 比较属性百分比（如 HP<30%） | `判断, 自身, 直接` | Comparer(FAttrPercentComparer) — 内含属性选择+比较操作符+阈值 | 旧字段已废弃，使用 Comparer 新字段 | [代码] | <!-- PESkillConditions/PESkillCondition_AttrPercentComparer.h -->
| `COND_PROBABILITY` | 概率判断 / UPESkillCondition_Probability | 按概率随机通过 | `判断, 自身, 直接` | Probability(FFloatGetter)[0~1.0] | — | [代码] | <!-- PESkillConditions/PESkillCondition_Probability.h -->

## 分组 2: 状态/身份条件

| atom_id | 类名 | 用途 | tags | config_params | self_constraints | source |
|---------|------|------|------|---------------|-----------------|--------|
| `COND_ACTOR_HAS_STATE` | 角色状态Tag / UPESkillCondition_ActorHasState | 检查角色是否拥有指定状态Tag | `判断, 自身, 直接` | CheckStateTags(FGameplayTagContainer) | — | [代码] | <!-- PESkillConditions/PESkillCondition_ActorHasState.h -->
| `COND_IN_TEAM` | 队伍人数 / UPESkillCondition_InTeam | 检查队伍存活人数 | `判断, 自身, 直接` | CompareOperation(ECompareOperation); LiveTeamMateCount(int,默认=0) | — | [代码] | <!-- PESkillConditions/PESkillCondition_InTeam.h -->
| `COND_PERSON_PERSPECTIVE` | 人称视角 / UPESkillCondition_PersonPerspective | 检查当前是否为指定人称 | `判断, 自身, 直接` | TargetPersonPerspective(EPEPersonPerspectiveType,默认=TPP) | — | [代码] | <!-- PESkillConditions/PESkillCondition_PersonPerspective.h -->

## 分组 3: 输入/方向条件

| atom_id | 类名 | 用途 | tags | config_params | self_constraints | source |
|---------|------|------|------|---------------|-----------------|--------|
| `COND_INPUT` | 输入状态 / UPESkillCondition_Input | 检查当前输入状态（按下/抬起/长按） | `判断, 自身, 直接` | InputType(EPESkillInputStateType); LongPressedTime(float,长按判定时间) | — | [代码] | <!-- PESkillConditions/PESkillCondition_Input.h -->
| `COND_DIRECTION` | 方向检测 / UPESkillCondition_Direction | 检查角色朝向是否在指定角度范围内 | `判断, 自身, 直接` | DirectionType(EPEConditionCheckDirectionType); MinAngle(float,-180~180,默认=-45); MaxAngle(float,默认=45); OwnerPitch; OwnerYaw | — | [代码] | <!-- PESkillConditions/PESkillCondition_Direction.h -->

## 分组 4: 频次/时间条件

| atom_id | 类名 | 用途 | tags | config_params | self_constraints | source |
|---------|------|------|------|---------------|-----------------|--------|
| `COND_EVENT_COUNTER` | 事件计数器 / UPESkillCondition_EventCounter | 事件触发次数达到阈值时通过 | `判断, 自身, 直接` | TargetCount(FFloatGetter,激活计数); StepValue(FFloatGetter,步进值); TimeThreshold(FFloatGetter,时效秒); bResetOnTrigger(bool) | — | [代码] | <!-- PESkillConditions/PESkillCondition_EventCounter.h -->
| `COND_EVENT_TIME_INTERVAL` | 事件时间间隔 / UPESkillCondition_EventTimeInterval | 事件间隔时间满足条件时通过 | `判断, 自身, 直接` | EventType(EPESkillEventTimeIntervalType); TimeThreshold(FFloatGetter,累计时间秒); CompareOperation | — | [代码] | <!-- PESkillConditions/PESkillCondition_EventTimeInterval.h -->

## 分组 5: 目标有效性条件

| atom_id | 类名 | 用途 | tags | config_params | self_constraints | source |
|---------|------|------|------|---------------|-----------------|--------|
| `COND_VALID_TARGETS` | 有效目标 / UPESkillCondition_ValidSelectedTargets | 检查变量池中是否有合法选中目标 | `判断, 自身, 直接` | TargetCondition(EPESkillTargetConditionType: Valid=有合法目标, Invalid=没有合法目标) | — | [代码] | <!-- PESkillConditions/PESkillCondition_ValidSelectedTargets.h -->
| `COND_VALID_TRANSFORM` | 有效选点 / UPESkillCondition_ValidSelectedTransform | 检查变量池中是否有合法选中位置 | `判断, 自身, 直接` | TransformCondition(EPESkillTransformConditionType) | — | [代码] | <!-- PESkillConditions/PESkillCondition_ValidSelectedTransform.h -->

## 分组 6: 自定义/跨域条件

| atom_id | 类名 | 用途 | tags | config_params | self_constraints | source |
|---------|------|------|------|---------------|-----------------|--------|
| `COND_CUSTOM` | 自定义Lua条件 / UPESkillCondition_Custom | 调用 Lua 函数返回 bool | `判断, 自身, 直接` | LuaFunction(FBindFunctionSelector, BindFuncRet="bool") | 需绑定 PersistEffectSkill 上的 Lua 函数 | [代码] | <!-- PESkillConditions/PESkillCondition_Custom.h -->
| `COND_BACKPACK_ITEM` | 背包物品 / UPESkillCondition_BackpackItem | 检查背包中物品数量 | `判断, 自身, 直接` | ItemIDWrapper(FIntGetter,物品ID); CompareOperation; CompareValueWrapper(FIntGetter,比较值) | 跨域依赖 backpack | [代码] | <!-- PESkillConditions/Backpack/PESkillCondition_BackpackItem.h -->


