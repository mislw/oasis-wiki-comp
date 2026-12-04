# 组件组合约束规则（合并自 composition-rules 五篇：conflicts/dataflow/lifecycle/ordering/topology）
---
# 冲突组合

> 编排校验时读取。不能同时使用 / 需特殊处理的组件组合。

---

## 一、Validator 强制规则（编辑器/运行时报错）

| ID | 级别 | 规则 | 修复方式 |
|----|------|------|---------|
| VAL-R001 | Error | TASK_CONSUME 必须在所有关键效果 Task **之前**执行 | CONSUME 的 Section StartTime < 所有关键效果 Task |
| VAL-R002 | Warning | 有 CD/Cost 配置且有关键效果，但无消耗调用 | 加 TASK_CONSUME 或 Lua 调 `ConsumeCD()`/`ConsumeCost()` |
| VAL-R003 | Warning | `ConsumeCD`/`ConsumeCost` 返回值未检查 | 检查 bool 返回，false 时终止 |
| VAL-R004 | Warning | 同模块下多技能使用相同 PESkillSlot | 换 Slot 或加入白名单 `Skill.Slot.NoUI` |

**关键效果 Task 清单**（R001/R002 涉及）：
`TakeDamage` / `LaunchProjectile` / `AddBuff` / `RemoveBuff` / `ModifyAttribute` / `ModifyTemporaryAttr` / `MeleeAttack` / `SpawnActor` / `RecoverHealth` / `Pull`

---

## 二、组件互斥

| ID | 范围 | 互斥组合 | 原因 |
|----|------|---------|------|
| MUT-01 | same_state | Teleport + CurveRootMotionMove | SetActorLocation 打断 RootMotion |
| MUT-02 | same_state | Teleport + Sprint | 两种位移互相干扰，位置回弹 |
| MUT-03 | same_skill | SelectTransform + SelectDirection | Indicate State 只处理一种选取模式 |

---

## 三、角色状态互斥（Buff/技能配置时检查）

> 详细机制见公共机制知识 `mechanisms/pawn-state.md`（本 skill 未随附，自足推理）。

| ID | 检查点 | 规则 | 示例 |
|----|--------|------|------|
| STATE-01 | Buff 配置 | 控制类 Buff 必须配 BlockTags 检查免疫 | 眩晕 Buff → BlockTags 含 `State.Immunity.CCImmune` |
| STATE-02 | Buff 配置 | 互斥状态配 InterruptTags（后者胜） | 眩晕 → InterruptTags 含 `State.Movement.Sprint` |
| STATE-03 | 技能 Config | 技能 BlockedTags 阻止不应释放的场景 | 冲刺 → BlockedTags 含 `State.Action.Stunned` |
| STATE-04 | 技能 Config | 持续技能需 GrantTags 声明占用状态 | 引导技能 → GrantTags=`State.Action.Channeling` |
| STATE-05 | 同技能 | 同一技能的多个 Buff 避免 Tag 自相矛盾 | 不要同时加 Sprint Tag + Rooted Tag |

---

## AIGC 编排时的检查优先级

1. **VAL-R001**（必须）：有关键效果 → CONSUME 排最前
2. **VAL-R002**（必须）：有 CD/Cost → 必须有消耗调用
3. **STATE-01~02**（Buff 必查）：控制/状态 Buff → 配 BlockTags + InterruptTags
4. **VAL-R004**（新技能必查）：Slot 不重复
5. **MUT-01~03**（位移类必查）：同 State 不放互斥位移

---
# 数据怎么传

> 组件间通过内部变量池传递数据的规则

---

## 变量池结构

```
┌──────────────────────────────────────┐
│        技能内部变量池 (per Skill)       │
│                                      │
│  SelectTargetActors  ← 写:目标        │──→ 读:目标 的组件
│  SelectDirection     ← 写:方向        │──→ 读:方向 的组件
│  SelectTransform     ← 写:位置        │──→ 读:位置 的组件
│  ChargeValue         ← 写:数值        │──→ 读:数值 的组件(Lua)
│                                      │
└──────────────────────────────────────┘
```

