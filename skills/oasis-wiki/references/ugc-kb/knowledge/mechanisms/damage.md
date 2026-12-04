---
source_type: methodology
module: ugc-gameplay/mechanism
title: 伤害机制（结算路径/类型枚举/三声明路径/全局公式/部位与治疗）
---

# 机制：damage（跨域知识 · 被 domain 的 references.mechanisms 引用，不抄）
> 需求词：伤害 / 打人掉血 / 克制 / 元素伤害 / 伤害通道 / 一击必杀

> 伤害结算规则、伤害类型枚举、EffectList 伤害配置、全局公式接入。来源：`projectile.md` 的伤害部分 + `general-active-skill-flow.md` 的 TakeDamage 编排 + `attribute.md` 的全局公式。
>
> ⭐ 写入形态规范单源：agent-profiles/skills/ugc-basic-editor-ops/knowledge/property-write-toolset.md（ObjectToolset 优先，含标量）。

---

## 1. 伤害生效路径（L1 总览）

```
[来源] Skill Task (TakeDamage) / Projectile EffectList (DamageAction) / Melee / Buff (PEBuffDamage)
 → DamageValueWrapper (Value + CalculatorType)
 → DamageTypeData.CurDamageType (枚举)
 → UGCGlobalDamageCalculation.GetCalculationResult(Context) ← 全局公式钩子
 → TakeDamageComponent.ApplyDamage → 扣 HP (GA 属性)
 → 引擎广播 TakeDamage 事件
```

---

## 2. 伤害类型枚举

| CurDamageType | 枚举名 | 说明 |
|---------------|--------|------|
| 0 | Default | 默认 |
| 1 | ShootDamage | 射击伤害 |
| 2 | MeleeDamage | 近战伤害 |
| **3** | **SkillDamage** | **技能伤害（默认不可格挡）** |
| 4 | VehicleDamage | 载具伤害 |

> 设置 `DamageType = SkillDamage(3)` 是技能类伤害的推荐方式，默认不可格挡。

---

## 3. EffectList 伤害配置（抛体路径）

抛体的伤害配置在 CDO 的 `EffectList` 数组中，使用 `ProjectileActionEffect_Damage` 或 `ProjectileActionEffect_RangeDamage`。

### 3.1 配置已有伤害动作（模板自带）

```python
from toolset_proxy import ToolsetProxy
obj_ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')   # 写入形态见文首规范单源
cdo = bp.GeneratedClass.get_cdo()
for w in cdo.EffectList:
  for e in w.Effects:
    if 'Damage' in e.get_class().get_name():
      # ❌ 旧（链式直赋；对象引用/数组必被拦，标量也统一改 Toolset 风格）：
      #  e.bIsEnable = True
      #  e.DamageValueWrapper.Value = 100.0; e.DamageValueWrapper.CalculatorType = 0
      #  e.DamageTypeData.CurDamageType = 3
      # ✅ 新：instanced 子对象自身有路径 → 以它为 InstancePath 一次原子写
      obj_ts.SetProperties(InstancePath=e.get_path_name(),
        ValuesJson='{"bIsEnable": true, "DamageValueWrapper": {"Value": 100.0, "CalculatorType": 0},'
              ' "DamageTypeData": {"CurDamageType": 3}}')
      # Value=base damage；CalculatorType=0 Constant；CurDamageType=3 SkillDamage
      # ⚠️ instanced 子对象 InstancePath 解析不到时，退到数组元素 in-place 复用写法（规范单源 §2.5/§2.7）：
      #  {"EffectList": [{"Effects": [{"InstancedValues": {...}}]}]} —— 数组全量替换，须一并写回既有元素
```

### 3.2 添加范围伤害动作（Instanced）

