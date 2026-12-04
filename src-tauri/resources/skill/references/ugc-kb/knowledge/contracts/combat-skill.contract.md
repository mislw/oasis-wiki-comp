---
name: contract-combat-skill
description: 战斗技能实体的对外契约。提供其他模块可调用的公共 API 及公开字段。owner=ugc-workflow-combat-skill。
metadata:
 kind: contract
 entity: combat-skill
 owner: ugc-workflow-combat-skill
---

# 战斗技能对外契约 · combat-skill.contract.md

> 本契约是技能模块"伸出来给别人用的接口"。其他 workflow（monster/item/UI）通过此契约调用技能功能。
> 技能内部编排（State/Sequence/Task/ECA）不在此处暴露。

---

## 公共 Lua API（其他模块可调用）

> 以下 API 在 Lua 中通过技能实例 `self:` 或获取到的技能对象调用。

### 技能状态控制

| API | 说明 | 端 | 典型调用方 |
|-----|------|-----|-----------|
| `EnableSkill()` | 使技能可用（解锁） | S | item（装备武器时）/ monster（AI 初始化） |
| `DisableSkill()` | 使技能不可用（锁定） | S | item（卸下武器时）/ 条件禁用 |
| `IsSkillEnable() → bool` | 查询技能是否可用 | SC | UI（按钮灰显）/ AI 决策 |
| `ActivateSkill()` | 释放技能 | SC | monster（AI 释放）/ player（按键触发） |
| `DeActivateSkill(Reason)` | 中断/取消释放 | SC | monster（打断）/ player（松手取消） |
| `CanActivateSkill() → bool` | 是否可释放（CD+Cost+状态综合判定） | SC | UI（按钮可用性）/ AI 决策 |
| `IsActivating() → bool` | 是否正在释放中 | SC | monster（AI 状态判断） |
| `NextStep()` | 手动推进到下一阶段 | SC | player（连击确认） |

### CD 系统

| API | 说明 | 端 | 典型调用方 |
|-----|------|-----|-----------|
| `CheckCDReady() → bool` | CD 是否就绪 | SC | UI（CD 遮罩）/ AI |
| `CheckCostReady() → bool` | 消耗资源是否足够 | S | UI（资源不足提示） |
| `ConsumeCD() → bool` | 消耗 CD（开始计时） | S | 技能内部 / 外部强制消耗 |
| `ConsumeCost() → bool` | 消耗道具/资源 | S | 技能内部 |
| `GetRemainingCDTime() → float` | CD 剩余秒数 | SC | UI（倒计时显示） |
| `GetCDRecoveryTime() → float` | CD 总恢复时间 | SC | UI（进度条总量） |
| `SetCDRecoveryTime(Time)` | 动态修改 CD 时间 | S | buff（CDR 效果） |
| `GetCDRecoverRate() → float` | CD 恢复速率倍率 | SC | UI |
| `SetCDRecoverRate(Rate)` | 设置 CD 速率倍率 | S | buff（加速冷却） |
| `ChargeCDEnergy(ChargeRate)` | 充能 CD（按比例 0~1） | S | 被动技能（击杀充能） |
| `ChargeCDTime(ChargeTime)` | 充能 CD（按时间秒） | S | 被动技能（受伤充能） |
| `RefreshCD()` | 立即刷新 CD | S | buff（重置技能） |
| `SetCDMaxLayer(MaxLayer)` | 设置 CD 最大充能层数 | S | 升级系统 |

---

## 公开字段（数据查询）

| 字段 | 类型 | 说明 | 读取方式 |
|------|------|------|---------|
| PESkillSlot | FGameplayTag | 技能槽位标签（决定 UI 位置和分组） | 编辑器配置 / `pskill_set_skill_config` |
| SkillGroup | FGameplayTag | 技能组（同组互斥不能同时激活） | 编辑器配置 |
| CDType | EPESkillCDType | CD 类型：空/计时/能量 | 编辑器配置 |
| CDRecoveryTime | float | CD 恢复时间（秒） | `GetCDRecoveryTime()` / `SetCDRecoveryTime()` |
| MaxLayer | int | CD 最大充能层数 | `SetCDMaxLayer()` |
| 是否就绪 | bool | CD+Cost+Tag+自定义条件综合判定 | `CanActivateSkill()` |
| 是否激活中 | bool | 正在释放 | `IsActivating()` |
| 是否可用 | bool | Enable 状态 | `IsSkillEnable()` |
| SkillName | FName | 技能显示名 | `GetSkillName()` |
| SkillDetail | FString | 技能描述 | `GetSkillDetail()` |
| SkillIcon | FSoftObjectPath | 技能图标 | `GetSkillIconPath()` |
| ConsumeTime | EPESkillConsumeTimeType | 消耗时机：激活时/结束时/自定义 | 编辑器配置 |
| bDefaultEnable | bool | 默认是否可用 | 编辑器配置（默认 true） |