## 写入→读取映射

| 变量池 | 写入组件 (tags含`写:X`) | 读取组件 (tags含`读:X`) | source |
|--------|------------------------|------------------------|--------|
| SelectTargetActors | TASK_SELECT_TARGETS, TASK_MELEE_ATTACK | TASK_TAKE_DAMAGE, TASK_ADD_BUFF, TASK_REMOVE_BUFF, TASK_ADD_IMPULSE, TASK_PULL, TASK_RECOVER_HEALTH, TASK_SHOW_TIPS, TASK_ATTACH_ACTOR | [代码] |
| SelectDirection | TASK_SELECT_DIRECTION | TASK_LAUNCH_PROJECTILE, TASK_SPRINT | [代码] |
| SelectTransform | TASK_SELECT_TRANSFORM | TASK_SPAWN_ACTOR, TASK_SPAWN_PARTICLE, TASK_SPAWN_MONSTER, TASK_SPAWN_MAGIC_FIELD, TASK_TELEPORT | [代码] |
| ChargeValue | TASK_CHARGE | (Lua 中通过 API 读取，用于动态伤害/弹速) | [代码] |

## 规则

| ID | 描述 | source |
|----|------|--------|
| `DAT-01` | 变量池在技能激活时创建，技能结束时销毁（每个技能实例独立） | [代码] |
| `DAT-02` | 写操作**覆盖**旧值，最后一次写入生效 | [代码] |
| `DAT-03` | 读操作在 Task **Activate 时刻**一次性读取（非实时响应变化） | [代码] |
| `DAT-04` | 变量池**跨 State 保持**（Indicate State 写入的 SelectTransform 在 CastSkill 中仍可读） | [验证] |
| `DAT-05` | Lua 通过 `self:GetSelectTargetActor(Type)` / `self:SetSelectTargetActor(Actors)` 读写 | [代码] |
| `DAT-06` | 被动技能的 Action **不使用变量池**，目标通过 Event 的 FActorSetter 输出传入 | [验证] |

## AI 自动推导规则

> 以下规则**不需要人维护**，AI 从标签自动推导：

```
任何 tags 含 "读:X" 的组件，
必须在同 Skill 中存在 tags 含 "写:X" 的组件已先执行（Section StartTime 更早）。

如果违反 → AI 应自动补充对应的 Select 类 Task。
```

---
# 生命周期

> Task 的 lifecycle 模式与编排行为的关系

---

## lifecycle 枚举与行为

| lifecycle | Activate | Deactivate | Trigger | 何时结束 | source |
|-----------|----------|------------|---------|---------|--------|
| `一次性` | ✅ 调一次 | ❌ 不调 | ❌ | Activate 执行完立即结束 | [代码] |
| `持续` | ✅ | ✅ State退出时 | ❌ | State 跳转时强制 Deactivate | [代码] |
| `周期` | ✅ | ✅ | ✅ 按Interval | State 跳转时强制 Deactivate | [代码] |
| `等待` | ✅ (挂起) | ❌ | ❌ | 条件满足后触发并结束 | [代码] |
| `随Section` | ✅ Section开始时 | ✅ Section结束时 | ❌ | 随 Section 时间范围自动 | [代码] |

## 规则