```python
# ❌ 旧（Instanced 创建 + TArray 快照 append 赋回；数组直赋已被 Strict 守卫拦）：
# from unreal_engine.classes import ProjectileActionEffect_RangeDamage
# act = ue.new_object(ProjectileActionEffect_RangeDamage, cdo, 'PA_RangeDamage')
# w = cdo.EffectList[0]; effs = w.Effects; effs.append(act); w.Effects = effs  # "TArray 整体赋回"不再被放行
# act.bIsEnable = True; act.ShapeType = 0; act.Radius.Value = 400.0; act.ExplosionDamageValueWrapper.Value = 50.0
# ✅ 新：instanced 数组新元素用 InstancedClass + InstancedValues 内联创建（一步创建+配置，自动正确 Outer 链）
obj_ts.SetProperties(InstancePath=cdo.get_path_name(),
  ValuesJson='{"EffectList": [{"Effects": [{"InstancedClass": "/Script/<Module>.ProjectileActionEffect_RangeDamage",'
        ' "InstancedValues": {"bIsEnable": true, "ShapeType": 0, "Radius": {"Value": 400.0},'
        ' "ExplosionDamageValueWrapper": {"Value": 50.0}}}]}]}')
# ShapeType=0 Sphere
# ⚠️ 数组全量替换：EffectList 既有元素必须一并写回（既有元素用 {"RefPath": "<元素路径>"}，同尺寸元素走 in-place 复用），否则丢数据
# ⚠️ InstancedClass 用 /Script/<Module>.ClassName 全路径（裸短名依赖类已加载，易解析失败）；
#  一次调用里"既改元素又改尺寸"会被歧义检查拒绝 —— 分两次写
```

### 3.3 可用伤害动作类

| 动作类 | 说明 |
|--------|------|
| `ProjectileActionEffect_Damage` | 单体伤害 |
| `ProjectileActionEffect_RangeDamage` | 范围伤害 |

---

## 4. Skill Task 伤害编排（技能路径）

在主动技能 `CastSkill` State 的 Track 上放置 `PESkillTask_TakeDamage` Section。

> ⚠️ 边界：技能侧的完整知识（技能编辑器 / DSL / PESkillTask 全族语法）归 `ugc-workflow-combat-skill` 域 + `knowledge/contracts/combat-skill.contract.md`，本机制只记录"伤害在技能载体上的挂接方式"这一跨域事实。

```python
tc3 = json.loads(ue.pskill_add_task_track('CastSkill'))['track_index']
secc3 = json.loads(ue.pskill_add_task_section('CastSkill', tc3, 'PESkillTask_TakeDamage', 0.5, 1.0))
dmg_t = ue.pskill_get_task('CastSkill', tc3, secc3['section_index'])
# ❌ 旧：dmg_t.TargetType = 1；dmg_t.DamageValueWrapper.ValueA.Value = 200.0（嵌套 struct 链式直写）
# ✅ 新：标量 + 嵌套 Getter 一次原子写
obj_ts.SetProperties(InstancePath=dmg_t.get_path_name(),
  ValuesJson='{"TargetType": 1, "DamageValueWrapper": {"ValueA": {"Value": 200.0}}}')
# TargetType=1 → AllTarget（读内部变量池 SelectTargetActors）；ValueA.Value = 伤害数值
```

### 4.1 TargetType 说明

- `1` = AllTarget — 对 `SelectTargetActors` 中所有 Actor 造成伤害
- 配合 `PESkillTask_SelectTargets` 先选目标，再在靠后的 Section 起止时间放 `TakeDamage`

### 4.2 隐式时序依赖

`SelectTargets`（写变量池）必须在 `TakeDamage`（读变量池）之前执行。用 Section 起止时间表达：

```
轨道2: [SelectTargets (0.0s~1.0s)]  ← 先选目标
轨道3: [TakeDamage  (0.5s~1.0s)]  ← 后读造伤害
```

### 4.3 敌我过滤必须发生在选目标阶段

伤害、治疗、Buff 或范围效果涉及敌我关系时，先按 [team-camp.md](team-camp.md) §7 声明 Same / Neutral / Enemy 策略，并在 `SelectTargets` 的 Picker 侧挂 `PESkillFilter_Camp`；`TakeDamage` 只消费已过滤的 `SelectTargetActors`。近战直伤走 `PESkillTask_MeleeAttack.CampFilter`。

