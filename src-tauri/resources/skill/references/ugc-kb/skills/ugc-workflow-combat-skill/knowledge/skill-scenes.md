# 技能场景专题（合并自：被动ECA / 技能输入 / 位移技能 / 预测技能 / Task生命周期 / 机制维度自查表）
---
# 被动技能 ECA 框架（PESkillPassiveSkill）

> 挂人物身上持续自行生效、无需主动操作的效果（RogueLike 增益道具/装备词缀 combo）。

---

## ECA 模式

| 概念 | 含义 | 说明 |
|------|------|------|
| **Event** | "发生了什么" | 武器命中、受到伤害等业务时机 |
| **Condition** | "是否能发生" | 事件触发时的条件判断 |
| **Action** | "发生后做什么" | 与主动技能 Task 统一 |

结构：`PESkillPassiveSkill` = 事件条件容器（监听事件组+激活条件组）+ 状态条件容器（监听状态组+激活条件组）+ 行为容器（执行行为组）+ 被动类型。

## 两种被动类型（ESkillEventPassiveType）

| 类型 | 枚举值 | 语义 |
|------|--------|------|
| **触发式 Triggered** | 0 | 事件决定触发——事件触发后 Action **一次性执行** |
| **状态式 Periodic** | 1 | 条件确定的状态决定——条件 True 时 Action **激活**，False 时禁用（Tick 每帧评估 `EvaluateSkillActivation`，受 CVar `UGCEnablePassiveSkill` 开关控制） |

## 初始化流程（区分端）

```
技能应用角色 → OnApply → HasAuthority?
├─ 否/客户端 → InitializeTask（只初始化任务）
└─ 是/服务端 → 等待技能启用 → OnEnableSkillInternal → InitializeTask
 → InitializeSkillEvent（初始化条件容器）→ 进入监控
```

> 客户端只初始化 Task；事件监听/条件评估在服务端——被动逻辑写服务端侧。

## 与主动技能的关系

- 行为组的 Action 与主动技能 Task **统一**（同一套 PESkillTask 族）
- 被动技能通过 `InitialPEClasses` 挂载（无需 Slot）；编辑器 `editor_type='Skill'` / `asset_type='被动技能'`（`pskill` API 通用，目标设为被动技能资产即可）

## 避坑

| ❌ | ✅ |
|----|----|
| 触发式被动配成持续光环效果 | 持续效果用状态式 Periodic（条件 True 激活/False 禁用） |
| 在客户端写被动逻辑 | 监听/条件评估在服务端 |
| 被动技能配 Slot | 仅主动技能需要 Slot |

---
# 技能组件配置与输入映射（PersistClientStateComponent）

> 技能组件 `PersistClientStateComponent`（继承 PersistBaseComponent）挂角色/怪物 Pawn 蓝图，承载技能/Buff 管理、释放、状态互斥——角色能放技能的核心组件。
> ⭐ 写入形态规范单源：ugc-basic-editor-ops/knowledge/property-write-toolset.md（ObjectToolset 优先，含标量）。

---

## 组件四大配置项

| 配置项 | 属性名 | 类型 | 说明 |
|--------|--------|------|------|
| 默认初始化技能列表 | `InitialPEClasses` | TArray\<FInitialPersistEffect\> | 角色初始拥有的技能/Buff（主动/被动/Buff 均可） |
| 状态互斥预设 DA 表 | `TagRelationshipMappingAsset` | UDynamicStateTagRelationshipMapping* | 见 mechanisms/pawn-state.md |
| 状态互斥覆盖规则 | `TagRelationshipOverride` | TArray\<FDynamicStateTagRelationship\> | 组件级覆盖 |
| 技能输入映射表 | `InputActionSkillSlotPairs` | TArray\<FInputActionSkillSlotPair\> | InputAction → SkillSlot |

> ⚠️ 该组件是 **CDO 内联子对象**：修改后直接 `save_package()`，**不要 compile_blueprint**。
> ⚠️ 原生组件不在 `get_blueprint_all_components` 里——用 `cdo.get_components()` 按类名过滤获取。