| ID | 描述 | source |
|----|------|--------|
| `LIFE-01` | 一次性 Task **不收到** Deactivate 回调 — Lua 中不需要写 Deactivate 清理 | [代码] |
| `LIFE-02` | 持续 Task 在 **State 跳转时强制 Deactivate** — 必须在 Deactivate 中清理资源 | [代码] |
| `LIFE-03` | 周期 Task 的 **Interval > 0** 时按间隔调 OnTrigger/TriggerFunction | [代码] |
| `LIFE-04` | PESkillTask_Lua 的 Interval 继承自 PESkillTaskPeriod，**默认 = -1**（仅首尾各调一次） | [代码] |
| `LIFE-05` | PESkillTask_Lua 的 Interval **> 0** 时进入周期模式，按间隔调 TriggerFunction(Delta) | [代码] |
| `LIFE-06` | Section 的 `[StartTime, EndTime]` 决定 Task 何时 Activate/Deactivate（随Section 模式） | [代码] |
| `LIFE-07` | **同一 Track 内不能有时间重叠的 Section**（编辑器会报错） | [代码] |

## 被动技能 ECA 生命周期

| ID | 描述 | source |
|----|------|--------|
| `PAS-01` | Event 无 Condition 时直接触发 Action | [代码] |
| `PAS-02` | 同一 ECA 链路内多 Condition 为 AND 关系；多条链路间为 OR 关系 | [代码] |
| `PAS-03` | Action = PESkillTask，可用组件清单中任意 Task 类型 | [代码] |
| `PAS-04` | 被动技能**必须配 CD** 防止高频触发（尤其 Damage/Timer 类事件） | [验证] |
| `PAS-05` | MergeType 决定同一角色的多个同类被动如何合并(0=不合并,1=合并叠加) | [代码] |
| `PAS-06` | MaxActivationCount = -1 表示无限次触发 | [代码] |
| `PAS-07` | 被动 Action **不使用变量池**，目标通过 Event 的 Setter 输出传入 | [验证] |

## Lua 钩子与 lifecycle 的关系

| Lua 函数来源 | 对应 lifecycle | 说明 |
|-------------|--------------|------|
| PESkillTask_Lua.ActivateFunction | 一次性/持续/周期 | Section 激活时调 |
| PESkillTask_Lua.DeactivateFunction | 持续/周期 | Section 结束/State跳转时调 |
| PESkillTask_Lua.TriggerFunction | 周期(Interval>0) | 按间隔调，参数 Delta |
| 技能钩子 OnActivateSkill_BP | — | 技能激活时（非 Task 级） |
| 技能钩子 OnDeActivateSkill_BP | — | 技能退出激活时 |

---
# 执行顺序

> 无法从数据流自动推导的额外时序约束

---

## 说明

大部分时序依赖已通过本文「数据流」节的 **"写:X 先于 读:X"** 规则自动表达。
本文件仅列出**无法从数据流推导**的额外执行顺序约束。

---

## 强制规则（来自 PESkillValidator 校验）

| ID | 描述 | 违反后果 | severity | source |
|----|------|----------|----------|--------|
| `ORD-V01` | **TASK_CONSUME 必须在所有关键效果 Task 之前执行** | Validator Error (R001)；消耗失败但效果已触发无法回滚 | Error | [代码] |
| `ORD-V02` | 有 CD/Cost 配置的技能**必须包含消耗逻辑**（TASK_CONSUME 或蓝图/Lua 中调 ConsumeCD/ConsumeCost） | Validator Warning (R002)；技能无限释放 | Warning | [代码] |
| `ORD-V03` | 蓝图中 ConsumeCD/ConsumeCost 返回值**必须连接 Branch 检查** | Validator Warning (R003)；消耗失败时技能继续执行 | Warning | [代码] |

### 关键效果 Task 清单（Validator 定义）

以下 Task 被 Validator 判定为"关键性效果"，必须排在消耗之后：

```
TASK_LAUNCH_PROJECTILE, TASK_ADD_BUFF, TASK_REMOVE_BUFF,
TASK_MODIFY_ATTRIBUTE, TASK_MODIFY_TEMPORARY_ATTR, TASK_MELEE_ATTACK,
TASK_SPAWN_ACTOR, TASK_RECOVER_HEALTH, TASK_PULL, TASK_TAKE_DAMAGE
```