### 公开委托（其他模块可监听）

| 委托 | 参数 | 说明 |
|------|------|------|
| `CDStateChangeHandle` | bool IsCD | CD 状态变化时广播 |
| `EnableChangeHandle` | bool IsEnable | Enable 状态变化时广播 |
| `CheckActivateFailedHandle` | EPESkillActivatableReason | 激活检查失败时广播（可用于 UI 提示） |
| `OnUIInfoChange` | — | UI 信息被修改时广播 |

---

## 系统级实例管理 API（UGCPersistEffectSystem，跨域授予/查询必读）

> 技能实例的授予/查询/移除不经过技能实例自身，走系统级 API。**以下行为规则为契约**：
> husongwanfa 主动技能接入全链实测（证据与探测过程见
> husongwanfa 主动技能接入全链实测（原始探测记录未随包提供，结论已内联））。

| API | 签名 | 端 | 说明 |
|-----|------|-----|------|
| `AddSkillByClass` | `(TargetActor, SkillClass, OverrideApplyTime, Slot)` | S | 给目标授予技能实例；OverrideApplyTime=-1 用类配置时长 |
| `GetSkillsByClass` | `(TargetActor, SkillClass) → UPersistEffectSkill[]` | SC | 按 class 查实例；SkillClass 为空返回全部 |
| `GetSkillsByTag` | `(TargetActor, Tag) → UPersistEffectSkill[]` | SC | 按 Tag 查实例 |
| `RemoveSkillInstance` | `(TargetActor, SkillInstance) → bool` | S | 移除实例 |

### 实例管理行为契约（调用方必须遵守）

| # | 规则 | 违反后果 |
|---|------|---------|
| 1 | **同一 TargetActor 上每个技能必须用独立 Slot tag**（`Skill.Slot.Slot1`/`Slot2`…）；不传 Slot = 默认槽，同样互斥 | 同槽后授予的实例**顶掉**先授予的（先加的消失，无报错） |
| 2 | **AddSkillByClass 之后同帧 `GetSkillsByClass` 查不到**（实例 Apply 异步，下一帧才可查） | 同帧查重误判"未授予"→ 重复授予；查重请用调用方侧缓存（如 pawn 属性表），pawn 重建（重生）缓存丢失 = 天然重新授予 |
| 3 | **Client 侧查询/Rep 字段有复制延迟**：DS 授予后 client 需等复制到达；禁止以 DS 写入时刻为基准在 client 断言"应该有了" | 复制延迟假阴性，误判链路断 |
| 4 | **技能实例回调（PESkillTask_Lua / 生命周期钩子）内取拥有者用 `self:GetOwnerActor()`**；`GetOwnerPawn()` 是武器技能实例（WeaponWithSkills）的 API，PESkill 实例上不存在 | attempt to call a nil value |
| 5 | **实例存在 = 已授予**：UI 判断"技能是否解锁"优先 `GetSkillsByClass` 非空判定，比等级/flag 推断更贴近事实（授予是唯一权威事件） | 状态与实际授予脱节 |
| 6 | pawn 死亡重建（重生）后实例丢失，**授予方需监听重生重新授予**（配规则 2 的缓存方案即自动覆盖） | 重生后技能永久丢失 |

---

## 调用约束

| 约束 | 说明 |
|------|------|
| 端限制 | 标注 `S` 的 API 仅服务端可调用；`SC` 两端皆可 |
| ConsumeCD/ConsumeCost 返回值 | **必须检查**，失败时应中止后续逻辑（Validator R003） |
| ActivateSkill 前提 | 应先检查 `CanActivateSkill()` 或 `CheckCDReady()` |
| 跨域不碰内部 | 其他模块**不应**直接操作技能的 State/Sequence/Task/变量池 |
| **跨域拿数据先查契约** | UI 显示 CD/图标等，直接用本契约 API（SC 直读实例），**禁止自建 DS 广播字段中转**（自建链依赖技能回调存活，回调断则 UI 恒初始态——LevelRush CD 恒就绪事故） |

