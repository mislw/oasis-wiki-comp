---
source_type: methodology
module: ugc-gameplay/mechanism
title: 法术场机制（持续区域效果 / 三阶段触发 / Buff 选型边界）
---

# 机制：magic-field（法术场）

> 引用方：技能/怪物/场景。解决"持续区域效果怎么做"的问题。
> ⚠️ **知识边界**：法术场载体是 **PESkill 技能体系**（`APESkillMagicFieldActorBase` / `PESkillTask_SpawnMagicField` / `UPESkillMagicFieldAction_*` 等类与字段真值）——**类与字段唯一真源在 `ugc-workflow-combat-skill/knowledge/component-catalog/magicfield-catalog.md` + task-catalog/effect-atoms**，本层不维护重复清单。本文件只保留**跨域效果积木**（选型/阶段/参数语义/避坑）。
> 为什么"看不到"：法术场是技能编辑器（PESkill）资产分类（`objed_create_asset('Skill','法术场',...)`）与 C++ 技能类，不在普通 UGC 玩法工程资产面——要在技能编辑器里创建/查看。

---

## Buff vs 法术场（选型）

| 需求 | 方案 |
|------|------|
| 效果跟人走 | → Buff |
| 效果固定位置/区域 | → **法术场** |
| 固定区域 + 跟随释放者 | → 法术场 + `bAttachToCaster=true` |
| 单次区域命中 | → 技能 SelectTargets（不需要法术场） |
| 持续区域 + 周期触发 | → **法术场** |

---

## 三阶段触发

| 阶段 | 时机 | 典型用途 |
|------|------|---------|
| OnEnter | 进入区域 | 施加 Buff |
| OnStay | 停留（按 Interval 触发） | 持续伤害/治疗 |
| OnExit | 离开区域 | 移除 Buff |

（引擎侧事件枚举对应 `EMagicFieldEventType`：OnEnter=0 / OnExit=1 / **OnInterval=2** / OnStart=3 / OnEnd=4——真值以 combat-skill 域 magicfield-catalog 为准。）

---

## 配置参数（通用语义）

| 参数 | 说明 |
|------|------|
| `Duration` | 持续时间（秒） |
| `Radius` | 检测半径 |
| `Interval` | OnStay 触发间隔（≥0.5s） |
| `CampFilter` | 阵营过滤（位掩码）；Same / Neutral / Enemy 策略与构造方式见 [team-camp.md](team-camp.md) §7 |
| `MaxAffectCount` | 最大目标数（-1=无限） |
| `bAttachToCaster` | 是否跟随释放者 |
| `FilterContainer` | 目标过滤器（与抛体同款 FProjectileFilterContainer） |

---

## 技能中生成（挂接点，细节指域）

- 生成 Task：`PESkillTask_SpawnMagicField`（参数：MagicFieldClass / Duration / Radius / SpawnTarget）
- 抛体落场：EffectList 挂 `ProjectileActionEffect_SpawnMagicField`（见 projectile.md）
- 资产创建：`objed_create_asset('Skill', '法术场', '<模板>', '<名称>')`（**PESkill 技能编辑器**）
- Action 族：ActivateSkill / AddBuff / RemoveBuff / Lua（真类名与 config 字段 → combat-skill 域 magicfield-catalog）
- 目标透传：法术场检测到的目标会透传给其释放的技能（技能内部无需重复 SelectTargets）

---

## 避坑

| ❌ | ✅ |
|----|----|
| Buff 间隔触发做"区域伤害" | 效果不跟人 → 用法术场 |
| 法术场+每帧SetLocation | 跟人 → 用 Buff |
| Interval=0 | ≥ 0.5s 防性能爆炸 |
| 不设 CampFilter | 明确设置阵营过滤 |

---

## 关联机制

- `buff`：跟随型效果的归属（选型对照表上半）
- `projectile`：命中生成法术场
- `damage`：OnStay 周期伤害走统一结算
- **真源**：`ugc-workflow-combat-skill/knowledge/component-catalog/magicfield-catalog.md`（类/字段/Action 真值）+ `task-catalog.md`（生成 Task）/ `effect-atoms.md`