### AIGC 编排时的具体做法

```
Section 时间线布局：
  t=0.0  ─── TASK_CONSUME ───
  t=0.0+ ─── 关键效果 Task（伤害/Buff/召唤等）───
  t=0.0  ─── 表现 Task（动画/特效/音效，可与消耗并行）───
```

---

## 通用时序规则

| ID | 描述 | 原因 | source |
|----|------|------|--------|
| `ORD-01` | `TASK_CONSUME` 的 Section StartTime 应设为 0（或最早） | 消耗失败阻止后续执行 | [代码] |
| `ORD-02` | 表现类组件（tags 含 `表现`）与逻辑类可并行，建议**同时开始** | 纯表现不影响逻辑正确性，延迟影响手感 | [经验] |
| `ORD-03` | `TASK_PLAY_SHARING_ANIM` 的 Section 应与关联逻辑 Task **时间对齐** | 动画与逻辑脱节→"动画放了但没打到人" | [经验] |
| `ORD-04` | 被动技能 ECA 中 **Event→Condition→Action 是固定顺序** | 框架硬编码 | [代码] |
| `ORD-05` | ConsumeTime=Finish 的技能**禁止包含关键效果** | Validator R001 判定为 Error | [代码] |

---

## 待验证的时序问题

| 场景 | 疑问 | 验证状态 |
|------|------|----------|
| 同一 Track 内两个 Section 的衔接间隙 | EndTime 和下一个 StartTime 是否可以相等？ | 🟡 待验证 |
| 多个 Track 的 Task 同时 Activate 时执行顺序 | Track 索引顺序？随机？ | 🟡 待验证 |

---
# 状态图怎么连

> 主动技能的状态图拓扑规则

---

## 合法拓扑

```
         ┌──────────┐
┌───────→│  Normal  │←────────┐
│        └────┬─────┘         │
│             │ Transition    │
│        ┌────▼─────┐         │
│        │ Indicate │ (可选)   │
│        └────┬─────┘         │
│             │ Transition    │
│        ┌────▼─────┐         │
└───────→│ CastSkill│─────────┘  (CastSkill→Normal = 循环技能)
         └────┬─────┘
              │ Transition
         ┌────▼─────┐
         │   End    │
         └──────────┘
```

## 规则

| ID | 描述 | source |
|----|------|--------|
| `TOP-01` | 所有主动技能至少包含 **Normal + CastSkill + End** 三个 State | [代码] |
| `TOP-02` | **Indicate State 可选**，仅选点/选方向技能需要（内含 SelectTransform/SelectDirection Task） | [文档] |
| `TOP-03` | Transition 是**单向有向边**，从源 State 指向目标 State | [代码] |
| `TOP-04` | CastSkill → Normal 的 Transition 实现**循环技能**（连击） | [代码] |
| `TOP-05` | Charging State 可替代 Indicate 用于蓄力型技能 | [文档] |
| `TOP-06` | 每个 State 内含**一个 Sequence**，Sequence 内有 AnimTrack[] + TaskTrack[]，每个 Track 有 Section[] | [代码] |
| `TOP-07` | Section 的时间范围 `[StartTime, EndTime]` 决定 Task 的激活时机 | [代码] |
| `TOP-08` | 同一 Track 内 Section 不重叠；不同 Track 的 Section 可并行 | [代码] |

## 典型技能拓扑模式

| 模式 | State 序列 | 说明 |
|------|-----------|------|
| 直接释放 | Normal → CastSkill → End | 最简单 |
| 选点释放 | Normal → Indicate → CastSkill → End | Indicate 含 SelectTransform |
| 蓄力释放 | Normal → Charging → CastSkill → End | Charging 含 Charge Task |
| 循环连击 | Normal → CastSkill → Normal(循环) → End | CastSkill→Normal Transition |
| 多阶段 | Normal → Phase1 → Phase2 → CastSkill → End | 多 State 串联 |