---

## 被谁引用

| 引用方 workflow | 使用的 API | 场景 |
|----------------|-----------|------|
| `ugc-workflow-monster` | ActivateSkill / CanActivateSkill / IsActivating / DeActivateSkill | 怪物 AI 释放/打断技能 |
| `ugc-workflow-ui` | CheckCDReady / GetRemainingCDTime / GetCDRecoveryTime / IsSkillEnable / CanActivateSkill | 技能面板 CD 显示/按钮状态 |
| `ugc-workflow-item` | EnableSkill / DisableSkill / Slot | 武器装卸时启用/禁用挂载技能 |
| `ugc-workflow-pawn` | ActivateSkill / NextStep | 玩家输入绑定触发技能 |

---

## 引用机制（本实体依赖）

- `mechanisms/damage` — 伤害结算规则
- `mechanisms/buff` — 命中效果/Buff 叠加
- `mechanisms/projectile` — 弹道/碰撞
- `mechanisms/attribute` — GA 属性/公式
- `mechanisms/buff` — 技能释放时的状态互斥（RequiredTags/BlockedTags）
- `mechanisms/gameplay-tag` — 技能槽位Tag/输入Tag/状态Tag
- `mechanisms/world-play` — 技能生成固定区域（电磁区）

---

## 技能资源对外接口（CD / 能量 / 弹药）

> 以下字段/API 供 UI、Buff、被动技能等外部模块消费。

### 资源类型

| CDType | 枚举 | 行为 | UI 消费 |
|--------|------|------|---------|
| 0 | None | 无 CD | — |
| 1 | TimeBased | 计时冷却 | CD 遮罩倒计时 |
| 2 | EnergyBased | 能量充能 | 能量条进度 |

### 多层充能（Charge）

| 字段/API | 说明 | 消费方 |
|----------|------|--------|
| `MaxLayer` | 最大充能层数 | UI（显示可用次数） |
| `GetCurrentLayer() → int` | 当前可用层数 | UI / AI 决策 |
| `ChargeCDEnergy(Rate)` | 按比例充能一层 | 被动技能（击杀充能） |
| `ChargeCDTime(Time)` | 按时间充能 | 被动技能（受伤充能） |

### 弹药系统（与背包联动）

| 场景 | 实现 | 消费方 |
|------|------|--------|
| 技能消耗弹药 | ConsumeTime + CostConfig（ItemID + Count） | 背包模块扣除 |
| 弹药不足 | `CheckCostReady() → false` | UI（不足提示） |

---

## 技能 UI 绑定接口

> 供 `ugc-workflow-ui` 读取以构建技能 HUD。

| 数据 | 获取方式 | 刷新时机 |
|------|---------|---------|
| 技能图标 | `GetSkillIconPath()` | 初始化/切换技能 |
| 技能名称 | `GetSkillName()` | 初始化/OnUIInfoChange |
| 技能描述 | `GetSkillDetail()` | 初始化/OnUIInfoChange |
| CD 进度 | `GetRemainingCDTime() / GetCDRecoveryTime()` | Tick / CDStateChangeHandle |
| 蓄力进度 | 技能内部 Lua 变量 `ChargeValue` → 通过自定义事件广播 | 蓄力 Task 期间 |
| 可用层数 | `GetCurrentLayer()` | CDStateChangeHandle |
| 是否可释放 | `CanActivateSkill()` | CDStateChangeHandle / EnableChangeHandle |

### 技能表现事件（对外通知）

| 事件 | 触发时机 | 消费方 |
|------|---------|--------|
| `CDStateChangeHandle(IsCD)` | CD 开始/结束 | UI 刷新 CD 遮罩 |
| `EnableChangeHandle(IsEnable)` | 技能启用/禁用 | UI 灰显/高亮 |
| `CheckActivateFailedHandle(Reason)` | 释放失败 | UI 显示失败原因 |
| `OnUIInfoChange` | 图标/名字/描述变化 | UI 刷新显示 |
