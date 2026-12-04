# 技能编辑器落地通道知识（pskill_* API 与复杂属性写入）

> 技能编辑器落地通道知识（pskill_* API，技能域私有）；产出「配置步骤说明」的事实来源，
> 具备 MCP 能力时 pskill_*/ObjectToolset 写法可直接执行。
> 通用写入范式与保存规则见 `../../ugc-basic-editor-ops/knowledge/pitfalls.md`。
> ⭐ 写入形态规范单源：`../../ugc-basic-editor-ops/knowledge/property-write-toolset.md`（ObjectToolset 优先，含标量）。

---

## 0. 落地 SOP（MCP 执行模式，按序执行）

```
① 通道自检      ue_read 探活；工具注册不到 = 传输/协议问题（mcp.json type 用 http 非 sse）
② 查现状        objed_open_asset(name,type) ←单独一次调用（延迟一帧生效）
                pskill_set_target_skill(name) ←单独一次调用
                → pskill_get_states / get_skill_config / get_sequence_info
③ 字段真值复核   ue_read task_detail 查询 / pskill_get_task_properties —— 不照知识文档直接写值
④ PRV           ue_plan_submit{plan:YAML} → plan_id（TTL 900s）→ ue_py{file, plan_id}
⑤ 分批写入       每批 ≤ 1 个状态；复杂属性走 call_toolset
⑥ 回读验证       pskill_get_sequence_info → 比对 Track/Section 数量与预期（唯一判据）
⑦ 保存          objed_save_asset(资产名, editor_type) ← 资产名，不是路径
⑧ PIE 验证      未经 PIE 的行为一律标「待验证」
```

### 0.1 API 姿势实测

| 坑 | 正确姿势 |
|----|---------|
| 结构化查询 | `ue_read` **省略 `queries`**，只传 `query_type`（如 `UGCAskQPersistSkillDocQuery`）+ `query_mode`（如 `task_detail`）+ 业务参数（如 `class_name`）；带 `queries` 会按前缀解析报 `Unknown query prefix` |
| API 分类名 | `ue_read queries=["py:guide persist_skill"]`——84 个 `pskill_*` 方法都在 `persist_skill` 分类下（`py:guide skill` 查不到） |
| 打开延迟 | `objed_open_asset` 延迟一帧生效，与后续写操作拆成两次 ue_py 调用 |
| 保存 | `objed_save_asset('资产名', 'Skill')`——传资产名不传路径 |
| 轨道双索引 | `pskill_add_task_track` 返回**全局** index；`pskill_add_task_section(state, 轨道序号, cls)` 用**状态内任务轨道序号** |
| 删除顺序 | `pskill_remove_task_section/track` 一律**从后往前**（索引漂移） |
| 无幂等 | 每次 add 前先 `pskill_get_sequence_info` 查现状；失败重跑前也要回读 |
| 解析 | `json.loads(s, strict=False)`（返回含控制字符）；调用 timeout ≥ 300s；批量按状态分批 |

### 0.2 PRV plan 最小骨架

```yaml
intent: <一句话意图>
asset_path: /<Project>/Asset/Blueprint/Prefabs/Skills/<资产名>
mutations:
  - <变更描述>
apis_to_call:
  - pskill_add_task_track
  - pskill_add_task_section
```

### 0.3 模板空壳警示：「选取技能模板」≠ 成品

- 实测结构：**3 个状态 + 2 个占位 Tag Task**（Indicate/CastSkill 各挂一条 `PESkillTask_DynamicStateChange`），`anim_track_count = 0`——**业务 Task 一个都没有**
- CDO 默认值也是坑：`consume_time = OnActivate`（取消会扣 CD）、`cd.type = none`（CD 未生效）——须自行配置为 Finish / Timer
- 业务 Task、取消逻辑（ShowCancelBtn + ConsumeTime=Finish + 超时兜底 Transition）、CD 全部自行配置（见 §3.3 取消逻辑）

### 0.4 引擎真值速查

**Task 类**：SelectTransform（选点：自有字段仅 SelectMode+MaxDistance）/ LaunchProjectile / ShowCancelBtn / SpawnParticle / PlaySound / CameraShake / PlaySharingAnim / DynamicStateChange（模板占位）/ Lua·CustomLuaTask / Camera / ScreenParticle / ProjectileModifier