## 输入映射（FInputActionSkillSlotPair）

输入流程：手机屏幕 UI / PC 键盘 → **InputAction**（GameplayTag）→ 技能组件按映射找 **SkillSlot**（GameplayTag）→ 触发槽位上的技能。

| 字段 | 类型 | 说明 |
|------|------|------|
| `InputAction` | FGameplayTag（Categories="Input"） | 触发输入 |
| `InputCancel` | 同上 | 取消输入（蓄力类） |
| `InputDirectionX/Y` | 同上 | 方向输入（摇杆类技能选点） |
| `SkillSlot` | FGameplayTag（Categories="Skill"） | 目标槽位 |

```python
import json
from toolset_proxy import ToolsetProxy
ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')

# ✅ 首选：Toolset 全量替换（TArray 全量语义：读旧 + 拼新 + 整体写回，原子提交）
def as_json(pair):
 """读旧元素 → 剥成纯 Python/JSON 数据（FGameplayTag 只取 TagName）。"""
 return {'InputAction': {'TagName': str(pair.InputAction.TagName)},
 'SkillSlot': {'TagName': str(pair.SkillSlot.TagName)},
 'InputCancel': {'TagName': str(pair.InputCancel.TagName)},
 'InputDirectionX': {'TagName': str(pair.InputDirectionX.TagName)},
 'InputDirectionY': {'TagName': str(pair.InputDirectionY.TagName)}}

cur = [as_json(e) for e in persist_comp.InputActionSkillSlotPairs] # 读旧
cur.append({'InputAction': {'TagName': 'Input.Attack.Light'}, # 拼新
 'SkillSlot': {'TagName': 'Skill.Slot.Slot1'}})
ts.SetProperties(InstancePath=persist_comp.get_path_name(),
 ValuesJson=json.dumps({'InputActionSkillSlotPairs': cur}))
persist_comp.save_package() # 组件在 CDO → 存蓝图包
# 回读验证（SetProperties 返回属性名列表 ≠ 写入成功）
print(ts.GetProperties(InstancePath=persist_comp.get_path_name(),
 PropertyNames='InputActionSkillSlotPairs'))

# ❌ 旧（被拦；TArray 快照 append 不写回还是静默 no-op）:
# persist_comp.InputActionSkillSlotPairs = list(...) + [make_pair(...)]
# ⛔ 例外（保留直写，仅作低层备用）：需要"独立 struct 值"构造时（无宿主路径，ObjectToolset 无法寻址）——
# pair = ue.UScriptStruct(ue.find_struct('InputActionSkillSlotPair'))
# tag = ue.UScriptStruct(ue.find_struct('GameplayTag')); tag.TagName = 'Input.Attack.Light'
# pair.InputAction = tag
# ⚠️ FGameplayTag 的 JSON 形态（是否只认 TagName）与字段名以
# ue_read queries=["schema:<Class>?level=full"] 为准
```

技能侧配套：技能蓝图的 `PESkillSlot`（FGameplayTag，Replicated+RepNotify）必须等于映射里的 SkillSlot。

## 预设 UI Slot Tag 速查

| Slot Tag | 说明 |
|----------|------|
| `UI.UISlot.MainUISlot_Skill.Slot0/1/2` | 技能栏槽位 0/1/2 |
| `UI.UISlot.MainUISlot.Replace.AttackR / AttackL / AttackBoth` | 替换右/左/双向攻击按钮 |
| `UI.UISlot.MainUISlot.Replace.Aim / Reload / Jump / Prone / Crouch` | 替换瞄准/换弹/跳跃/趴下/下蹲按钮 |

> ⚠️ `Replace.*` 系列会**替换原有战斗主 UI 按钮**——确认玩法不再需要该按钮原功能再用。
> 自定义技能 UI：基于 UI 编辑器"技能按钮模板"（`objed_query_templates('UI','元件','技能按钮')`）创建，父类 `PESkillWidget`，技能蓝图的 UIInfo 配置指向。

