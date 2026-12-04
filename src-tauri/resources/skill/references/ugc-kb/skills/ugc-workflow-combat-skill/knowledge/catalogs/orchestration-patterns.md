# 编排模式库

> 编排选型时读取。用需求标签匹配各模式"匹配条件" → 命中后按"组件链"设计编排方案。
> 模式间**非互斥**，一个需求可组合多个模式（选取→分支→执行→响应）。

---

## 模式 1：事件驱动状态跳转

**匹配**：需求含"XX后触发YY"（受击/击杀/状态变化触发响应）

```
当前State
  └─ EVT_XXX（事件源）
   ↓ 触发
       Transition → 目标State
 └─ TASK_XXX（效果）
```

**首选**：`EVT_VICTIM_DAMAGE`(受击) / `EVT_ON_KILLED`(击杀) / `EVT_ATTRIBUTE`(属性变化)
**其余**：按标签搜 `event-catalog.md`（标签含 `监听` + 场景关键词）

| ✅ | ❌ |
|----|----|
| EVT_VICTIM_DAMAGE → Transition → 反击State | Lua GMP.Listen → 手动 ApplyDamage |

---

## 模式 2：周期选取+循环执行

**匹配**：需求含"每N秒/持续对范围内目标…"

```
State
  ├─ Track0: TASK_SELECT_TARGETS（Interval=N，周期刷新）
  ├─ Track1: TASK_XXX（TargetType=AllTarget，消费变量池）
  └─ 退出：EVT_INPUT / Duration → Transition → End
```

**首选**：`TASK_SELECT_TARGETS`(Interval>0) + `TASK_TAKE_DAMAGE`/`TASK_ADD_BUFF`(AllTarget)
**替代**：效果不跟人 → `TASK_SPAWN_MAGIC_FIELD`（MagicField Interval=N）

| ✅ | ❌ |
|----|----|
| SelectTargets Interval + 后续 Task AllTarget | Lua Tick 每帧 PickTargets + ApplyDamage |

---

## 模式 3：条件分支轨道

**匹配**：需求含"根据方向/按键/状态执行不同行为"

```
State: CastSkill
  ├─ Track_A: 行为A ← ActiveConditions: COND_XXX(条件A)
  ├─ Track_B: 行为B ← ActiveConditions: COND_XXX(条件B)
  └─ ...
```

**首选条件**：`COND_DIRECTION`(方向) / `COND_INPUT`(按键) / `COND_ACTOR_HAS_STATE`(状态)
**其余**：按标签搜 `condition-catalog.md`（标签含 `分支` + 判断类型）

Track 级 `ActiveConditions` 决定该 Track 是否激活。

| ✅ | ❌ |
|----|----|
| 多 Track + ActiveConditions 自动分支 | Lua math.atan2 → 手动选动画 |

### 决策树：方向分支

```
需求含"根据方向执行不同行为"（如四方向闪避/八方向翻滚）？
  └─ 使用 COND_DIRECTION +每方向独立 Track
     ├─ 每条Track 设ActiveConditions = [COND_DIRECTION(角度范围)]
     ├─ Track 内放该方向专属的动画/位移/特效 Task
     └─ 运行时引擎根据角色输入方向自动激活唯一匹配的 Track
```

**COND_DIRECTION 参数表**（四方向示例，角度相对角色朝向）：

| 方向 | DirectionType | MinAngle | MaxAngle | 说明 |
|------|--------------|----------|----------|------|
| 前 | MoveDirection | -45| 45 | 输入方向在前方 90° 扇区 |
| 右 | MoveDirection | 45 | 135 | 输入方向在右侧 90° 扇区 |
| 后 | MoveDirection | 135 | -135 | 输入方向在后方 90° 扇区（跨±180°） |
| 左 | MoveDirection | -135 | -45 | 输入方向在左侧 90° 扇区 |

>⚠️ 方向数量根据需求调整（四方向=4 Track，八方向=8 Track，每Track 45° 扇区）。
> ⚠️ 无输入时（摇杆归零）默认命中"前"方向 Track。

---

## 模式 4：输入事件分支

**匹配**：需求含"点按/长按/按住/松手"区分行为

```
State: Normal
  └─ EVT_INPUT(LongPressTime=<阈值>)
   ├─ Press → Transition → State_Tap
     └─ LongPress → Transition → State_Hold
```

**首选**：`EVT_INPUT`（LongPressTime 区分点按/长按）
**单技能蓝图内** Transition 分支，不拆多个技能。

| ✅ | ❌ |
|----|----|
| EVT_INPUT + Transition 多分支 | 拆成 SK_Light + SK_Heavy + Lua InputRouter |

### 决策树：分支 CD 场景