**物编（editor_type=Skill）**：

| asset_type | 路径 | 模板数 |
|---|---|---|
| 技能 | `/Asset/Blueprint/Prefabs/Skills` | 124 |
| 抛体 | `/Asset/Blueprint/Prefabs/Projectiles` | 42 |
| Buff | — | 26 |
| 区域 | — | 16 |

已确认模板：技能→「选取技能模板」（分类 主动技能.模板）；抛体→「导弹」（爆炸+范围伤害+眩晕+震屏）、「RPG子弹抛体」、「燃烧瓶抛体」、「手雷抛体」。`objed_create_asset` 的 asset_name 必须英文、字母开头；批量 ≤ 3。

近义参考技能：「精确制导」（选点→召唤导弹）、「集束炸弹」（选区域）、「跃击」「如来神掌」（选点砸地）——编排选型时可在 orchestration-patterns 之外参照。

---

## 1. 主动技能 API 全集

| 类别 | API | 说明 |
|------|-----|------|
| Target | `pskill_set_target_skill(name)` | 锁定当前操作的技能资产 |
| Target | `pskill_clear_target_skill()` | 解除锁定 |
| Target | `pskill_open_skill_asset(path[,b_set_target])` | 同步打开+锁定技能（推荐） |
| Scaffold | `pskill_scaffold_state(state_name)` | 快速搭建空 State |
| Scaffold | `pskill_scaffold_select_point_skill(name)` | 一键搭建选点型技能骨架 |
| Scaffold | `pskill_scaffold_buff_skill(name)` | 一键搭建 Buff 型技能骨架 |
| State | `pskill_add_state(name)` | 新增 State |
| State | `pskill_delete_state(name)` | 删除 State |
| State | `pskill_rename_state(old, new)` | 重命名 State |
| State | `pskill_set_entry_state(name)` | 设为入口 State |
| State | `pskill_set_state_property(state, prop, val)` | 设 State 属性 |
| State | `pskill_set_state_properties(state, play_rate, loop_count)` | 批量设 State 属性 |
| Transition | `pskill_add_transition(from, to)` | 添加跳转 |
| Transition | `pskill_delete_transition(uid)` | 删除跳转 |
| Transition | `pskill_update_transition(uid, props)` | 更新跳转属性 |
| Transition | `pskill_set_transition_condition(uid, cond)` | 设跳转条件 |
| Transition | `pskill_add_transition_event(uid, event_cls)` | 添加跳转事件 |
| Sequence | `pskill_create_sequence(state)` | 为 State 创建 Sequence |
| Sequence | `pskill_get_sequence_info(state)` | 查询 Sequence（字段用 `tracks`） |
| Track | `pskill_add_task_track(state)` | 添加 Task 轨道 → 返回 track_index |
| Track | `pskill_remove_task_track(state, track_idx)` | 移除轨道 |
| Track | `pskill_add_anim_track(state, type)` | 添加动画轨道；type='Animation'(TPP)/'NewFPPAnimation'(FPP)/'Anim3DTransform'，每类型每State一条 → 返回 track_index |
| Anim | `pskill_add_anim_section(state, ti, anim_path[, start, end])` | 动画轨道添加动画段；end 省略自动按动画资产时长 |
| Anim | `pskill_get_anim_tracks(state)` | 查询动画轨道 |
| Section | `pskill_add_task_section(state, track, cls, start, end)` | 添加 Section → 返回 section_index |
| Section | `pskill_remove_task_section(state, track, sec)` | 移除 Section |
| Section | `pskill_set_section_range(state, track, sec, start, end)` | 调整时间范围 |
| Task Prop | `pskill_get_task(state, track, sec)` | 获取 Task UObject（可直接赋属性） |
| Task Prop | `pskill_set_task_property(task, path, val)` | 按路径设值（封装类型 fallback） |
| Task Prop | `pskill_get_task_properties(task)` | 列出 Task 所有可配属性 |
| Instanced | `pskill_new_subobject(state, track, sec, prop_path, cls)` | 创建 Instanced 子对象（如 Picker） |
| Config | `pskill_set_skill_cd(type, time, max_layer)` | 设 CD |
| Config | `pskill_set_skill_consume(attr_items, item_items)` | 设消耗 |
| Config | `pskill_set_skill_ui_info(name, detail, icon)` | 设 UI 信息（仅位置参数） |
| Config | `pskill_set_skill_tags(tags)` | 设 Tag |
| Config | `pskill_set_skill_slot(slot_tag)` | 设槽位 |
| Query | `pskill_get_current_skill_info()` | 查当前技能概要 |
| Query | `pskill_get_states()` | 列出所有 State |
| Query | `pskill_get_transitions()` | 列出所有 Transition |

