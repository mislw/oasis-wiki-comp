---
source_type: methodology
module: ugc-gameplay/mechanism
title: 抛体机制（弹道选型/穿透弹射/EffectList/命中动作）
---

# 机制：projectile

> 引用方：技能/武器/物品（投掷物）。解决"抛体怎么选型/怎么运作"的问题。
> Python 操作代码见 `ugc-basic-editor-ops/knowledge/projectile-editing.md`。
>
> **真值分工（收敛）**：弹道类清单 / 触发条件 / 动作类的字段真值唯一真源在 `ugc-workflow-entity/knowledge/projectile/`（`path-catalog.md` + `effect-catalog.md`， 系统 CDO dump）。本文件只保留跨域选型决策与机制原理，**不再维护重复清单**——两边会漂移，且旧版已有过时条目。
>
> ⭐ 写入形态规范单源：agent-profiles/skills/ugc-basic-editor-ops/knowledge/property-write-toolset.md（ObjectToolset 优先，含标量）。

---

## 弹道选型

> 轨迹类清单（9 类、关键字段、系统模板例、`FFloatGetter`/`FIntGetter` 写入规则）唯一真源：`ugc-workflow-entity/knowledge/projectile/path-catalog.md`。本节只保留跨域选型决策。

```
命中后行为？（类名以 path-catalog 为准）
├─ 消失 → Normal
├─ 穿过 → Penetrate
├─ 弹到下一目标 → BounceTargets
├─ 自动追踪 → Homing（锁定）或 Tracking（转向吸附，粘弹）
├─ 环绕施法者 → Surround（配 ProjectileGroupKey）
├─ 飞出再飞回 → Boomerang
└─ 直飞受重力 → Normal + GravityScale>0（抛物线）
```

⚠️ 旧资料里的 `ProjectileMovementPath_Bounce` / `ProjectileMovementPath_Spline` 在 全量 dump 中无对应（弹射类实为 `BounceTargets`）。Homing 与 Tracking 是两套实现、字段不同，不要混抄。

---

## 碰撞盒选型

| 形态 | 碰撞盒 |
|------|--------|
| 子弹/火球/光弹 | SphereComponent |
| 剑气/刀光/能量波 | BoxComponent |

---

## 穿透 / 弹射参数

机制概念：穿透 = 命中不消失 + 次数上限 + 同目标命中间隔；弹射 = 命中后弹向下一目标 + 次数上限 + 搜索半径/优先级 + 可替换目标开关。

字段名真值 → `ugc-workflow-entity/knowledge/projectile/path-catalog.md` §写入。机制层不维护字段清单，避免与 dump 真值漂移。

> ⚠️ **写入写法（更正）**：旧结论"`MaxPenetrateCount` 是 `FIntGetter` 写 `.Value`；Boomerang 部分字段是裸 float 走 `setattr`"**已作废**——
> Getter 类字段不再链式直写 `.Value`、裸 float 也不再 `setattr`，一律走 ObjectToolset：Getter 用对象形态 `{"MaxPenetrateCount": {"Value": 3}}`，
> 裸 float 用 `{"GravityScale": 0.8}`；struct / 数组一律嵌套 JSON（Strict 守卫拦数组/Set/Map/非内置 Struct/全部对象引用，标量虽放行也统一 Toolset 风格以享受校验与失败明细）。
> 规范单源 → `agent-profiles/skills/ugc-basic-editor-ops/knowledge/property-write-toolset.md`。

## 多段抛体

| 方案 | 做法 |
|------|------|
| 单 Task 多发 | `LaunchCount=3, LaunchInterval=0.2` |
| 多 Section 分批 | 不同 Section 不同抛体/方向 |
| Lua 动态 | Task_Lua 中循环发射 |

---

## Lua 运行时创建范式（补：落地最后一步）

### 两条创建路径选型

| 路径 | 载体 | 适用 |
|------|------|------|
| **编辑器配置** | PESkill EffectList + 弹道路径类（真源：entity 域 path-catalog/effect-catalog） | 固定技能弹道（策划配置驱动） |
| **Lua 运行时创建** | `UGCProjectileSystemV2.CreateProjectile` | 运行时条件生成（动态弹幕/按怪属性变弹道/事件触发射击） |

### 运行时创建骨架（仅服务器；签名细节以 RAG 检索 `UGCProjectileSystemV2` 为准）

