# Event 组件清单

## 说明
- Event 的基类 `UPESkillEventBase` 提供 3 个 BlueprintImplementableEvent：`InitializeInternal_BP()`, `OnPostInitializeInternal_BP()`, `UnInitializeInternal_BP()`
- Event 触发时通过 `FActorSetter` / `FFloatSetter` 输出参数，下游 Condition/Action 可引用
- `outputs` 列中标注的 Setter 字段是事件触发时自动填充的，下游可读

---

## 分组 1: 伤害事件

| atom_id | 类名 | 用途 | tags | outputs(Setter) | config_params | self_constraints | source |
|---------|------|------|------|-----------------|---------------|-----------------|--------|
| `EVT_VICTIM_DAMAGE` | 受到伤害 / UPESkillEvent_VictimDamage | 自身受到伤害时触发 | `监听, 自身, 伤害相关` | DamageValue; TargetActor(攻击者人物/Pawn); TargetCauser(武器/载具/抛体); TargetVictim(受击者本体) | eRestrictedDamage(伤害类型); MatchTags(伤害Tag); DamagePosition(伤害部位); TargetCamp(阵营) | — | [代码] | <!-- PESkillEvent/PESkillEvent_Damage.h -->

> ⚠️ **TargetActor vs TargetCauser**（源码实证 `PESkillEvent_Damage.cpp:190-196`，勿再翻案）：
> `TargetActor` = 攻击者人物（Pawn）；`TargetCauser` = 武器/载具/抛体；`TargetVictim` = 受击者本体。
> **选型**：反击/反伤/追溯攻击者 → **`TargetActor`**（`PropertyName="SetSelectTargetOneActor"`）；用 `TargetCauser` 会打到武器上。
> `TargetVictim` 默认已绑 `SetSelectTargetOneActor`，只用 `TargetActor` 时须清空（否则覆盖目标池）。

| `EVT_CAUSER_DAMAGE` | 造成伤害 / UPESkillEvent_CauserDamage | 自身造成伤害时触发 | `监听, 自身, 伤害相关` | DamageValue; TargetActor; TargetCauser; TargetVictim | (同上) | — | [代码] | <!-- PESkillEvent/PESkillEvent_Damage.h -->
| `EVT_ACCUMULATED_RECEIVED_DAMAGE` | 累计受到伤害 / UPESkillEvent_AccumulatedReceivedDamage | 累计受到伤害达到阈值时触发 | `监听, 自身, 伤害相关` | AccumulatedDamageValue(FFloatSetter) | ClearTime(float,清空时间秒); TriggerThreshold(FFloatGetter,触发阈值) | — | [代码] | <!-- PESkillEvent/PESkillEvent_AccumulatedDamage.h -->
| `EVT_ACCUMULATED_CAUSED_DAMAGE` | 累计造成伤害 / UPESkillEvent_AccumulatedCausedDamage | 累计造成伤害达到阈值时触发 | `监听, 自身, 伤害相关` | AccumulatedDamageValue(FFloatSetter) | ClearTime; TriggerThreshold | — | [代码] | <!-- PESkillEvent/PESkillEvent_AccumulatedDamage.h -->

## 分组 2: 击杀/死亡事件

| atom_id | 类名 | 用途 | tags | outputs(Setter) | config_params | self_constraints | source |
|---------|------|------|------|-----------------|---------------|-----------------|--------|
| `EVT_ON_KILLED` | 击杀 / UPESkillEvent_OnKilled | 自身击杀目标时触发 | `监听, 自身, 击杀相关` | TargetActor(FActorSetter,击杀目标); TargetHitPart(FFloatSetter,击中部位) | eRestrictedDamage; MatchTags; DamagePosition; TargetCamp(击杀目标阵营) | — | [代码] | <!-- PESkillEvent/PESkillEvent_OnKilled.h -->
| `EVT_BE_KILLED` | 死亡 / UPESkillEvent_BeKilled | 自身被击杀时触发 | `监听, 自身, 击杀相关` | SourceActor(FActorSetter,击杀来源); SourceHitPart(FFloatSetter) | eRestrictedDamage; MatchTags; DamagePosition; TargetCamp | — | [代码] | <!-- PESkillEvent/PESkillEvent_BeKilled.h -->
| `EVT_ASSIST` | 助攻 / UPESkillEvent_Assist | 助攻时触发 | `监听, 自身, 击杀相关` | — | — | — | [代码] | <!-- PESkillEvent/PESkillEvent_Assist.h -->

## 分组 3: 武器事件