不要在 `TakeDamage` 之后补救筛选，也不要将忽略 Owner、伤害类型 Tag 或实体类型 Tag 当作阵营过滤。

---

## 5. FFloatGetter 写法（ObjectToolset 嵌套 JSON）

`DamageValueWrapper` / `Radius` 等字段是 `FFloatGetter` 类型，写入走 ObjectToolset 嵌套 JSON（Getter 用对象形态）：

```python
# ❌ 旧（链式直赋 `.Value`；标量虽被守卫放行，已统一改 Toolset 风格）：
#  dmg_t.DamageValueWrapper.ValueA.Value = 200.0
#  act.Radius.Value = 400.0

# ✅ 新：嵌套 JSON 一次写
obj_ts.SetProperties(InstancePath=dmg_t.get_path_name(),
  ValuesJson='{"DamageValueWrapper": {"ValueA": {"Value": 200.0}}}')
obj_ts.SetProperties(InstancePath=act.get_path_name(),
  ValuesJson='{"Radius": {"Value": 400.0}}')

# ❌ 错误（旧体系）：read-modify-writeback 静默失败
# v = dmg_t.DamageValueWrapper; v.ValueA.Value = 200.0; dmg_t.DamageValueWrapper = v  # 重置为默认值
# ⚠️ Toolset 下数组 / struct 是全量替换语义：一次调用把该层字段写全，别指望"只补一个字段"
```

---

## 6. 全局伤害公式

`UGCGlobalDamageCalculation` 是所有伤害的统一结算入口。在其 Lua 文件中注入公式逻辑：

```lua
--- UGCGlobalDamageCalculation.lua
function UGCGlobalDamageCalculation:GetCalculationResult(Context, ExtraResult)
  local TargetActor = UGCAttributeSystem.GetVictimFromContext(Context)     -- 真机键 Context.TargetActor
  local SrcMagnitude = UGCAttributeSystem.GetSourceMagnitudeFromContext(Context) or 0 -- 真机键 Context.SrcMagnitude

  if TargetActor and UE.IsValid(TargetActor) then
    local Defense = UGCAttributeSystem.GetGameAttributeValue(TargetActor, "Defense") or 0
    if Defense > 0 then
      local reduced = SrcMagnitude * (1.0 - Defense / (Defense + 100))
      SrcMagnitude = math.max(1, math.floor(reduced + 0.0001))
    end
  end
  return SrcMagnitude, ExtraResult
end
```

公式 Mask 配置（如按伤害类型过滤）：

```python
ue.ga_set_formula_mask_flags("damage", json.dumps(["Skill"]), mode="add")
```

### 6.1 真机挂载链与官方 Lua 样例（⭐ 源码确权）

> ⚠️ **枪械域尽量不用，除非万不得已**：全局公式影响**所有伤害源**（治疗还有对称公式 `UGCGlobalRecoveryCalculation`），挂载在工程配置层不在武器/Lua 层——单枪/局部改伤走各域路线（枪械见 `ugc-workflow-entity/knowledge/damage-modify-framework.md` A~C），只有"全局伤害规则"类需求才选本路线。

**公式类本体 = Lua 模块（可写）**。官方完整样例：`Source/Lua/gameplay/Moba/GameAttribute/GlobalDamageCalculation_Moba.lua`（459 行：武器物理/魔法、技能、护盾抵扣、锁血、衰减全套）。形态与上下文 API：

```lua
function MyGlobalDamageCalculation:GetCalculationResult(Context)
  local VictimActor   = self:GetTargetActor(Context)        -- 受击者（基类 API）
  local InstigatorActor = self:GetInstigatorPlayerPawn(Context)   -- 攻击者 Pawn
  local DamageTypeData, SrcDamage = self:GetDamageTypeData(Context) -- 类型数据 + 初始伤害
  -- DamageTypeData.DamageTypeTags:Contains(tag) 按 Tag 分支；self:IsHeadDamage(Context) 爆头
  return FinalDamage  -- 也可 return FinalDamage, ExtraResult（ResultTags 回传，见"伤害 Tag"节）
end
```