---

## 2. 被动技能 API 全集

| 类别 | API | 说明 |
|------|-----|------|
| Target | `pskill_passive_set_target(name)` | 锁定当前被动技能资产 |
| Scaffold | `pskill_passive_scaffold_triggered(asset, event_cls, action_cls)` | 一键搭建触发式被动骨架 |
| Scaffold | `pskill_passive_scaffold_periodic(asset, action_cls)` | 一键搭建周期式被动骨架 |
| Event | `pskill_passive_add_event(cls)` | 添加触发事件 |
| Event | `pskill_passive_remove_event(index)` | 移除事件 |
| Event | `pskill_passive_get_event(index)` | 获取事件 UObject |
| Event | `pskill_passive_get_events()` | 列出全部事件 |
| Condition | `pskill_passive_add_condition(path, cls)` | 添加条件（path='periodic'/'event:N'） |
| Condition | `pskill_passive_get_condition(path, index)` | 获取条件 UObject |
| Action | `pskill_passive_add_action(cls)` | 添加执行动作（=Task） |
| Action | `pskill_passive_remove_action(index)` | 移除动作 |
| Action | `pskill_passive_get_action(index)` | 获取动作 UObject |
| Action | `pskill_passive_get_actions()` | 列出全部动作 |
| Query | `pskill_passive_get_info()` | 查当前被动技能结构 |
| CDO 反射 | `bp.get_property('GeneratedClass').get_cdo()` | 获取 CDO 直接赋属性 |

---

## 3. 完整示例：选点型主动技能

> ⚠️ `pskill_scaffold_select_point_skill` 只创建 Indicate/CastSkill **State 骨架**（含 Track），不自动处理：① Task 放置（SelectTransform/SelectTargets/TakeDamage 等仅提示需手动补）；② Transition 创建（仅 next_steps 提示 Normal→Indicate→CastSkill→Exit）；③ **选点取消**（Indicate→Exit 取消跳转、ShowCancelBtn 绑定、CD 退还）——均需手动实现。

### 3.1 使用 scaffold 一键搭建骨架

```
1. objed_create_asset('Skill', '技能', '选取技能模板', 'SK_XXX')
2. pskill_open_skill_asset(path) — 同步直开+锁定
3. pskill_scaffold_select_point_skill('SK_XXX', 2.0, 5.0) — 自动创建 Indicate(2s) + CastSkill(5s)
```

### 3.2 手动补全 Task + Transition

```
4. Indicate State 补 Task: SelectTransform(SelectMode 点选 + MaxDistance，字段以 task_detail 复核为准) + SpawnParticle + Camera + ShowCancelBtn + Anim
5. CastSkill State 补 Task: SpawnParticle(爆发) + SelectTargets(Sphere) + TakeDamage(0.5s~) + AddBuff(0.5s~) + Anim
6. 补 Transition: Normal→Indicate, Indicate→CastSkill, CastSkill→SkillExit
```

### 3.2.1 动画轨道（Anim Track）

```python
ati = json.loads(ue.pskill_add_anim_track('CastSkill', 'Animation'))['track_index']
ue.pskill_add_anim_section('CastSkill', ati, '/Game/.../AS_Attack_01', 0.0, 2.0)
```

- 类型：`'Animation'`(TPP) / `'NewFPPAnimation'`(FPP) / `'Anim3DTransform'`，每类型每 State 一条
- end 省略 → 自动按动画资产时长
- 回读：`pskill_get_sequence_info(state)` 的 `anim_tracks` 字段

### 3.3 取消逻辑（scaffold 不处理）

**首选：编排层原生方案，不写 Lua、不加 Transition**