## InitialPEClasses（初始技能列表）

每条 `FInitialPersistEffect`：`PEClass`（技能/Buff UClass）+ `InitialSlot`（FGameplayTag，**仅主动技能有意义**；不配则用技能蓝图自身 PESkillSlot；被动/Buff 无需 Slot）。

```python
import json
from toolset_proxy import ToolsetProxy
ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')

# ✅ 首选：Toolset 全量替换（TArray<Struct> 全量语义：读旧 + 拼新 + 整体写回）
# ⭐ 悬空特例经验保留：既有条目也必须**逐条读值**（不能只 append 空壳），否则旧元素丢字段
cur = [{'PEClass': str(e.PEClass.get_path_name()), # UClass → 生成类路径字符串
 'InitialSlot': {'TagName': str(e.InitialSlot.TagName)}}
 for e in persist_comp.InitialPEClasses] # 读旧（剥成纯 Python 数据）
cur.append({'PEClass': str(skill_cls.get_path_name()),
 'InitialSlot': {'TagName': 'Skill.Slot.Slot1'}}) # 拼新（被动/Buff 无需 Slot）
ts.SetProperties(InstancePath=persist_comp.get_path_name(),
 ValuesJson=json.dumps({'InitialPEClasses': cur}))
persist_comp.save_package()
# 回读验证（save 前 setattr/getattr 会撒谎；SetProperties 返回属性名列表 ≠ 写入成功）
print(ts.GetProperties(InstancePath=persist_comp.get_path_name(), PropertyNames='InitialPEClasses'))
cdo2 = ue.load_object(Blueprint, bp.get_path_name()).GeneratedClass.get_cdo()

# ❌ 旧（被拦）: persist_comp.InitialPEClasses = [make_item(c, s) for c, s in old_data] + [...]
# ⛔ 例外（保留直写，仅作低层备用）：独立 struct 值构造——
# tag = ue.UScriptStruct(ue.find_struct('GameplayTag')); tag.TagName = slot_name
# it = ue.UScriptStruct(ue.find_struct('InitialPersistEffect')); it.PEClass = cls; it.InitialSlot = tag
# ⚠️ UClass 的 get_path_name() 形态（是否含 _C）与 JSON 期望形态以
# ue_read queries=["schema:<Class>?level=full"] + 回读为准
```

## 避坑

| ❌ | ✅ |
|----|----|
| 改组件后 compile_blueprint | CDO 内联子对象只 `save_package()` |
| `get_blueprint_all_components` 找技能组件 | 原生组件用 `cdo.get_components()` + 类名过滤 |
| TArray<Struct> 保留旧元素直接 append 赋回 | Toolset **全量替换**：逐条读旧 + 拼新 + 整体写回（⛔ append 不写回 = 静默 no-op） |
| 被动/Buff 配 InitialSlot | 仅主动技能需要 Slot |
| 映射的 SkillSlot 与技能 PESkillSlot 不一致 | 两者必须相等（Tag 精确匹配） |

---
---
source_type: methodology
module: ugc-gameplay/combat-skill
title: 变身技能组合范式（变身 + 移动模式替换 + 蓄力，鲨鱼妹蒸馏）
meta:
 source_repo: 内部技能知识库（内容已内置于本包 skills/）
 source_path: SharkSister/s__155230_a7b3c9_overview.md
 generated_at: evidence_mode: local-readonly-mainline + ugc-preset-buff
---

# 变身技能组合范式（combat-skill 域）

> "英雄变身"类玩法的**端到端组合**：能量驱动 → 变身状态机（带过渡期）→ 变身期移动模式替换 → 退出还原。
> 形态切换（换模型/预设）→ `mechanisms/character-appearance.md`；Buff 期变身（`PEBuff_Transform` 26 属性）→ `mechanisms/buff.md` 特化模板；本篇讲三者的**编排组合**。