```
需求含"点按/长按各自独立 CD"？
├─ 两分支共享一个 CD（如统一 8s）
│└─ ✅ 纯编排：单技能 + EVT_INPUT 分支 + 统一 CDRecoveryTime
├─ 两分支各自独立 CD（如点按2s / 长按 8s）
│   └─⚠️ 混合方案（推荐）：
│       单技能 + EVT_INPUT 分支 + Lua 动态CD管理
│       - OnDeActivateSkill_BP 中根据本次走的分支调用
│         SetCDRecoveryTime(分支对应的CD值)
│       - 或使用 CDType=Energy + 分支消耗不同 Energy 数量
│   └─ ❌ 禁止：拆成两个独立技能 + Lua InputRouter
└─ 分支无CD 差异
    └─ ✅ 纯编排：正常 EVT_INPUT + Transition
```

> ⚠️ 引擎 CD 模型是技能粒度私有的（每个 UPersistEffectSkill 实例独立拥有 FPESkillCDWapper），
> 不支持多个技能共享同一 CD 计数器。因此"分支独立CD"必须在单技能内用 Lua 动态切换实现。

---

## 模式 5：声明式条件组合

**匹配**：被动技能触发条件 ≥ 2 个

```
被动 ECA:
  Event → [COND_A] → [COND_B] → Action← 串联 = AND
```

**首选条件**：`COND_ATTR_PERCENT`(属性阈值) / `COND_ACTOR_HAS_STATE`(Tag检查) / `COND_IN_TEAM`(队伍人数) / `COND_BACKPACK_ITEM`(背包物品数量) / `COND_PROBABILITY`(概率)
**其余**：按标签搜 `condition-catalog.md`
- **AND**：多个 COND 串联
- **OR**：拆多个独立被动技能，各配一套 ECA
- **兜底**：仅当COND_* 无法表达时用 `COND_CUSTOM`（Lua 返回 bool）

| ✅ | ❌ |
|----|----|
| ECA 声明式条件串联 | 全写在CanActivateSkill_BP Lua 里 |

### 决策树：OR 条件组合

```
需求含"条件A OR 条件B 触发"？
├─ Action 完全相同 + 各分支 CD 独立
│   └─ ✅ 纯编排：拆两个独立被动，各配 ECA + 独立 CD
├─ Action 完全相同 + 需共享 CD
│   └─⚠️ 混合方案：单被动 + COND_CUSTOM（Lua 判OR + 管理共享CD时间戳）
│      原因：引擎 CD 模型是技能粒度私有的，拆多个被动无法共享 CD
├─ Action 有差异 + 各分支 CD 独立
│   └─ ✅ 纯编排：拆两个独立被动，各配独立 ECA + 各自 Action
├─ Action 有差异 + 需共享 CD
│   └─ ⚠️ 混合方案：单被动 + COND_CUSTOM + Lua Task 内部做分支执行
│      原因：同上，且分支 Action 差异无法用声明式区分
└─ 条件数≥3 且含 OR + AND 混合
    └─ ⚠️ 混合方案：COND_CUSTOM（Lua 组合逻辑）为正当选择
```

> ⚠️ **引擎 CD 约束**：每个 UPersistEffectSkill 实例拥有独立的 FPESkillCDWapper，
> 不存在"多个被动技能共享同一 CD 计数器"的原生机制。SkillGroup仅实现激活互斥，
> 不是CD 共享。`UPESkillTask_ChargeCDEnergy` 可跨技能返还 CD 但不等于共享。
>
> ⚠️ **正当 Lua 场景**：当需求同时满足"OR条件 + 共享 CD + Action 有差异"时，
> 使用 COND_CUSTOM + Lua Task 是合理选择，不属于"机制绕行"。

---

## 模式 6：选点取消不扣 CD

**匹配**：需求含"选点阶段取消不消耗CD/充能"或"取消技能退CD"

```
CD配置: ConsumeTime = E_PESKILL_ConsumeTime_Finish(1)   ← 技能完整结束才扣，不在 Activate 扣
StateGraph: Normal → Indicate(选点) → CastSkill → Exit      ← 唯一扣 CD 的路径
             取消：Indicate 内 ShowCancelBtn 主动 Deactivate 技能（不经任何 Transition）
             超时：Indicate → Exit on=SequenceEnd（兜底，同样不扣）
```

**⚠️ 两处旧描述已修正（实测）**：

| 旧描述 | 实际机制 |
|-------|---------|
| 枚举名 `ConsumeTime = OnEnd` | **不存在 `_OnEnd`**，正确是 `E_PESKILL_ConsumeTime_Finish`(=1) |
| "取消走 Transition 路径（Indicate → CancelSkill）" | 取消**不走状态转移**：`PESkillTask_ShowCancelBtn` 的 `CancelAction=Deactivate`（引擎默认）由 Task **主动 Deactivate 技能**。引擎 30 个事件类中**无 `Cancel` 事件**，写 `on="Cancel"` 会报 `Event class not found` |

**编排做法**：

1. 选点 State 挂 `PESkillTask_SelectTransform`（或 SelectTargets）+ `PESkillTask_ShowCancelBtn`
2. `ConsumeTime = E_PESKILL_ConsumeTime_Finish`
3. 超时兜底：`{ from = "Indicate", to = "Exit", on = "SequenceEnd", priority = 1 }`
4. 多层充能记得写 `SkillCD.CurLayer`（= MaxLayer），否则初始层数静默丢失