| atom_id | 类名 | 用途 | tags | outputs(Setter) | config_params | self_constraints | source |
|---------|------|------|------|-----------------|---------------|-----------------|--------|
| `EVT_WEAPON_HIT` | 武器命中 / UPESkillEvent_WeaponHit | 武器命中目标时触发 | `监听, 自身, 武器相关` | HitActor(FActorSetter); HitPart(FFloatSetter) | CounterConfigs(计数器配置); TargetCamp(阵营) | — | [代码] | <!-- PESkillEvent/PESkillEvent_WeaponHit.h -->
| `EVT_WEAPON_FIRE` | 武器开火 / UPESkillEvent_WeaponFire | 武器开火时触发 | `监听, 自身, 武器相关` | — | (无自定义参数，继承WeaponBase通用配置) | — | [代码] | <!-- PESkillEvent/Weapon/PESkillEvent_WeaponFire.h -->
| `EVT_WEAPON_STOP_FIRE` | 武器停火 / UPESkillEvent_WeaponStopFire | 武器停止开火时触发 | `监听, 自身, 武器相关` | — | (无自定义参数) | — | [代码] | <!-- PESkillEvent/Weapon/PESkillEvent_WeaponStopFire.h -->
| `EVT_WEAPON_RELOAD` | 武器换弹 / UPESkillEvent_WeaponReload | 武器换弹时触发 | `监听, 自身, 武器相关` | — | (无自定义参数) | — | [代码] | <!-- PESkillEvent/Weapon/PESkillEvent_WeaponReload.h -->
| `EVT_WEAPON_SCOPE` | 武器开镜 / UPESkillEvent_WeaponScope | 武器开镜/关镜时触发 | `监听, 自身, 武器相关` | — | bListenScopeIn(bool,监听开镜)[true=开镜触发,false=关镜触发] | — | [代码] | <!-- PESkillEvent/Weapon/PESkillEvent_WeaponScope.h -->
| `EVT_WEAPON_SWITCH` | 武器切换 / UPESkillEvent_WeaponSwitch | 武器切换时触发 | `监听, 自身, 武器相关` | — | WeaponSwitch(EWeaponSwitchWay)[SwitchIn=装备时/SwitchOut=卸下时] | — | [代码] | <!-- PESkillEvent/Weapon/PESkillEvent_WeaponSwitch.h -->

## 分组 4: 治疗事件

| atom_id | 类名 | 用途 | tags | outputs(Setter) | config_params | self_constraints | source |
|---------|------|------|------|-----------------|---------------|-----------------|--------|
| `EVT_VICTIM_RECOVER` | 受到治疗 / UPESkillEvent_VictimRecover | 自身被治疗时触发 | `监听, 自身, 属性相关` | RecoverValue(FFloatSetter); RecoverInstigator; RecoverCauser; RecoverTarget | eListenTimer; TagsMatchType+MatchTags(治疗Tag) | — | [代码] | <!-- PESkillEvent/PESkillEvent_RecoverHeal.h -->
| `EVT_CAUSER_RECOVER` | 造成治疗 / UPESkillEvent_CauserRecover | 自身治疗他人时触发 | `监听, 自身, 属性相关` | (同上) | (同上) | — | [代码] | <!-- PESkillEvent/PESkillEvent_RecoverHeal.h -->

## 分组 5: 角色状态事件

| atom_id | 类名 | 用途 | tags | outputs(Setter) | config_params | self_constraints | source |
|---------|------|------|------|-----------------|---------------|-----------------|--------|
| `EVT_ATTRIBUTE` | 属性变化 / UPESkillEvent_Attribute | 指定属性变化时触发 | `监听, 自身, 属性相关` | CurrentValue(FFloatSetter,变化量) | GameAttribute(FGameAttributeContainer,监听属性) | — | [代码] | <!-- PESkillEvent/PESkillEvent_Attribute.h -->
| `EVT_STATE_CHANGE` | 状态改变 / UPESkillEvent_StateChange | 角色动态状态Tag变化时触发 | `监听, 自身, 状态相关` | — | StateTags(FGameplayTagContainer,监听的Tag) | — | [代码] | <!-- PESkillEvent/PESkillEvent_StateChange.h -->
| `EVT_JUMP` | 跳跃 / UPESkillEvent_Jump | 跳跃达到指定次数时触发 | `监听, 自身, 状态相关` | — | CompareOperation(比较方式); JumpCount(int,默认=1) | — | [代码] | <!-- PESkillEvent/PESkillEvent_Jump.h -->
| `EVT_CHARACTER_ON_LANDED` | 角色落地 / UPESkillEvent_CharacterOnLanded | 角色落地时触发 | `监听, 自身, 状态相关` | — | — | — | [代码] | <!-- PESkillEvent/PESkillEvent_CharacterOnLanded.h -->

## 分组 6: 技能状态事件