## 组合骨架（主干鲨鱼妹蒸馏，`SharkSister overview §1.3/§7.1`）

```
能量层：能量 Tick 恢复 + OnRep 同步（→ mechanisms/attribute.md / Rep 三件套）
 │ 达到阈值
 ▼
变身层：变身状态机 Enter(0.28s 过渡) ─▶ Shark 形态 ─▶ Exit(0.95s 还原)
 │ （过渡期：无敌 + 不可操作）
 ▼
移动层：Enter 时替换移动模式（切 CustomMovement 走路/贴墙 WalkOnWall）
 │
蓄力层：蓄力跳——按"能量持有比例"算 JumpVelocity（能量越多跳越远）
 │ Exit
 ▼
还原层：移动模式 Pop 还原 + 移动参数复位 + 形态还原
```

## UGC 落地映射

| 环节 | UGC 能力 |
|---|---|
| 变身形态 | 角色预设切换（`mechanisms/character-appearance.md` Mount/Unmount 优先级栈）**或** `PEBuff_Transform`（Buff 载体：`ApplySkills` 变身技能组 / `TransformSkeletalMesh+Scale` / `EnterTransformTime/LeaveTransformTime` 过渡期无敌不可操作——过渡期语义引擎已带） |
| 移动模式替换 | GMP `CustomMovement.StartMovement` 消息启动自定义移动（蹦床范式，→ `mechanisms/movement.md` 自定义移动模式节）；退出时 Pop/重置重力（蹦床样例：到最高点重置重力 + CustomMovement） |
| 蓄力 | `InputBuffer` / 长按条件（`EPESkillInputStateType.LongPress`，→ enum-truth §8）；释放时按蓄力比例算速度 → `AddImpulse`/`SetVelocity`（→ `mechanisms/movement.md`） |
| 能量 | `Energy/EnergyCurrent` 属性（`mechanisms/attribute.md`；UGCPawnAttrSystem.SetEnergy 废弃旧路勿用）+ Tick 恢复（Buff Tick 或 Lua Timer） |
| 退出还原 | 变身 Exit 钩子统一做：移动模式还原 + 参数复位（**还原逻辑与变形逻辑必须成对**，防残留） |

## 铁律

1. **过渡期语义优先用引擎自带**（`PEBuff_Transform` 的 Enter/LeaveTransformTime = 无敌 + 不可操作），不要手搓免伤 + 禁输入两层。
2. **移动模式替换必须可退出还原**——进时 Push/Start，Exit 钩子里 Pop/重置重力（参照蹦床样例的"到最高点重置"），防"永久贴墙"残留。
3. **能量消耗比例与蓄力速度联动**（鲨鱼妹核心手感）——持有比例 → JumpVelocity 的映射写在释放时刻一次性计算，不要在蓄力过程持续改速度。
4. 变身期互斥：变身态挂 Tag（`ApplyTagGroup.ActiveTag`），变身中禁再变身（DisableTag 自身）——→ `mechanisms/pawn-state.md` 四字段。

## 关联

- `mechanisms/character-appearance.md`（形态三类型决策）、`mechanisms/buff.md`（PEBuff_Transform 全属性表）、`mechanisms/movement.md`（自定义移动模式/蓄力跳的物理承载）、`mechanisms/attribute.md`（能量层）
- 技能侧编排（蓄力轨道/InputBuffer）→ 本域 skill（enum-truth/skill-input）

## [待验证]

| 项 | 查证方式 |
|---|---|
| 贴墙（WalkOnWall 类）UGC 运行时开启姿势 | `wiki/UGC角色设置.md` + RAG 搜 Climb（gap-c13 D4） |
| PEBuff_Transform 与角色预设切换能否叠加（变身中换预设） | PIE 对照实验 |

---
# 技能主端预表现（PESkillWithPredict）

> 主端提前执行技能激活/状态跳转，减少网络延迟卡顿；DS 校验失败回滚。
> 核心模式：**主端本地先执行预表现 → 发 RPC 到 DS 校验 → 失败则回滚主端预表现**。