- 基类 `USTExtraGameMagnitudeCalculation`（`GameMagnitudeCalculation/STExtraGameMagnitudeCalculation.h:17`，Blueprintable + EditInlineNew，含 `DamageModifyMethodMask=0xff` 内置修改功能位掩码）：提供 `GetTargetActor` / `GetInstigatorPlayerPawn` / `GetDamageTypeData` / `IsHeadDamage` / `GetDamagePositionType` / `GetAttrValueSafety`
- ★ 全局公式里**有距离**：`InstigatorActor:GetDistanceTo(VictimActor)`（Moba 样例行 159）——比枪械级公式（无命中目标上下文）更全；限源靠判 Causer（IsA/tag），否则影响所有枪

**挂载链（公式类怎么被装上——AI 自行探索源码锚）**：

```
ASTExtraGameFramework::ModifyFinalDamage（STExtraGameFramework.cpp:341-351，CalculatorCls=null → 原值返回=无害）
 ← ASTExtraGameStateBase::GetGlobalDamageCalculatorClass（STExtraGameStateBase.cpp:7828-7846）两条来源：
  1. UGC 渠道：UGCGame.ini → UUGCAttributeGroupSettings 按地图根路径取（GetGlobalDamageClass）——编辑器工程走这条
  2. 官方 GameMode 渠道：GameState 的 GlobalDamageCalculatorClass 属性 + bEnableGlobalDamageCalculator 开关
```

- 编辑器侧 Lua 公式注入 / Mask 开关用本文件末尾 `ga_*` API 速查（`ue.ga_prepare_formula_lua` 等）；Mask 控制内置修改逻辑（衰减/部位），Lua 公式 = `GetCalculationResult` 覆写
- VM 侧对应 = `world.damage_formula`（`agent-profiles/tools/ugcvm`，`GetCalculationResult` 冒号派发，Context 含**真机键** `TargetActor/Causer/SrcMagnitude/SourceObject`（另 `RestrictedDamageType/DamageTypeTags`））

**编辑器落地全链实测（Power 力量属性案，零 GUI）**：

1. **属性组无需新建**——`UUGCAttributeGroupSettings` CDO 的 `AttributeGroupConfigs` 内置 5 组：`Basic`(Actor)/`Character`(Character)/`Weapon`(UGCShootWeapon)/`Vehicle`/`Vehicle_Internal`。玩家自定义属性（力量等）走 **`Character` 组**，别自建组蓝图。
2. **`ga_add_attr` 签名 = `ga_add_attr(group_name, attr_dict_json)`**——attr_dict_json 是 JSON 字符串（必含 `name`/`type`，可选 `default_value`/`min_value`/`max_value`/`description`/`attr_category` 等；行为=事务包裹→编译→自动保存）。⚠️ 位置参数1 是**组名**——传属性名会报 `GROUP_NOT_INITIALIZED` 误导。
3. **公式蓝图/Lua stub 一键创建**：`ue.ga_prepare_formula_lua('damage', ensure_stub=True)` 自动创建 `Asset/Blueprint/Attributes/UGCGlobalDamageCalculation` 蓝图（派生 STExtraGameMagnitudeCalculation）+ 生成 `Script/Blueprint/Attributes/UGCGlobalDamageCalculation.lua` stub（含官方 SignalHP 示例——**示例引用工程不存在的属性，直接用会算错，须整函数重写**）；`GlobalDamageClassPath` 在 settings 自动登记（无需手配 ini）。Mask 默认 255 全开（衰减/部位/同营……按需 `ga_set_formula_mask_flags` 收敛）。
4. 公式内取攻击者 Pawn：`UGCGameSystem.GetPlayerPawnByPlayerController(UGCAttributeSystem.GetInstigatorFromContext(Context))` → `GetGameAttributeValue(pawn, "Power") or 0`。
5. VM 验收对应：testkit `s.formula(lua模块源码)` + `s.damage_deal(target, raw, causer=, instigator=)` + `s.expect_health_delta(name, mark名, 负值)`；`s.set_attr` 是实体字段复制三件套面，**不是** GA 属性写——GA 属性写走 Lua `UGCAttributeSystem.SetGameAttributeValue`（VM shim 已支持）。