| atom_id | 类名 | 用途 | tags | outputs(Setter) | config_params | self_constraints | source |
|---------|------|------|------|-----------------|---------------|-----------------|--------|
| `EVT_SKILL` | 技能事件 / UPESkillEvent_Skill | 技能激活/退出等状态变化时触发 | `监听, 自身, 状态相关` | — | bOnlyOwnerSkill(只监听所属技能); MonitorType(监听类型:Slot/Tags); SkillSlots; SkillTags; eSkillState(监听状态) | — | [代码] | <!-- PESkillEvent/PESkillEvent_Skill.h -->
| `EVT_SEQUENCE_END` | 阶段结束 / UPESkillEvent_SequenceEnd | 技能某个阶段 Sequence 播放结束时触发 | `监听, 自身, 状态相关` | — | bOnlyFinished(bool,仅完整播放结束) | — | [代码] | <!-- PESkillEvent/PESkillEvent_SequenceEnd.h -->
| `EVT_STATE_JUMP` | 阶段跳转 / UPESkillEvent_StateJump | 技能状态跳转时触发 | `监听, 自身, 状态相关` | — | SourceStateName(FName,来源阶段,空=任意); TargetStateName(FName,目标阶段,空=任意) | — | [代码] | <!-- PESkillEvent/PESkillEvent_StateJump.h -->

## 分组 7: 输入/时间事件

| atom_id | 类名 | 用途 | tags | outputs(Setter) | config_params | self_constraints | source |
|---------|------|------|------|-----------------|---------------|-----------------|--------|
| `EVT_INPUT` | 输入事件 / UPESkillEvent_Input | 按键/摇杆输入时触发 | `监听, 自身, 输入相关` | PressTime(FFloatSetter,按键时长) | InputType(EPESkillEventInputType: Click=点击,Press=按下,Release=抬起,LongPress=长按); LongPressType(EPESkillEventLongPressType: Continuous=持续检测, Release=抬起时检测); LongPressTime(float) | — | [代码] | <!-- PESkillEvent/PESkillEvent_Input.h -->
| `EVT_TIMER` | 周期触发 / UPESkillEvent_Timer | 按间隔周期触发 | `监听, 自身, 时间相关` | — | Interval(FFloatGetter,间隔时间秒) | — | [代码] | <!-- PESkillEvent/PESkillEvent_Timer.h -->
| `EVT_DELAY` | 延迟触发 / UPESkillEvent_Delay | 延迟指定时间后触发一次 | `监听, 自身, 时间相关` | — | Delay(FFloatGetter,延迟时间秒) | — | [代码] | <!-- PESkillEvent/PESkillEvent_Delay.h -->

## 分组 8: 碰撞/抛体事件

| atom_id | 类名 | 用途 | tags | outputs(Setter) | config_params | self_constraints | source |
|---------|------|------|------|-----------------|---------------|-----------------|--------|
| `EVT_HIT_ACTOR` | 碰撞事件 / UPESkillEvent_HitActor | Actor 物理碰撞时触发 | `监听, 自身, 碰撞相关` | TargetActor(FActorSetter,碰撞到的Actor) | FilterContainer(碰撞过滤器); bNavMeshCheck; Extent(Nav检测容差) | — | [代码] | <!-- PESkillEvent/PESkillEvent_HitActor.h -->
| `EVT_PROJECTILE_LAUNCH` | 抛体发射 / UPESkillEvent_ProjectileLaunch | 抛体发射时触发 | `监听, 自身, 碰撞相关` | ProjectileSetter(FActorSetter,发射的抛体) | ProjectileTags(FGameplayTagContainer,抛体Tag过滤) | — | [代码] | <!-- PESkillEvent/PESkillEvent_ProjectileLaunch.h -->

## 分组 9: 系统事件

| atom_id | 类名 | 用途 | tags | outputs(Setter) | config_params | self_constraints | source |
|---------|------|------|------|-----------------|---------------|-----------------|--------|
| `EVT_GMP` | GMP事件 / UPESkillEvent_GMP | GMP 消息总线事件触发 | `监听, 全局, 状态相关` | — | TargetEventTag(FGameplayTag,监听的事件Tag) | — | [代码] | <!-- PESkillEvent/PESkillEvent_GMP.h -->

## 分组 10: 背包事件

| atom_id | 类名 | 用途 | tags | outputs(Setter) | config_params | self_constraints | source |
|---------|------|------|------|-----------------|---------------|-----------------|--------|
| `EVT_BACKPACK_OPERATE` | 背包操作 / UPESkillEvent_BackpackOperate | 背包物品增删使用时触发 | `监听, 自身, 背包相关` | — | MonitorType(EPEBackpackMonitorType)[监控道具ID/监控道具Tag]; ItemTags(FGameplayTagContainer,Tag模式); ItemIDWrapper(FIntGetter,ID模式); OperationType(Bitmask:EPEBackpackOperationType)[所有/拾取/丢弃/使用/销毁] | 跨域依赖backpack；NodeType禁止Monster/MagicField | [代码] | <!-- PESkillEvent/Backpack/PESkillEvent_BackpackOperate.h -->