---

## 两个预表现场景

| 类型 | 触发接口 | 覆写入口 |
|------|---------|---------|
| 技能 Activate 预表现 | `ActivateSkillWithPredict` | `OnActivatePredict_BP` / `OnActivateFailed_BP` |
| 状态跳转预表现 | `JumpToStateWithPredict` | `[StateName]_Entry` / `[StateName]_Exit` / `OnJumpToStateFailed_BP` |

## ① Activate 预表现

成功：主端 `CanActivate` 通过 → **预扣 CD** + 执行 `OnActivatePredict_BP`（表现）+ RPC 到 DS → DS `ActivateSkillInternal`。
失败：DS `CanActivate` 失败或超时 → RPC 回滚 → 主端执行 `OnActivateFailed_BP`（还原 CD 表现/停特效）。

```lua
function MySkill:OnActivatePredict_BP()
 -- 立即播放动画/特效（预表现）
end
function MySkill:OnActivateFailed_BP()
 -- 停动画/移特效/还原 CD 表现
end
```

## ② 状态跳转预表现

成功：主端 `JumpToStateWithPredict`（无跳转条件检查）→ 直接执行 `[PreState]_Exit` + `[CurState]_Entry` + 播 Sequence + RPC（PredictID++ 随行）→ DS 校验 PredictID 后同样跳转。
失败：DS 侧 PredictID 不匹配（主端预测期间 DS 做了别的跳转）或超时 → 主端执行 `[预测State]_Exit` 还原（**状态原子性保证 Exit 还原预测逻辑**）→ `OnJumpToStateFailed_BP` 补充还原。

```lua
function MySkill:CastState_Entry() -- 预表现时同样触发
end
function MySkill:CastState_Exit() -- 预表现失败还原时也触发
end
function MySkill:OnJumpToStateFailed_BP() -- Exit 之外的额外还原
end
```

## 关键规则

| 规则 | 说明 |
|------|------|
| 载体 | 只有 `PESkillWithPredict` 类技能有预表现；普通技能走 RPC 同步 |
| 预扣 CD | Activate 预表现会先扣 CD，失败由 OnActivateFailed_BP 还原表现 |
| 状态跳转无预检 | `JumpToStateWithPredict` 不做跳转条件检查（区别于普通 JumpToState） |
| Exit 的还原义务 | `_Exit` 必须能与 `_Entry` 对称清理（预表现还原靠它），额外逻辑才放 Failed 钩子 |
| PredictID | 主端每次预测自增；DS 不匹配即失败——主端预测期间 DS 的其他跳转会顶掉预测 |

## 避坑

| ❌ | ✅ |
|----|----|
| 预表现只写 Entry 不写对称 Exit | 失败回滚靠 Exit 还原，不对称 = 残留脏表现 |
| 在 OnActivateFailed_BP 里重复还原 Entry 逻辑 | Entry/Exit 对称部分自动还原，Failed 只写额外部分 |
| 普通技能调 ActivateSkillWithPredict | 先确认技能类是 PESkillWithPredict |

---
# Task 生命周期（三模式 + 缓存三回调）

> Task 生命期定义 Task 效果的影响范围——指定 Task 在特定时机执行 `Deactivate` 还原效果。

---

## 三种生命期模式

| 模式 | 枚举 | API 字符串 | 说明 |
|------|------|-----------|------|
| Task 结束时还原 | `E_PESKILL_TaskLifeMode_Default` | `'Default'` / `'Task结束时还原'` | 所属执行范围结束时执行 Deactivate（**默认**） |
| 技能结束时还原 | `E_PESKILL_TaskLifeMode_SkillDeactivated` | `'SkillDeactivated'` / `'技能结束时还原'` | 技能执行 DeactivateSkill 时才执行 Task 的 Deactivate |
| 不还原 | `E_PESKILL_TaskLifeMode_NotDeactivated` | `'NotDeactivated'` / `'不还原'` | Deactivate 永远不执行（一次性效果如伤害/治疗不允许还原） |