**为什么不用 Lua RefreshCD**：`ConsumeTime=Finish` 是编排层原生能力，取消/超时路径都不经过
技能完整结束，CD 自动不扣。只有在极少数 CD 已误扣的场景才需要 Lua `ChargeCDTime` 补救。

**另一种官方做法**：把取消做成**独立 Cancel State**（`Select → Cancel on="Skill"` →
`Cancel → Exit on="SequenceEnd"`），可在取消时播放收招动画。
（取消逻辑结构参照官方 Bomber 选点技能样本。）
注意这里 `Cancel` 是 **State 名**，不是事件名。

| ✅ | ❌ |
|----|----|
| `ConsumeTime=Finish` + ShowCancelBtn 主动 Deactivate | `on = "Cancel"` 事件（不存在，报错） |
| 超时兜底用 `on="SequenceEnd"` | Lua `RefreshCD()` 在 OnDeActivate_BP 里手动退 |

---

## 模式 7：内置选取系统

**匹配**：需求含"选目标/选方向/选落点"

```
选取State
  ├─ 选目标 → TASK_SELECT_TARGETS + Picker（TargetPicker 系列）
  ├─ 选方向 → TASK_SELECT_DIRECTION + Picker（DirectionPicker 系列）
  └─ 选落点 → TASK_SELECT_TRANSFORM + Picker（TransformPicker 系列）
         ↓
        后续State → 消费选取结果
```

| 选取方式 | Task | 常用 Picker |
|---------|------|------------|
| 射线瞄准 | SELECT_TARGETS | `PICKER_TARGET_AIM` |
| 球形/扇形圈选 | SELECT_TARGETS | `PICKER_TARGET_SPHERE` 等 |
| 地面点选 | SELECT_TRANSFORM | `PICKER_TRANS_POINT` |
| 摇杆选目标 | SELECT_TARGETS | `PICKER_TARGET_RIGHT_JOYSTICK` |
| 摇杆拖拽选点 | SELECT_TRANSFORM | `PICKER_TRANS_RIGHT_JOYSTICK` |
| 获取方向 | SELECT_DIRECTION | Joystick/Spline 系列 |

系统自动处理输入读取、指示器渲染、合法性检测。

| ✅ | ❌ |
|----|----|
| Task + Picker 组合，系统自动 UI + 合法性 | Lua 手动读输入 + LineTrace + 画 Decal |

---

## 模式 8：命中驱动追击（条件跳转）

**匹配**：连击接续条件**不是「再次按键」**，而是「上一段是否命中 ≥1 敌人」

```
Normal → Combo1(0.6s)
           ├─ 命中(SelectTargetActors 非空) → Lua JumpToState → Combo2(0.7s) → Exit
           └─ 落空 → SequenceEnd → Exit
```

**接续实现**（命中检测是运行时条件，编排层 Transition 无法表达）：

1. Combo1 State 末尾放 `PESkillTask_Lua`，`ActivateFunction = OnCombo1HitCheck`
2. Lua 函数内：`HasAuthority()` → `GetSelectTargetActor(1)` 非空 → `JumpToState("Combo2", 0, false)`
3. 落空兜底：`{ from="Combo1", to="Exit", on="SequenceEnd" }`（播完收招）

### 决策树：连击接续条件

```
连击接续靠什么？
├─ 再次按键（玩家输入）→ 模式 4（EVT_INPUT / InputBuffer），纯编排
└─ 上一段命中/击杀/状态 → Lua JumpToState（本模式），Transition 无法表达运行时条件
   ├─ StateBranch 事件（EventContainerList 嵌套 Instanced）→ 🧪 落地通道已补
   │  （InstancedClass 内联创建；同族坑见 pitfalls.md §A5）；⚠️ 待真机验证落地通道对
   │  「struct 数组内嵌 Instanced」的创建行为——解禁前仍推荐 Lua JumpToState
   └─ Transition Condition（FPESkillTransition.Conditions）→ ❌ 配置面无字段位，不可用
```

### 关键 API（Lua）
| API | 作用 |
|-----|------|
| `GetSelectTargetActor(1)` | 取 SelectTargets 圈选目标数组（1=`E_PESKILL_PickerType_AllTarget`）|
| `JumpToState("Combo2", 0, false)` | 跳到指定 State（仅服务端执行）|

| ✅ | ❌ |
|----|----|
| Lua JumpToState + GetSelectTargetActor 命中检测 | StateBranch 事件（通道新增但待真机验证，解禁前仍推荐 Lua）/ Transition Condition（配置面不暴露）|

> ⚠️ CD 语义：命中/落空**两种结束方式都要进 CD** → `ConsumeTime = Activate`（激活即扣）；
> 若「落空不扣 CD」才用 `Finish`（见模式 6）。实例：`SK_ArmorBreakPursuit`。