```
7. Indicate State 挂 PESkillTask_ShowCancelBtn
 → 其 CancelAction=Deactivate（引擎默认）由 Task 主动 Deactivate 技能
8. CDO 设 ConsumeTime = E_PESKILL_ConsumeTime_Finish(1)
 → 只有技能完整结束才扣 CD/充能，取消与超时都不扣
9. 超时兜底 Transition: Indicate → Exit, on='SequenceEnd', priority=1
```

> ⚠️ **不要加 `on='Cancel'` 的 Transition**：引擎 30 个事件类中无 `Cancel`，
> `pskill_add_transition_event` 会报 `Event class not found`（实测）。
> 取消**不经过状态转移**。
>
> ⚠️ 枚举名是 `E_PESKILL_ConsumeTime_Finish`，**不存在 `_OnEnd`**。

**备选：独立 Cancel State**（需要收招动画时）

```
Select → Cancel on='Skill' （Cancel 是 State 名，不是事件名）
Cancel → Exit on='SequenceEnd'
```
（取消逻辑结构参照官方 Bomber 选点技能样本。）

**仅在 CD 已被误扣时**才需 Lua 补救（`OnDeActivateSkill_BP` 判断 Reason → `ChargeCDTime`）；
正确配 `ConsumeTime` 的情况下不需要 `RefreshCD()`。

### 3.4 最终收尾

```
10. Config: pskill_set_skill_cd + pskill_set_skill_ui_info + pskill_set_skill_tags
11. bp_asset.save_package()
```

---

## 4. 完整示例：触发式被动技能

```
1. objed_create_asset('Skill', '技能', '空技能模板', 'PS_XXX')
2. pskill_passive_set_target('PS_XXX')
3. CDO 反射: PassiveSkillType=0 / MergeType=1 / MaxActivationCount=-1
 （统一走 ObjectToolset SetProperties，见 §8；pskill_passive_* 原生 API 走 C++ Toolset 管道不受影响）
4. pskill_passive_scaffold_triggered(asset, 'PESkillEvent_VictimDamage', 'PESkillTask_XXX')
5. 配置 Event: TargetCamp=1（走 ObjectToolset 或 pskill_set_task_property）
6. 配置 Condition（可选）: pskill_passive_add_condition('event:0', 'PESkillCondition_AttrPercentComparer')
7. 配置 Action: TargetType=0 + BuffClass/伤害值等（BuffClass 传「.资产名_C」字符串，见 §6）
8. pskill_set_skill_cd('timer', 5.0, 1) — 必须设 CD 防连续触发
9. bp.save_package()
```

---

## 5. PESkillTask_Lua 绑定流程

```python
import unreal_engine as ue; import json
from toolset_proxy import ToolsetProxy

t_lua = json.loads(ue.pskill_add_task_track('Cast'))['track_index']
sec_lua = json.loads(ue.pskill_add_task_section('Cast', t_lua, 'PESkillTask_Lua', 0.0, 1.0))
lua_task = ue.pskill_get_task('Cast', t_lua, sec_lua['section_index'])
ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')

# ✅ 嵌套 struct（FBindFunctionSelector）+ 标量一次原子写（顶层 key 必须是属性名，不支持点路径）
ts.SetProperties(InstancePath=lua_task.get_path_name(), ValuesJson=json.dumps({
 'ActivateFunction': {'FunctionName': 'OnActivate'},
 'DeactivateFunction': {'FunctionName': 'OnDeactivate'},
 'TriggerFunction': {'FunctionName': 'OnTrigger'},
 'Interval': 0.05, # >0 周期触发; <0 只首尾各一次
}))
# ❌ 旧（被拦，链式直写）: lua_task.ActivateFunction.FunctionName = 'OnActivate'

# 回读验证（SetProperties 返回属性名列表 ≠ 写入成功）
print(ts.GetProperties(InstancePath=lua_task.get_path_name(),
 PropertyNames='ActivateFunction,DeactivateFunction,TriggerFunction,Interval'))
# ⚠️ 字段名以 ue_read queries=["schema:<Class>?level=full"] 为准
```

---

## 6. 封装类型赋值规则