```python
ue.pskill_set_task_life_mode('Casting', 0, 0, 'SkillDeactivated') # 设置（支持中文名）
mode = ue.pskill_get_task_life_mode('Casting', 0, 0) # 查询
```

> ⚠️ 不同 Task 支持的生命期类型不同（如 UI 类 Task 常见约束 LifeMode=NotDeactivated，见 task-catalog 的 self_constraints 列）。

## Task 执行范围 = Section 范围

Task 在 Sequence（时间轴）中使用时，**所属 Section 的范围即 Task 的执行范围**：

```python
# start=0.0, end=1.5 → Task 执行范围 [0.0, 1.5]；end_time=-1.0 自动设为 Sequence 结尾
json.loads(ue.pskill_add_task_section('Casting', 0, 'PESkillTask_MeleeAttack', 0.0, 1.5))
ue.pskill_set_section_range('Casting', 0, 0, 0.5, 2.0) # 改范围 = 改 Task 执行范围
section = ue.pskill_get_task_section('Casting', 0, 0) # Section UObject 可反射读写
```

## ActionGroup 中 Task 的结束时机（跳转类型决定）

| 场景 | Task 结束时机 |
|------|--------------|
| 状态 → 行为（**事件型**跳转） | 执行之后**立刻结束** |
| 状态 → 行为（**条件型**跳转） | 技能 tick 中**条件不满足时**才结束 |
| 全局事件 → 行为 | 执行之后**立刻结束** |

> 生命期配置叠加其上：'Task 结束时还原'按上述时机 Deactivate；'技能结束时还原'延迟到技能结束；'不还原'永不。

## 缓存机制与临时数据三回调

技能 `OnApply` 时**遍历缓存 Sequence 上所有 Task**，运行时复用（不再新建）→ 一次技能生效期间 Task 可能**多次 Activate + 0~1 次 Deactivate**，临时数据要特别管理。

Task 基类三虚函数（自定义 C++ Task 时覆写）：

| 方法 | 调用时机 | 次数 | 用途 |
|------|---------|------|------|
| `CacheExistingState` | 首次 Activate | 一次技能激活仅 1 次 | 保存需还原的状态 |
| `RestoreState` | Deactivate | 每次 Deactivate | 还原逻辑 |
| `ResetTask` | 技能结束时 | **无论生命期配置一定执行 1 次** | 清理临时数据 |

自定义 Task 元数据：`UCLASS(meta=(FilterCategory="角色", DisplayName="自定义Task"))`，基类 `UPESkillTaskBase`，激活入口 `OnActivateInternal`。

## 动画轨道与 Section 生命期衔接（源：PESkill动画轨道 AI_Guide）

动画轨道 section 参数与 Task 生命期的联动语义：

| 参数 | 语义 |
|------|------|
| `BlendInTime` / `BlendOutTime` | 入场/出场混合时长 |
| **`BlendOut` 仅在 `RestoreState` 时执行** | Section 配 `KeepState`（停在最后一帧）时**没有** BlendOut——想有收尾混合动画必须配 RestoreState |
| `bKeepState` | Section 结束是否保持最后姿态（与上表 KeepState 语义对应） |
| 播放速率 | 已有 API 支持（pskill 系） |

## 避坑

| ❌ | ✅ |
|----|----|
| 伤害/治疗 Task 配 'SkillDeactivated' 想还原 | 一次性效果节点不允许还原，用 Default |
| 假设 Task 每次执行都新建实例 | 缓存复用——多次 Activate 间共享成员变量，注意清理 |
| 临时数据只在 Deactivate 清理 | Deactivate 可能不执行——清理逻辑放 `ResetTask`（必执行） |
| `JumpToState` 后立刻当已在目标 State | **JumpToState 已异步化**（引擎修复：Sequence 评估中调用会缓存 PendingState，Tick 结束后才真正跳转）——跳转后同帧逻辑不要假设状态已切换 |
| Task 的 Deactivate "没执行"就排查逻辑 bug | Deactivate 依赖 Section 的 Restore 机制（Section 配 `RestoreState` 才有收尾；`KeepState` = Section 结束停在最后一帧不还原）——引擎已知坑：StateBranch 类监听 Task 曾因 Restore 漏执行导致阶段重复触发 |