---

## 7. 避坑速查

| 坑 | ❌ 错误 | ✅ 正确 |
|----|---------|---------|
| 伤害类型 | 找不到"不可格挡"Tag，用 ShootDamage | `DamageTypeData.CurDamageType = 3`（SkillDamage） |
| 嵌套赋值 | read-modify-writeback | 链式直写 `dmg_t.X.Y = v` |
| 时序 | TakeDamage 与 SelectTargets 放在同一 Section 起止时间 | SelectTargets 时间早于 TakeDamage |
| 范围伤害 Radius | 直接赋标量 | `act.Radius.Value = 400.0`（FFloatGetter 必须 .Value） |

---

## 8. 伤害数值三种声明路径（选型决策）

> ⚠️ ** 枚举勘误**：`FGameMagnitudeWrapper.CalculatorType` 官方全枚举为 **0=Constant / 1=Plus / 2=Multiply(废弃) / 3=Calculator1(ValueA×属性值+ValueB) / 4=CallLua**——下表"1=CalculatorClass / 2=Lua"为旧归纳，已废弃；公式/Lua 绑定分别用 **3 / 4**。

| 路径 | CalculatorType | 适用场景 | 配置方式 |
|------|---------------|---------|---------|
| 常数（Constant） | 0 | 固定伤害值，最简单 | `DamageValueWrapper.Value = N` |
| 公式（Calculator1） | 3 | 统一攻防体系（ValueA×属性值+ValueB） | `Wrapper.GameAttribute.AttributeName` + `ValueA/ValueB`（FFloatGetter 可再绑蓝图变量） |
| Lua 方法（CallLua） | 4 | 按目标状态/环境逐个算，最灵活 | `Wrapper.TriggerFunction`（FBindFunctionSelector） |

### 选型决策树

```
伤害数值与释放者/受击者属性相关？
├─ 否 → 常数（固定值，技能面板显示什么打什么）
├─ 是，且全项目统一攻防公式 → CalculatorClass（全局 Damage Calculation）
└─ 是，且逐技能特化/条件分支 → Lua 方法（最灵活但性能略低）
```

---

## 6.1 VM 内置官方公式（⭐ 源码逐式翻译，默认启用）

来源：`PVENianGlobalDamageCalculation.cpp`（PVE 年兽全局公式，GetCalculationResultInternal）。
VM（agent-profiles/tools/ugcvm/core/damage.py `builtin_damage_formula`）在**无 Lua 公式时自动走内置链**，
属性缺省安全值恒等（Scale=1/Extra=0/Reduce=0 → 输出=输入）。类型 Tag（VM 契约名）：
`Pure`（直返不走公式 cpp:68-80）/`Shoot`/`Skill`/`Fire`/`Explo`/`Laser`/`Frost`/`Blood`。

```text
类型段（攻方属性，GetAttributeValueByContainerRef=推导值）：
 枪械 (Src + ExtraAttack) × AttackScale × (爆头: ShootHeadDamageScale
     − (BasicHeadDamageReduceScale + ExtraHeadDamageReduceScale)
     | 身体: ShootBodyDamageScale) × LuckyScale     (cpp:146-190)
 技能 (Src + ExtraSkillBasicDamage) × SkillDamageScale × LuckyScale
     × SkillDamageBossScale               (cpp:193-200)
 元素 GetElementDamage（cpp:39-43 逐式）：
    ((Src × BasicScale × ElementDamageScale) + ExtraDamage)
    × (1 − ReduceScale) − ReduceValue
    （Fire/Explo/Laser 带 Extra+Reduce；Frost/Blood 仅 Scale）
全局段（cpp:318-322 官方注释逐式）：
 ((类型伤 × GlobalDamageScale) + GlobalExtraDamage)
 × 受方GlobalEaseHurtDamageScale × (1 − 受方GlobalDamageReduceVal)
```

