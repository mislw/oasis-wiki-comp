# PESkill 技能系统参考

> 定位：**配置决策指南**——CD 怎么选型、消耗什么时候扣、跨模块谁调谁、数值怎么用 Calculator 表达。
> 字段真值/结构体字段清单已收敛到 `field-truth.md`（「字段真值速查表」+「枚举真值速查表」两部分），本文不再重复。
> 编辑器落地通道（pskill_* API 与复杂属性写入）见 `editor-config-guide.md`。

## 1. 系统结构

```
主动技能 = StateGraph(State→Transition→State) + Sequence(Track→Section→Task) + Config(CD/Slot/Tags/UI)
被动技能 = Event[] + Condition[] + Action(=Task) + CD

UPersistEffectSkill
├── StateGraph → State[] → Sequence → TaskTrack[] → Section → Task实例
├── Transition[] (跳转条件)
├── CD/Config
└── (被动模式) Event→Condition→Action
```

## 2. 组件索引

| 文件 | 何时读取 |
|------|---------|
| `intent-to-tags.md` | 根据用户意图匹配组件前，先读此文件获取可用标签列表 |
| `catalogs/task-catalog.md` | 需要选择"用什么 Task 实现效果"时 |
| `catalogs/event-catalog.md` | 被动技能需要选择"监听什么事件"时 |
| `catalogs/condition-catalog.md` | 被动技能需要"加什么条件判断"时 |
| `catalogs/picker-catalog.md` | 需要"选取目标/方向/位置"时 |
| `catalogs/magicfield-catalog.md` | 需要"创建法术场"时 |

## 3. 配置属性

### 3.1 初始化配置

| 属性 | 类型 | 说明 | 设置方式 |
|------|------|------|---------|
| `PESkillSlot` | FGameplayTag | 槽位标签（UI 位置+互斥组） | `pskill_set_skill_config('PESkillSlot', 'Skill.Slot.XXX')` |
| `ApplyTagGroup` | FGameplayTagGroups | Tag 互斥关系组 | 编辑器 TagGroup 面板 |
| `SkillGroup` | FGameplayTag | 技能组（同组互斥） | `pskill_set_skill_config('SkillGroup', 'Skill.Group.XXX')` |
| `bDefaultEnable` | bool | 默认可用（false 需手动 EnableSkill） | 默认 true |

### 3.2 核心机制

**CD：** 字段真值见 `field-truth.md` §7 `FPESkillCDWapper`（CDType / CDRecoveryTime / MaxLayer / CurLayer / AllowRecoveryDuringActivation / CDEnergyConsume / AllowConsumeMinEnergy）。

**CD 选型决策树：**

```
释放有条件限制？
├─ 否 → CDType=0（无CD，按需加消耗）
├─ 时间冷却 →
│   ├─ 单次 → CDType=1, MaxLayer=1
│   └─ 多次存储 → CDType=1, MaxLayer=N（多层充能）
├─ 外部驱动充能 → CDType=2 + 被动技能 ChargeCDEnergy
└─ 消耗道具/弹药 → CostConfig(ItemID, Count) + ConsumeTime
```

**CD 需求→配置速查：**

| 需求描述 | CDType | 配置方式 |
|---------|--------|---------|
| "X秒冷却" | Timer(1) | `CDRecoveryTime = X` |
| "充能N次，每次X秒恢复" | Timer(1) + MaxLayer | `CDRecoveryTime=X, MaxLayer=N` |
| "击杀/受伤后充能" | Energy(2) | `ChargeCDEnergy(Rate)` 由被动驱动 |
| "无冷却" | None(0) | 不配置 |

**CD 减少/重置（运行时动态修改）：**

| 需求 | 实现方式 |
|------|---------|
| CDR（冷却缩减百分比） | Buff 内 `SetCDRecoverRate(1.3)` 加速 30% |
| 击杀重置 | 被动 OnKill → `RefreshCD()` |
| 固定减少X秒 | 被动触发 → `ChargeCDTime(X)` |
| 条件性无CD | `SetCDRecoveryTime(0)` 或动态切 `CDType=0` |

**消耗：** 结构体字段真值见 `field-truth.md` §7 `FPESkillConsume`；`ConsumeTime` 枚举见 `field-truth.md` §1。

> ⚠️ Validator R001：自定义时 TASK_CONSUME 必须在关键效果前；结束时禁止含关键效果。

**消耗时机选型：**

| ConsumeTime | 适用场景 |
|-------------|---------|
| OnActivate(0) | 最常用，激活即扣，失败不退 |
| OnEnd(1) | 选点类技能（取消不扣CD） |
| Custom(2) | 需 Lua/蓝图手动调 `ConsumeCost()`，搭配 TASK_CONSUME |

**资源不足处理：**

```lua
-- AI/玩家释放前应检查
if skill:CanActivateSkill() then  -- 综合判定 CD+Cost+Tag
    skill:ActivateSkill()
end
-- 失败时触发 CheckActivateFailedHandle(Reason) → UI 显示原因
```

**跨模块交互（CD/消耗相关）：**

| 场景 | 调用方 | API |
|------|--------|-----|
| UI 显示 CD | workflow-ui | `GetRemainingCDTime()` / `GetCDRecoveryTime()` / `CDStateChangeHandle` |
| Buff 加速冷却 | Buff Lua | `SetCDRecoverRate(Rate)` |
| 被动充能 | 被动 Action | `ChargeCDEnergy()` / `ChargeCDTime()` |
| 武器弹药 | workflow-item | `CheckCostReady()` → 背包扣除 |
| 怪物 AI | workflow-monster | `CanActivateSkill()` → CD 判定 |