---

## ⭐ 选型表：哪个 Task 该用哪一档（漏配 = 静默失效）

> 引擎门控真值（`PESkillTaskBase.cpp:75-111`）：
>
> | LifeMode | `Reason==TaskEnd` | `Reason==SkillDeactivated` |
> |---|---|---|
> | `Default`(0) | **执行 Deactivate** | **执行 Deactivate** |
> | `SkillDeactivated`(1) | 跳过（保持激活） | **执行 Deactivate** |
> | `NotDeactivated`(2) | 跳过 | 跳过 |
>
> `ShouldDeactivateWhenTaskEnd()` 基类语义 = `LifeMode == Default`。

| Task 类型 | 该用 | 理由（源码） |
|---|---|---|
| `TakeDamage` / `AddBuff` / `ModifyAttribute` 等**一次性效果** | `Default` | 一次性效果不允许还原（本文件"避坑"第 1 条） |
| `SpawnParticle`（持续表现） | **`SkillDeactivated`** | `OnDeactivateInternal` 销毁 `SpawnedActors`（`PESkillTask_SpawnParticle.cpp:212-223`）。留 `Default` → 粒子被立刻销毁 |
| `PlaySound` / `UGCMobilePlaySound`（非循环） | **`SkillDeactivated`** | `OnDeactivateInternal → StopSounds()`（`PESkillTask_PlaySound.cpp:230-233`）。留 `Default` → 音效被掐断 |
| `PlaySound`（`bLoop=true` 循环音） | `Default`（或按技能窗口） | 设计语义 = "播放直到任务结束"，任务结束需停声并销毁组件 |
| `SpawnActor` / `SpawnMonster` / `SpawnMagicField` | 构造缺省已是 `NotDeactivated` | 生成物由自身生命周期管理；**不要**无理由改成别的档 |
| 状态类（`DynamicStateChange` / `SwitchPose` / 人称 / 空手） | 按"还原时机"语义选 | 见 `DataDrivenTaskWrappers.h:361-369` 的 `Validity` 语义对照 |

### ⚠️ 被动技能（ECA）专属：`ActionContainer.Deactivate()` 默认传 TaskEnd

```
UPESkillPassiveSkill::OnActivateSkillInternal (PESkillPassiveSkill.cpp:92-116)
 ├─ ActivateSkillInternal() → ActionContainer.Activate() # 触发动作用
 └─ if (非 Periodic) DeActivateSkill() # Triggered 型**立即**反激活
 └─ OnDeActivateSkillInternal (:118-124) → ActionContainer.Deactivate()
 ↑ FPESkillActionContainer::Deactivate(
 Reason = EPESkillTaskDeactivateReason::**TaskEnd**) ← 默认参数
 （PESkillContainer/PESkillActionContainer.h:28）
```

⇒ **Triggered 被动的动作窗口是瞬时的**，表现类动作留 `Default` 必然"一执行完就还原"。
⇒ 规则：**Triggered 被动里所有表现类动作必须写 `LifeMode = "SkillDeactivated"`**；
 `Periodic` 被动保持 `Default`（= 条件失效即停，是有意义的语义）。
⇒ 已机器化：
- compiler `_compile_passive` 对 Triggered 被动的表现类动作**缺省自动补** `SkillDeactivated`；
- compiler 静态检查 **P0-20**（warn）在漏配时提示；
- 落地通道已同步该语义（静态检查对 Triggered 被动表现类动作漏配 `SkillDeactivated` 会提示）。

### 写法（配置）