| 类型 | ❌ 错误 | ✅ 正确 |
|------|---------|---------|
| `FGameMagnitudeWrapper` | `task.DamageValue = 100` | `pskill_set_task_property(task, 'DamageValueWrapper.Value', 100)`（PythonExt 原生 API，走 C++ Toolset 管道，不受守卫影响） |
| `FFloatGetter` / `FIntGetter` | `task.Radius = 500` | `pskill_set_task_property(task, 'Radius.Value', 500)` |
| `FBindFunctionSelector` | `task.ActivateFunction = 'Func'` | Toolset 嵌套 JSON：`SetProperties(..., '{"ActivateFunction": {"FunctionName": "Func"}}')`（⛔ 链式直写 `task.ActivateFunction.FunctionName = 'Func'` 在 Strict 下被拦） |
| `Instanced Picker*` | `task.Picker = 'ClassName'` | `pskill_new_subobject(state, track, sec, 'Picker', 'PESkillTargetPicker_Sphere')`（原生 API；或 Toolset `{"Picker": {"InstancedClass": "/Script/Module.ClassName", "InstancedValues": {...}}}` 内联创建） |

---

## 7. 编辑器配置型结构体

| 结构体 | 所在组件 | 设置示例 |
|--------|---------|---------|
| `FMagicFieldConfig` | TASK_SPAWN_MAGIC_FIELD | `pskill_set_task_property(task, 'MagicFieldConfig.Radius', 500)` |
| `FPEBuffAddConfig` | TASK_ADD_BUFF | Toolset 嵌套 JSON：`SetProperties(InstancePath=action.get_path_name(), ValuesJson='{"AddBuffInfo": {"BuffClass": "/<Project>/.../BF_X.BF_X_C"}}')`（⛔ 不再 `action.AddBuffInfo.BuffClass = cls`——Strict 下被拦） |
| `FPESkillLaunchParams` | TASK_LAUNCH_PROJECTILE | `pskill_set_task_property(task, 'LaunchParams.Speed.Value', 2000)` |
| `FPESkillAttributeItem` | TASK_MODIFY_ATTRIBUTE | `pskill_set_task_property(task, 'AttrItems[0].ModifierValueWrapper.Value', 50)` |
| `FPESkillCDWapper` | 技能 Config | `pskill_set_skill_cd(type, time, max_layer)` |
| `FPESkillUIInfo` | 技能 Config | `pskill_set_skill_ui_info(name, detail, icon_path)` |

---

## 8. CDO 反射操作模式

```python
import json
from toolset_proxy import ToolsetProxy

bp = ue.load_object(ue.find_class('Blueprint'), path)
cdo = bp.GeneratedClass.get_cdo() # 等价旧写法 bp.get_property('GeneratedClass').get_cdo()
cdo.modify()
ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')

# ✅ 标量也统一走 Toolset（守卫放行标量直赋，但统一风格 + 享校验/原子提交/失败明细）
ts.SetProperties(InstancePath=cdo.get_path_name(), ValuesJson=json.dumps({
 'PassiveSkillType': 0,
 'MergeType': 1,
 'MaxActivationCount': -1,
}))
# ❌ 旧（守卫放行标量但已统一弃用）: cdo.PassiveSkillType = 0; cdo.MergeType = 1; cdo.MaxActivationCount = -1

# 对象引用 / 数组 / 非内置 Struct / Instanced 子对象：同样走 ObjectToolset（见 §8.1）
bp.save_package()
# 回读验证（SetProperties 返回属性名列表 ≠ 写入成功）
print(ts.GetProperties(InstancePath=cdo.get_path_name(),
 PropertyNames='PassiveSkillType,MergeType,MaxActivationCount'))
```

## 8.1 复杂属性写入（ObjectToolset 优先）

> 对象引用（UObject*/UClass*/SoftObjectPtr）、TArray、Set、Map、非内置 Struct、Instanced 子对象的
> `setattr` 直赋会被 MCP PropertyGuard（Strict 档）拦截。统一走 `ObjectToolset.SetProperties`。