**释放条件：**

| 属性 | 类型 | 说明 |
|------|------|------|
| `CustomActivateConditions` | FPESkillConditionContainer | 自定义激活条件 |
| `bEnableSkillActivatingTag` | bool | 激活时设 ActivatingTag（默认 true） |

**蓄力：**

| 属性/API | 说明 |
|----------|------|
| `bCanCharge` | 是否开启蓄力 |
| `CurrentChargeTime` | 当前蓄力时长 |
| `MinChargeTime` | 最小蓄力时长（低于此=失败） |
| `CurrentChargeState` | Failed=0 / Succ=1 / Full=2 / Max=3 |
| `GetChargeTime()` / `SetChargeTime(t)` / `ResetChargeData(min)` | 蓄力 API |

**被动：**

| 属性 | 说明 |
|------|------|
| `PassiveSkillDisplayType` | 不显示 / 生效时显示 / 激活时显示 / 显示层数 |
| `MergeType` | 唯一=0 / 共存=1 |
| `MaxActivationCount` | 最大触发次数（-1=无限） |

### 3.3 表现与交互

**UI：** 字段真值见 `field-truth.md` §7 `FPESkillUIInfo`。

**输入：** 运行时 API 见 `lua-patterns.md` §3.5（`SetEnableDirectionInput` / `GetDirectionInput` / `IsPressed`）。

### 3.4 运行时状态

**变量池：** 详见 `lua-patterns.md` 3.3 数据传递

**委托事件：**

| 委托 | 触发时机 | 参数 |
|------|---------|------|
| `OnUIInfoChange` | UI 信息修改 | — |
| `CDStateChangeHandle` | CD 状态变化 | bool |
| `EnableChangeHandle` | Enable 变化 | bool |
| `CheckActivateFailedHandle` | 激活失败 | Reason |
| `OnSequenceStopOrFinished` | Sequence 结束 | bool, FName |

**枚举速查：** 全部枚举真值（字符串名 + 数值 + 语义 + 坑）已统一收敛到 `field-truth.md`，此处不再重复，避免两处维护漂移。

> ⚠️ 别和 Task 基类 `CampFilter` (int32 位掩码) 搞混——那是 bitmask，Enemy=**4** 不是 2。位掩码定义见 `field-truth.md`「字段真值速查表」（Fan Picker）。


**`FPESkillTransformOffset` 结构**（用于各类 Picker 的 `StartTransform` 字段）：

| 子字段 | 类型 | 说明 |
|--------|------|------|
| `TransformSourceType` | `EPESkillTransformSourceType` | 选取中心来源（枚举值见 `field-truth.md` §8） |
| `Offset` | `FTransform` | 在来源坐标系上的附加偏移 |

```python
# 选点型技能：让 SelectTargets 以落点为中心（不设则默认以玩家为中心）
pskill_set_task_property(select_task, 'Picker.StartTransform.TransformSourceType', 1)
```

---

### 3.5 FGameMagnitudeWrapper 速查

**结构**：`{ CalculatorType, Value, GameAttribute, ValueA(FFloatGetter), ValueB(FFloatGetter) }`；链式直写同 FFloatGetter。

**可用 `EPESkillValueCalculatorType`**（枚举真值见 `field-truth.md` §4；1=Plus/2=Multiply 已废弃）：

**常见模式**：
```
固定 100 伤害      → CalculatorType=0, Value=100
回复 50% 最大血量  → CalculatorType=3, GameAttribute="HealthMax", ValueA.Value=0.5, ValueB.Value=0
攻击力×2+50 伤害  → CalculatorType=3, GameAttribute="Attack",  ValueA.Value=2.0, ValueB.Value=50
```

**常用属性名**：`Health`, `HealthMax`, `MoveSpeed`, `Defense`, `Attack`, `CarryWeight`（以 `ga_export_lua` 输出为准）。

---

## 4. 表驱动技能量产（多技能×多等级）

> 场景：RPG/肉鸽类"9 技能 × 40 级"——技能资产只做 N 个壳，升级数值全表驱动，不做 N×M 个资产。

**双表分工：**

| 表 | 粒度 | 内容 |
|----|------|------|
| 基础表 | 每技能 1 行 | 技能身份：技能ID / 名称 / 图标 / 元素类型 / 前置解锁 |
| 等级表 | 每技能 × 每等级 1 行 | 等级数值：技能ID + 等级 → 伤害/消耗/CD/升级花费 |

**运行时链路**：升级入口读等级表改数值 → 技能本体（PESkill/StateGraph）只引用技能ID，不感知等级——等级差异全部通过数值侧（属性/Calculator）表达，技能资产零修改。

> 与 monster 域"表驱动怪物配置"（DT_MonsterDetails）同款模式：资产做壳、数值做表。等级数值的属性挂接见 `mechanisms/attribute.md`。

---

## 5. 相关文档

| 场景 | 文件 |
|------|------|
| 写 Lua 运行时代码 | `lua-patterns.md` |
| 编辑器落地通道（pskill_* API 与复杂属性写入） | `editor-config-guide.md` |
| 其他模块需要参考技能公共接口/变量（公共契约知识） | 外部公共知识 `contracts/combat-skill.contract.md`（本 skill 未随附；运行环境有公共知识库时可参考） |