- 攻方属性读**推导值**（GetAttributeValueByContainerRef）、受方减免读**原始值**（GetAttrValueRawByContainerRef）——VM 对应 `_af`（cur）/`_ar`（base）
- 爆头判定=部位倍率 ≥2.0（VM part_mult；damage.md §10 爆头×2.0）
- 普通 AI 不启用距离/公式衰减（cpp:5256 bIsAIOwner 且非 MLAI）
- 官方 13 属性容器全名单见 cpp:88-156（Mecha/Trap/CounterAttack/锁血等特化分支未进 VM 内置链，PIE 判别候选）

---

## 9. 伤害 Tag 特化

通过 `DamageTypeData.CurDamageType` 区分伤害类型，全局公式可按 Tag 分支处理：

```lua
function UGCGlobalDamageCalculation:GetCalculationResult(Context, ExtraResult)
  local DamageType = UGCAttributeSystem.GetDamageTypeFromContext(Context)
  if DamageType == 3 then -- SkillDamage
    -- 技能伤害走技能减免公式
  elseif DamageType == 1 then -- ShootDamage
    -- 射击伤害走护甲减免
  end
end
```

---

## 元素克制（关卡特性三件套， 外网工程蒸馏）


**三件套范式**（克制做成配置而非硬编码）：

1. **实体带元素类型字段**：怪表 / 技能表各带 `SkillElementType` 字段（攻击方与受击方的元素身份来源）
2. **配置表携带克制参数串**：关卡表 `Feature / FeatureParams` 字段，格式 `'元素类型;属性ID;数值'`（如 `'1;205;2000'` = 风系；加成挂属性 205；+20% 万分比）——逐关可配不同克制，加成效果走属性系统而非直接乘伤害
3. **全局公式挂判定点**：`UGCGlobalDamageCalculation:GetCalculationResult` 内读当前关卡特性参数 + 攻击方元素字段，命中则套加成系数

```lua
-- 全局公式内（接 §6/§9 骨架，在返回前）：
local FeatureElem, AttrID, Bonus = M:ParseLevelFeature()     -- 关卡表参数串解析（自管缓存）
local AtkElem = 攻击方元素字段读取                 -- 怪表/技能表 SkillElementType
if FeatureElem and AtkElem == FeatureElem then
  local BonusAttr = UGCAttributeSystem.GetGameAttributeValue(TargetActor, AttrID 对应属性) or 0
  SkillAttack = SkillAttack * (10000 + Bonus) / 10000      -- 万分比加成
end
```

**与 §9 伤害 Tag 的选型**：

| | 伤害 Tag 特化（§9） | 元素克制（本节） |
|---|---|---|
| 条件载体 | 引擎 GameplayTag（`DamageTypeTags`） | 自管元素字段 + 配置表参数串 |
| 加成配置位 | 公式代码内分支 | 关卡/技能**配置表**逐关可换 |
| 适用 | 少量固定类型（技能/射击减免差异） | 多元素×多关卡矩阵（RPG 元素体系） |

> 数值（元素枚举值/属性 ID/加成万分比）为占位——真实数值策划回填，禁代编（P5 红线）。

---

## 10. 部位伤害

部位伤害通过碰撞体+部位标记实现：

| 要素 | 说明 |
|------|------|
| 部位碰撞体 | 角色骨骼上挂载不同碰撞体，标记部位 ID |
| 部位系数 | 爆头 ×2.0 / 躯干 ×1.0 / 四肢 ×0.7 |
| 弱点标记 | 特定 Boss 弱点部位额外加成 |

> 部位伤害在 `OnHurtEffectsDataAsset` 中配置受击反馈差异化。

---

## 11. 治疗公式

治疗走 `UGCGlobalRecoveryCalculation`，与伤害公式对称：

| 对比 | 伤害 | 治疗 |
|------|------|------|
| 公式蓝图 | `UGCGlobalDamageCalculation` | `UGCGlobalRecoveryCalculation` |
| Context 目标 | `TargetActor` | `TargetActor`（真机 `GetRecoveredActorFromContext` 亦 → `TargetActor`） |
| 数值来源 | `SrcMagnitude`（攻击力/技能值） | `SrcMagnitude`（治疗量） |
| Mask 过滤 | 按伤害类型 | 按治疗来源 |