```lua
-- 前置守卫：服务端执行；抛体类资产路径走 GetUGCResourcesFullPath（禁手编）
if not PC:HasAuthority() then return end

-- ① 加载抛体类（编辑器创建的抛体资产）
local ProjClass = UGCObjectUtility.LoadClass(
  UGCGameSystem.GetUGCResourcesFullPath(ProjClassPath))

-- ② 创建抛体（方向/速度/存活时长/伤害类型/伤害结构按命中需求传入）
local Proj = UGCProjectileSystemV2.CreateProjectile(
  ProjClass, OwnerController, SpawnLocation, FlyDirection,
  FlySpeed, LifeTime, DamageType, DamageStruct)

-- ③ 命中结算衔接：命中伤害走 damage.md 统一结算；
--  特殊玩法（捕捉/驯服类）在目标怪 PreOverrideDamageValue 钩子
--  按 DamageType 分流——范式见 gameplay-patterns/pet-system.md §2
```

- 伤害结构（DamageStruct）字段语义见 `damage.md`；命中后 EffectList 动作类若需 Lua 动态挂接，走 entity 域 effect-catalog 写入规则。
- 坑沿用本文件避坑表：`EffectList` 禁整体写 CDO、逻辑动作 `OnlyServer`、瞬时效果不混 Buff。

---

## EffectList 结构

```
EffectList : TArray<FProjectileEffectWrapper>
 └─ Wrapper
    ├─ EventCondition (触发条件)
    └─ Effects : TArray<UProjectileActionEffectBase*>
```

## EventCondition（触发条件）

条件用**符号名**声明（`ApplyOnImpact` / `ApplyOnHitPawn` / `ApplyOnCompleteBounceTarget` / `ApplyOnLaunch` 等 13 个），**禁止写整数**——dump 映射顺序与旧经验资料不一致，整数会错位。

13 个条件的符号、含义、模板例 → `ugc-workflow-entity/knowledge/projectile/effect-catalog.md`

## 可用 Effect 动作类

动作类清单（14 类 + Range 变体 + 基类端职责字段 `ActionTriggerType`/`FilterContainer`/`ActionDelayTime`）、写入规则（禁整体写 `cdo.EffectList`、新增动作 Outer=抛体 CDO 等）→ `ugc-workflow-entity/knowledge/projectile/effect-catalog.md`。

跨域两条铁律（所有用抛体的域适用）：

- 逻辑动作（伤害/Buff/治疗/击退）写 `OnlyServer`；配成 `OnlyClient` 则服务器不结算
- 抛体内 Action 都是瞬时——持续效果改用 Buff，不要在瞬时动作里管生命周期

---

## 伤害类型枚举

见 [damage.md](damage.md) §2（`CurDamageType` 五枚举，技能伤害默认不可格挡）——机制层唯一真源，此处不再重复。

---

## 避坑

| ❌ | ✅ |
|----|----|
| `objed_create_asset('Projectile', ...)` | EditorType 是 `'Skill'`，AssetType 是 `'抛体'` |
| BoxExtent 分量写入（`comp.BoxExtent.X = v`） | 内置 struct 整写 JSON：`{"BoxExtent": {"X": 150.0, "Y": 150.0, "Z": 150.0}}`（ObjectToolset） |
| TArray append 不赋回（`arr = cdo.Arr; arr.append(x)`） | ObjectToolset 数组**全量替换**：改元素 = 读旧 + **规范化** + 拼新 + `{"Arr": [...]}` 整体写回；增删元素：标量数组 ✅；**仅 instanced 元素含 ReadOnly struct（FFloatGetter 的 GameAttributeX）时** ❌ → 改走**同尺寸 reassign 换类**或模板派生（`property-write-toolset.md §10.4`） |
| 飞行特效写 `.ParticleTemplate` | 飞行→组件 `.Template`；命中→EffectList `.ParticleTemplate` |
| 链式直写 `path.X.Y = v` 被中间变量打断 | ObjectToolset 嵌套 JSON 一次写：`{"path": {"X": {"Y": v}}}`（不经中间变量，"赋回"问题天然消失） |

> ⭐ 上表"写入"侧已按新规范（ObjectToolset 优先）改写，直赋仅作历史对照；规范单源见文首引用行。

---

## 关联机制

- `damage`：EffectList 伤害配置
- `buff`：命中挂 Buff
- `world-play`：命中生成电磁区
