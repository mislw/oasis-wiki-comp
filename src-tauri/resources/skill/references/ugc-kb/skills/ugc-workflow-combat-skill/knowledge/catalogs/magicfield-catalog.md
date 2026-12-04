# MagicField 组件清单

## 说明
- 法术场由 `TASK_SPAWN_MAGIC_FIELD` Task 生成
- `APESkillMagicFieldActorBase` 是场地 Actor，内含区域检测 + Action 列表
- Action 在目标进出区域时执行（类似 Trigger）
- MagicFieldActionBase 提供 `ExecuteAction_BP` BlueprintImplementableEvent
- MagicFieldActorBase 提供 `InitializeMagicField_BP` BlueprintImplementableEvent

---

## 法术场 Actor

| atom_id | 类名 | 用途 | tags | config_params | Lua 接口 | source |
|---------|------|------|------|---------------|----------|--------|
| `MF_ACTOR_BASE` | 法术场Actor / APESkillMagicFieldActorBase | 区域检测+执行 Action | `召唤, 范围, 法术场` | MagicFieldConfig(FMagicFieldConfig, 法术场配置); OwnerActor(AActor*, 网络同步); OwnerSkill(UPersistEffectSkill*) | `InitializeMagicField_BP()`, `OnRep_AttachmentReplication_BP()` | [代码] | <!-- MagicField/PESkillMagicFieldActorBase.h -->

## 法术场 Action

| atom_id | 类名 | 用途 | tags | config_params | Lua 接口 | source |
|---------|------|------|------|---------------|----------|--------|
| `MF_ACTION_BASE` | Action基类 / UPESkillMagicFieldActionBase | 法术场行为基类 | `逻辑, 范围, 法术场` | — | `ExecuteAction_BP()` (BlueprintImplementableEvent) | [代码] | <!-- MagicField/Actions/PESkillMagicFieldActionBase.h -->
| `MF_ACTION_ACTIVATE_SKILL` | 释放技能 / UPESkillMagicFieldAction_ActivateSkill | 进入区域时给目标释放技能 | `增益, 范围, 法术场` | SkillClasses(TArray<TSubclassOf<UPersistEffectSkill>>, 技能Class列表) | — | [代码] | <!-- MagicField/Actions/PESkillMagicFieldAction_ActivateSkill.h -->
| `MF_ACTION_ADD_BUFF` | 添加Buff / UPESkillMagicFieldAction_AddBuff | 进入区域时给目标加 Buff | `增益, 范围, Buff` | BuffAddConfig(FPEBuffAddConfig, 添加Buff配置) | — | [代码] | <!-- MagicField/Actions/PESkillMagicFieldAction_AddBuff.h -->
| `MF_ACTION_REMOVE_BUFF` | 移除Buff / UPESkillMagicFieldAction_RemoveBuff | 进入区域时移除目标 Buff | `减益, 范围, Buff` | RemoveBuffConfig(FPEBuffRemoveConfig, 移除Buff配置) | — | [代码] | <!-- MagicField/Actions/PESkillMagicFieldAction_RemoveBuff.h -->
| `MF_ACTION_LUA` | Lua脚本 / UPESkillMagicFieldAction_Lua | 进入/离开区域时调 Lua | `逻辑, 范围, 法术场` | ExecuteFunction(FBindFunctionSelector, 执行函数) | — | [代码] | <!-- MagicField/Actions/PESkillMagicFieldAction_Lua.h -->