---

## 全局公式 Context 提取器（DFW UGCGlobalDamageCalculation 实装， 蒸馏）

全局伤害计算蓝图的标准入参拆包（治疗同构 UGCGlobalRecoveryCalculation）：

```lua
function UGCGlobalDamageCalculation:GetCalculationResult(Context, ExtraResult)
  local TargetActor = UGCAttributeSystem.GetVictimFromContext(Context)   -- 受击者（真机键 Context.TargetActor）
  local Causer = UGCAttributeSystem.GetCauserFromContext(Context)     -- 枪械/空手的人（真机键 Context.Causer）
  local InstPC = UGCAttributeSystem.GetInstigatorFromContext(Context)   -- 攻击者 Controller（真机键 Context.Instigator）
  local SrcMagnitude = UGCAttributeSystem.GetSourceMagnitudeFromContext(Context) -- 原始伤害值（真机键 Context.SrcMagnitude）
  local Cur  = UGCAttributeSystem.GetGameAttributeValue(TargetActor, "SignalHP")
  local Max  = UGCAttributeSystem.GetGameAttributeValueMax(TargetActor, "SignalHP")  -- 属性 Max 读法
  -- 按目标血量百分比调倍率（DFW SignalHP 实例：≤25% ×1.8 …）
  return SkillAttack, ExtraResult
end
```

> **真机 Context 键真值表（交付脚本一律用这一列）**：`TargetActor` / `Causer` / `Instigator` /
> `SrcMagnitude` / `RestrictedDamageType` / `DamageTypeTags` / `SourceObject` / `RecoverTags` /
> `AdditionalDamageData`（提取器 = `UGCAttributeSystem.*FromContext`）。早期 VM 自造的等价键已在
> VM 侧降为 **deprecated 兼容别名**（首次调用打 `DEPRECATED-CTX-KEY`），真机全树 0 命中——**勿用**。

> 用途：任何"按受害者状态调整最终伤害"的规则（残血加伤/护盾减伤/背刺加成）都在全局公式层做，不在每把枪里写——damage 三路径之"全局公式"的完整实装形。

---

## 伤害 Tag：输入 DamageTypeTags 与输出 ResultTags（官方 Wiki 合入）

**输入 Tag**（TakeDamage Task 标记 → 公式读取）：

```python
task = ue.pskill_get_task('Attack', 0, 0)
# ❌ 旧（标量直赋 + GameplayTag struct 数组直赋；数组被 Strict 守卫拦）：
#  task.DamageTypeConfig.CurDamageType = 1          # ERestrictedDamageType
#  def make_tag(n): t = ue.UScriptStruct(ue.find_struct('GameplayTag')); t.TagName = n; return t
#  task.DamageTypeConfig.DamageTypeTags = [make_tag('UGC.Damage.Type.Fire'), make_tag('UGC.Damage.Type.Critical')]
# ✅ 新：嵌套 JSON 一次写（Tag struct 用 {"TagName": ...}；Tag 必须已注册，否则整个属性被拒 + ToolsetWarning）
obj_ts.SetProperties(InstancePath=task.get_path_name(),
  ValuesJson='{"DamageTypeConfig": {"CurDamageType": 1, "DamageTypeTags": ['
        '{"TagName": "UGC.Damage.Type.Fire"}, {"TagName": "UGC.Damage.Type.Critical"}]}}')
# CurDamageType=1 ERestrictedDamageType（枚举真值见 §2）
# 写入后 compile_blueprint + save_package + 回读
# ⚠️ 先按 Toolset 写 + 回读；只有回读证实"返回成功但值没变"时才对该字段退直写 + compile + 再回读（个案例外，见 property-write-toolset.md §5.4）
# 字段名以 ue_read queries=["schema:<SkillTaskClass>?level=full"] 为准
```

```lua
local DamageTypeTags = UGCAttributeSystem.GetDamageTagsFromContext(Context) -- 公式内读取
```