```python
import json
from toolset_proxy import ToolsetProxy # ⭐ 首选：本构建实测可 import
ts = ToolsetProxy('UGCAskQ.UGCObjectToolset') # 全名优先，裸名 'ObjectToolset' 兜底

def toolset_set(obj, values_dict):
 """统一写入通道：失败 fail-loud，warnings 显式处理。"""
 res = ts.SetProperties(InstancePath=obj.get_path_name(),
 ValuesJson=json.dumps(values_dict, ensure_ascii=False))
 if isinstance(res, dict):
 if res.get('success') is False:
 raise RuntimeError('SetProperties 失败: %s' % res.get('error'))
 for w in (res.get('warnings') or []):
 print('[ToolsetWarning]', w)
 else:
 print('[ToolsetResult] %r' % (res,)) # 非 dict 回执：打印核对，不做解构假设
 return res

# 回退通道（旧构建 `from toolset_proxy import ToolsetProxy` 报 ModuleNotFoundError 时）：
# call_toolset(toolset="UGCAskQ.UGCObjectToolset", tool="SetProperties", params='{...}')
# —— params 必须是 JSON 字符串（两层都是字符串）
# 历史写法（已弃用）：UGCAskQToolsetBridge.CallToolsetFunction("UGCAskQ.UGCObjectToolset.SetProperties", ...)
```

| 场景 | 写法 |
|------|------|
| 对象引用（HardTemplate/Sound/BuffIcon） | 直接字符串 `"/Game/.../P_X.P_X"`——⚠️ FSoftObjectPath（BuffIcon 等）**只认直接字符串**，`{"RefPath":...}` 会静默置空 |
| 类引用（BuffClass/SkillClass） | 直接字符串 `"/<项目>/.../BF_X.BF_X_C"` 或 `"/Script/类名"` |
| Instanced 子对象（Picker/Effect） | `{"InstancedClass": "/Script/.../类名", 属性平铺}` 内联创建——⛔ 禁用 `ue.new_object`+RefPath 挂数组（保存后重载变 None） |
| TArray（含清空） | 全量替换 `{"Arr": [1,2,3]}` / `{"Arr": []}` |
| FTransform | `{"location":{"x","y","z"},"rotation":{"pitch","yaw","roll"},"scale":{"x","y","z"}}`（**非** `Translation/Rotation{W,X,Y,Z}/Scale3D`） |
| GameplayTag 容器 | 字符串数组 `["PawnState.Debuff.Burn"]`（Tag 须已注册） |

> `pskill_set_task_property` / `pskill_new_subobject` 等 PythonExt 原生 API 走 C++ 内部 Toolset 管道，
> **不受影响**，继续用。仅「直接 `setattr` 复杂属性」需改走 Toolset。

---

## 9. 技能编辑器踩坑

| 坑 | 严重性 | 正确做法 |
|----|--------|---------|
| `objed_open_asset` + `time.sleep` 阻塞 | 高 | 用 `pskill_open_skill_asset(path)` 同步直开 |
| `pskill_get_sequence_info` 字段名 | 高 | 用 `seq_info['tracks']` 不是 `task_tracks` |
| FreshSkillData 后 Transition UID 变化 | 高 | 每次 set 后重新查 UID |
| SelectTransform 字段 | 中 | 自有字段仅 `SelectMode` + `MaxDistance`；`Interval` 在该 Task 上不存在——字段以 task_detail 查询复核 |
| CampFilter 位掩码 | 高 | `CampFilter` 是 **bitmask**，`2`=中立而非敌对；配错会导致圈选漏掉敌人（ActorCount=0），TakeDamage 无目标不造成伤害。**敌对场景直接用 `6`**（bit[1]+bit[2]）。详见 `picker-catalog.md` 速查表 |
| 被动技能不设 CD | 高 | Triggered 类必须 `pskill_set_skill_cd` |
| `pskill_set_skill_ui_info` 无 kwargs | 中 | 仅位置参数 |

### 9.1 CampFilter vs FILTER_CAMP 配置示例

```python
# --- 方式一：CampFilter bitmask（推荐简单场景） ---
task = ue.pskill_get_task(state, track, sec)
pskill_set_task_property(task, 'CampFilter', 6) # 中立+敌对，不是 2！

# --- 方式二：FILTER_CAMP 枚举（需组合多 Filter 时） ---
filter_obj = ue.pskill_new_subobject(
 state, track, sec_index, 'ExtraFilters', 'PESkillFilter_Camp'
)
# ✅ 子对象属性同样走 ObjectToolset（枚举传 int）
ts.SetProperties(InstancePath=filter_obj.get_path_name(),
 ValuesJson=json.dumps({'FilterCamp': 2})) # ECampRelation.Enemy = 2
# ❌ 旧（守卫放行枚举标量但已统一弃用）: filter_obj.FilterCamp = ue.ECampRelation.Enemy
```