```lua
-- 主动技能：Section Task 属性（props）
{ class = "PESkillTask_SpawnParticle", start = 0, duration = 1.0,
 props = { SoftTemplate = ..., SpawnTarget = "E_PESKILL_SpawnTarget_Self",
 LifeMode = "SkillDeactivated" } },

-- 被动技能：Action 容器 Actions[]
{ ["$class"] = "PESkillTask_SpawnParticle", SoftTemplate = ..., 
 SpawnTarget = "E_PESKILL_SpawnTarget_Self", LifeMode = "SkillDeactivated" },
```

> 取值三档：`"Default"` / `"SkillDeactivated"` / `"NotDeactivated"`（也接受中文 DisplayName
> 与完整枚举名 `E_PESKILL_TaskLifeMode_*`）。
> ⚠️ `LifeMode` 是**结构体** `FSkillTaskLifeMode`（内含 `ModeValue` 枚举），
> 不是裸枚举字段 —— 配置时走官方 `SetLifeMode()` / `pskill_set_task_life_mode()` 通道设置，
> 不要直接 setattr（写入形态详见 `../../ugc-basic-editor-ops/knowledge/property-write-toolset.md`）。

---
# combat-skill 机制维度表（⭐ 单一来源：维度 = 机制，不是行为）

> **双消费**：① 产出配置方案前按本表自查——需求命中的机制，方案必暴露该机制
> 全部组成面；② 交付前对照本表逐项打勾，缺组成面 = 方案缺口。
> 触发键 = 官方资产实际键名（大驼峰，Buff_Burn/Frost 实证标定）。
> 增补流程：新机制/组成面 → 加行 → 全量回归。

## combat_skill
| 机制 | 组成面 | 触发键 |
|------|--------|--------|
| 施法 | 前摇 × 引导/持续 × 取消（不扣 CD）× 时长 | ApplyTime, ConsumeTime, CastingTime, with_skill_sequence, SequenceEnd, GuideTime |
| 冷却 | CD 时长 × 充能数 × CD 组 | CDTime, Cooldown, ChargeNum, SkillCharge, SkillCDGroup |
| 伤害 | 数值 × 类型 × 伤害 Wrapper（Task 承载） | DamageValueWrapper, PEK_DamageValue, BaseDamage, damage_type |
| 选点 | 形状（点/圆/扇形）× 最远距离 × 指示器 | Picker, PESkillTransformPicker, MaxDistance, TargetAreaType |
| 命中挂Buff | 命中挂载 × 效果容器 | PostBuffList, BuffEffects, ApplyBuff, HitBuff |
| 状态机/连招 | 状态流转 × 连招段 × 输入缓存 × 模板残留清理 | combo, InputBuffer, clear_transitions, keep_only |
| 被动 | ECA 触发（受击/监听武器/事件） | passive, OnHurt, ListenWeaponApply, ECAEvent |
| 位移 | 冲刺距离 × 速度 | Dash, displacement, DashSpeed |
| 表现 | 动画轨道/特效/音效/顿帧 | Anim, FX, SFX, presentation |

> ⭐ Buff 本体维度表不在本 skill 范围——本 skill 只"挂引用"（PostBuffList/AddBuff 引已有 Buff 类），不实现 Buff 本体；涉及新建/修改 Buff 本体时在方案中显式标注为前置依赖。

## 高危坑维度关联（pitfalls 实证）
| 坑 | 关联机制 | 规则 |
|----|---------|------|
| 选点技能未指定模板（SK_ArtilleryStrike 事故：配置自检全绿但按键直接施法跳过选点） | 选点 | `选取技能模板` 必显式 + 配置完成后核对全部 Transition 无残留 |
| 模板残留 Transition 劫持流程 | 状态机 | `clear_transitions`/`keep_only` 清理 + uid 按 (from,to) 重查 |
| `_picker_class` 旧写法 Picker 不被创建 | 选点 | 禁用，必须 `$class` 平铺 |
| 回血逻辑写了未在技能 Task 调用 | 伤害 | 命中后逻辑必须接进 Task，孤函数=不生效 |