**输出 ResultTags**（公式输出个性化信息 → 受击事件读取）：

```lua
-- 公式内：
local CritTag = UGCGameplayTagSystem.RequestGameplayTag("UGC.Damage.Result.Critical")
if CritTag then ExtraResult.ResultTags:Add(CritTag) end
-- PostTakeDamage 事件内读“最终伤害 Tag”：真机 Context 无 ResultTags 键——ResultTags 属
-- 公式返回值 ExtraResult.ResultTags（见上一行）；事件侧读输入 Tag 走提取器 GetDamageTagsFromContext
```

## 伤害事件（4 个，均仅服务器生效）

| 事件 | 触发时机 | 监听对象 |
|------|----------|----------|
| `UGC.PlayerPawn.PreTakeDamage` | 玩家受伤前（最终伤害计算前） | 指定玩家角色，不指定收所有 |
| `UGC.PlayerPawn.PostTakeDamage` | 玩家受伤后（最终伤害计算后） | 同上 |
| `UGC.MobPawn.PreTakeDamage` / `UGC.MobPawn.PostTakeDamage` | 怪物同构 | 同上 |

**监听（GMS 对象消息）+ 回调签名 + 一次性取消**：

```lua
local Callback = function(VictimPlayer, DamageCauserActor, EventInstigator, Damage, DamageContext)
  -- 真机 Context 键：TargetActor / SrcMagnitude / RestrictedDamageType / DamageTypeTags；
  -- 公式输出 Tag 属返回值 ExtraResult.ResultTags（见上），真机 Context 无 ResultTags 键
  local tags = UGCAttributeSystem.GetDamageTagsFromContext(DamageContext)
  if tags then
    for i = 1, tags:Num() do
      print("DamageTypeTag: " .. tostring(tags:Get(i)))
    end
  end
  UGCGenericMessageSystem.UnListenObjectMessage(
    VictimPlayer, UGCGenericMessageSystem.Messages.UGC.PlayerPawn.PostTakeDamage) -- 一次性场景
end
UGCGenericMessageSystem.ListenObjectMessage(
  VictimPlayer, UGCGenericMessageSystem.Messages.UGC.PlayerPawn.PostTakeDamage, nil, Callback)
```

> DamageContext 类型 `FGameMagnitudeContext`；回调 5 参：VictimPlayer(ASTExtraBaseCharacter) / DamageCauserActor(AActor) / EventInstigator(Controller) / Damage(float) / DamageContext。

## 公式 Mask API 速查（ga_）

| API | 说明 |
|-----|------|
| `ue.ga_list_formulas()` | 列出 damage/recovery 两条全局公式（lua_exists/mask_flags） |
| `ue.ga_get_formula(kind, ensure_lua, ensure_stub)` | 查询详情，可选创建 lua/注入 stub |
| `ue.ga_prepare_formula_lua(kind, ensure_stub)` | 准备公式 lua（语义更明确） |
| `ue.ga_get_formula_mask_options(kind)` | 查 mask 可选枚举项（value/name/display_name） |
| `ue.ga_set_formula_mask(kind, mask_value)` | 按整数位组合写 |
| `ue.ga_set_formula_mask_flags(kind, flags_json, mode)` | 按枚举名写（mode: set 替换 / add OR 追加 / remove AND-NOT 移除） |
| `ue.ga_get_settings()` | 项目属性配置（只读诊断） |

> Mask 控制的是**内置伤害修改逻辑**是否生效（如武器伤害衰减 WeaponDamageAttenuation / 身体部位 BodyHurtDamage），不是"按伤害类型过滤"；所有 ga_* 返回 JSON 需 `json.loads()`，写 API 包裹 FScopedTransaction 支持 Ctrl+Z。

---

## 关联机制

- `projectile`：抛体 EffectList 的伤害配置
- `attribute`：GA 属性集 + 全局公式蓝图
- `buff`：PEBuffDamage 周期伤害
- `buff`：伤害可触发状态效果
- `world-play`：电磁区周期伤害
