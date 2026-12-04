---
source_type: methodology
module: ugc-gameplay/mechanism
title: 属性机制（修改器五类型/生效公式/枚举真值/绑定与派生/即时属性/Lua API）
---

# 机制：attribute
> 需求词：属性 / 战力 / 攻击力 / 血量上限 / 加成 / 数值成长

> 引用方：技能/怪物/玩家/武器。解决"属性怎么运作/怎么选型"的问题。
> Python 操作代码见 `ugc-basic-editor-ops/knowledge/attribute-editing.md`。
> ⚠️ 按官方 Wiki（Attribute_AI_Guide）校准：修正修改符枚举映射（独立乘=3/独立加=4）、补 CalculatorType 全枚举、即时属性/最大值绑定（UGC36+）、属性绑定系统、Lua 侧完整 API。
>
> ⭐ 写入形态规范单源：agent-profiles/skills/ugc-basic-editor-ops/knowledge/property-write-toolset.md（ObjectToolset 优先，含标量）。

---

## 载体与属性集

- **属性组件 `AttrModifyComp`**：属性系统载体，目前仅**角色及枪械**默认挂载；代码查找按类名含 `'AttrModify'` 过滤 `cdo.get_components()`
- **属性初始值**：组件 `AttributeInitList` 配置，覆盖属性管理器默认值
- **默认属性集**：`Basic`（所有实体）/ `Character`（角色和怪物）；每项目可建自定义属性集
- 属性类型只有 `float` / `int32`（bool 用 int32 0/1）

## 属性修改器五类型（EAttrOperator 枚举真值）

| 修改符 | 枚举值 | 语义 | 临时修改 | 永久修改 |
|--------|--------|------|----------|----------|
| 加法 Plus | 0 | 直接加数值 | 同乘区合并 | ✅ |
| 乘法 Multiply | 1 | 直接乘数值 | 同乘区合并 | ✅ |
| 加乘 PlusMultiply | 2 | 加乘复合 | — | — |
| 独立乘法 ExtraMultiply | 3 | 独立乘区 | ✅ | ❌ |
| 独立加法 ExtraPlus | 4 | 独立加区 | ✅ | ❌ |
| 覆盖 Set | 5 | 直接赋值 | 多个只有最后生效 | ✅ |

**永久修改专用枚举 `EAttrOperator_DoChange`**（仅 Method=永久 时生效）：0=Plus / 1=Multiply / 2=Set。
⚠️ `ModifierOp` 与 `ModifierOp_DoChange` 有 EditCondition 互斥：Method=1(永久) 用 DoChange，否则用 ModifierOp。

## 生效公式（f(x)）

```
f(x) = 覆盖修改器 ? 覆盖修改器
   : (x + 加法1 + 加法2 + ...) × (乘法1 + 乘法2 + ...)
    × 独立乘法1 × 独立乘法2 × ...
    + 独立加法1 + 独立加法2 + ...
```

`x` = 基础值。临时修改按公式代入各运算区间，永久修改直接改基础值 x；固定四则优先级保证**结果与修改时序无关**。多个覆盖修改器同时生效时只有最后一个（按时序）。

> 少用临时修改（性能消耗大）；有独立乘/加区设计的被动用 ExtraMultiply/ExtraPlus 减少属性数量定义。

## 修改方式三态（FPESkillAttributeItem.Method）

| 值 | 方式 | 说明 |
|----|------|------|
| 0 | 临时 Temporarily | 生成修改器记录，可还原 |
| 1 | 永久 Forever | 直接改基础值，不可还原 |
| 2 | 持续 Continuous | 基于临时修改，修改值不断更新（仅公式修改值有用） |

## 即时属性 AttrInstant（UGC36+）

`attr_flags` 含 `'AttrInstant'` → 属性修改器**强制永久修改**（修改不可逆）。适用于不适合还原的属性（如血量）。

```python
ue.ga_add_attr('Character', json.dumps({
  'name': 'CustomHealth', 'type': 'float', 'default_value': 100.0,
  'min_value': 0.0, 'max_value': 999.0, 'description': '自定义血量',
  'attr_flags': ['AttrInstant']
}))
```

## 最大值属性绑定 max_attribute_name（UGC36+）

属性最大值可绑定另一个属性的实际值（如魔法值 max 绑定 Health）；空字符串=不限制；`max_value=0` 时也不限制。

## 属性定义约束（ga_add_attr）

- `name` **全局唯一**（跨所有 custom group + native 集合），否则 `ATTR_DUPLICATE_CROSS_GROUP`
- 禁 `$` `|`；首字符必须字母/下划线；`description` 必填
- native 属性禁加/禁删（`NATIVE_READ_ONLY`）；`support_derived=True` 才能后续 enable_derived

## 蓝图侧属性组派生链（GameAttributeGroup Lua 派生）

属性组的 Lua 侧宿主（官方 PlaygroundHub 范式， 蒸馏；推导属性/公式钩子的挂载点）：

```lua
---@class UGCAttributeGroup_Character_C : GameAttributeGroup
local UGCAttributeGroup_Character = {}

function UGCAttributeGroup_Character:OnInitGroup()
  if not UGCGameSystem.IsServer() then return end     -- 属性操作只在 Server
  local Owner = self:GetGroupOwner()
  self.BaseHealth = UGCAttributeSystem.GetGameAttributeValue(Owner, 'BaseHealth') -- 记默认值备用
  -- ⚠️ 时序坑：OnInitGroup 早于 Character↔PlayerState 绑定 → 延迟 1s 再挂等级委托/读等级
  Timer.InsertTimer(1, function() self:InitLevelRelated() end)
  -- 派生属性重算：输入属性变化 → 重算输出属性
  self.Del1 = UGCAttributeSystem.AddGameAttributeChangedDelegate(Owner, "HealthBoost",
    function() self:UpdateMaxHealth() end)
end

function UGCAttributeGroup_Character:OnDestroyGroup()
  local Owner = self:GetGroupOwner()
  if self.Del1 then
    UGCAttributeSystem.RemoveGameAttributeChangedDelegate(Owner, "HealthBoost", self.Del1)
    self.Del1 = nil                    -- 委托成对清理（内存规范）
  end
end

-- 派生属性钩子（手动写法，签名同自动 stub：§推导属性）
function UGCAttributeGroup_Character:GetSkillCDRecoverRate_Override(OriginalValue, AttributeOwnerActor) ... end

return UGCAttributeGroup_Character
```

| 要点 | 说明 |
|------|------|
| 生命周期对 | `OnInitGroup` / `OnDestroyGroup`；Server 守卫用 `UGCGameSystem.IsServer()`（UGC 端判定双套现状，DU 族） |
| 绑定时序 | 组初始化早于 PlayerState 绑定——等级/PlayerState 相关一律延迟 1s（官方注释实锤） |
| 表驱动初始化 | 怪物属性从配置表读：`UGCGameData.GetMonsterConfig(MonsterID)` → 逐个 `SetGameAttributeValue` |
| 派生属性模式 | 监听"输入属性"（HealthBoost/BaseHealth）→ 回调里重算"输出属性"（HealthMax）；**算式别写在监听回调外** |

## 推导属性（Derived）

启用推导 → 自动生成 Lua stub 函数 `Get<属性名>_Override`，**所有读取该属性的地方都走它**：

```lua
function UGCAttributeGroup_Character:GetCustomDmgRate_Override(OriginalValue, AttributeOwnerActor)
  return OriginalValue * 3
end
```

API：`ga_enable_derived(group, attr, write_lua_stub=True)` / `ga_disable_derived`（删函数）/ `ga_list_derived` / `ga_get_derived_lua_info`（lua_path/function_signatures，只读）。

## 属性绑定系统（Getter/Setter，技能编辑器实装）

**核心价值**：技能只做一个，数值绑蓝图变量/属性公式，避免每等级重复配置。

**FFloatGetter**（很多 Task 参数的本体类型）：

| 字段 | 说明 |
|------|------|
| `GetterType` | 0=Property（蓝图变量）/ 1=Attribute（属性公式） |
| `Value` | 常数（GetterType=0 且 PropertyName 为空时生效） |
| `PropertyName` | 绑定的蓝图变量名（GetterType=0） |
| `GameAttributeX` / `ValueA` / `ValueB` | 公式模式（GetterType=1）：值 = ValueA × 属性值 + ValueB |

三种形式示例（`task.ProjectileCount` 为 FFloatGetter）：

```python
# ❌ 旧（链式直赋，守卫放行标量但统一改 Toolset 风格）：
#  task.ProjectileCount.GetterType = 0; task.ProjectileCount.PropertyName = 'None'; task.ProjectileCount.Value = 5
# ✅ 新：嵌套 JSON 一次原子写（Getter 用对象形态）——⬇️ 三种用法
from toolset_proxy import ToolsetProxy
obj_ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')
# ① 常数
obj_ts.SetProperties(InstancePath=task.get_path_name(),
  ValuesJson='{"ProjectileCount": {"GetterType": 0, "PropertyName": "None", "Value": 5}}')
# ② 绑蓝图变量（Lua: self.TestProjectileCount=10）
obj_ts.SetProperties(InstancePath=task.get_path_name(),
  ValuesJson='{"ProjectileCount": {"GetterType": 0, "PropertyName": "TestProjectileCount"}}')
# ③ 公式
obj_ts.SetProperties(InstancePath=task.get_path_name(),
  ValuesJson='{"ProjectileCount": {"GetterType": 1, "GameAttributeX": {"AttributeName": "Health"},'
        ' "ValueA": 1.0, "ValueB": 400.0}}')
# 字段名以 ue_read queries=["schema:<Class>?level=full"] 为准
```

**Setter**：事件输出参数也常是 FFloatGetter，绑定蓝图变量后事件触发时自动 `变量 = 变化量`（把伤害量等输出到技能蓝图变量）。

## FGameMagnitudeWrapper（修改值包装）

| 字段 | 说明 |
|------|------|
| `CalculatorType` | 0=Constant 常数 / 1=Plus / 2=Multiply（**废弃**） / 3=Calculator1（ValueA×属性值+ValueB） / 4=CallLua |
| `Value` | 常数（CalculatorType=0） |
| `GameAttribute` | 公式属性名（=3） |
| `ValueA` / `ValueB` | FFloatGetter（=3），**嵌套支持再绑蓝图变量/公式** |
| `TriggerFunction` | FBindFunctionSelector，Lua 方法（=4） |

## 属性修改 Task 三兄弟

| Task | 说明 |
|------|------|
| `PESkillTask_ModifyAttribute` | 修改角色属性（临时/永久/持续），`TargetType` 0=施法者 1=全部技能 Target |
| `PESkillTask_ModifyTemporaryAttribute` | 下一次伤害时临时修改，执行完自动还原 |
| `PESkillTask_OnNextHeatlh` | 下一次治疗时临时修改（注意拼写 Heatlh），执行完自动还原 |

`AttrItems`（TArray\<FPESkillAttributeItem\>）默认为空；写入走 ObjectToolset 数组**全量替换**（`obj_ts.SetProperties(InstancePath=task.get_path_name(), ValuesJson='{"AttrItems": [{"Method": 1, "GameAttribute": {"AttributeName": "Health"}, "ModifierOp": 0, "ModifierValueWrapper": {"CalculatorType": 0, "Value": 100.0}}]}')`）。⛔ 旧写法 `ue.UScriptStruct(ue.find_struct('PESkillAttributeItem'))` 构造 + `cdo.AttrItems = [item]` **整体赋回已被 Strict 守卫拦截**（数组直赋）；`ue.UScriptStruct` 直写只在「独立 struct 值构造」例外下保留（无宿主对象路径时）。Item 字段：`Method` / `GameAttribute.AttributeName` / `ModifierOp` / `ModifierOp_DoChange` / `ModifierValueWrapper` / `bRepAttrModify`（同步客户端）。

## 角色预埋属性（13 个 Native，官方清单）

| 属性 | 枚举键（NativeGameAttributeType） | 说明 |
|------|-----------------------------------|------|
| 血量 / 最大血量 | `Character_Health` / `Character_HealthMax` | 改血量走下方"四连" |
| 技能急速 | `Character_SkillCDRecoverRate` | 技能 CD 恢复速率 |
| 信号量 / 最大信号量 | `Character_SignalHP` / `Character_SignalHPMax` | 撤离类玩法信号 |
| 声音检测距离 | `Character_VoiceCheckDistance` | 影响小地图脚步图标 |
| 呼吸值 | `Character_Breath` | 潜水憋气 |
| UGC移速倍率 | `Character_UGCGeneralMoveSpeedScale` | 移动/冲刺/游泳额外叠加倍率 |
| 救援速率 | `Character_RescueOtherDurationRate` | 救援队友时长倍率 |
| 连跳次数 | `Character_JumpCountLimit` | 可跳跃次数 |
| 跳跃速度 | `Character_JumpZSpeed` | 起跳速度 |
| 击退强度 | `Character_HitBackIntensity` | 该角色造成的击退强度 |
| 击退抗性 | `Character_HitBackResist` | ≤1，等于 1 时**免疫击退** |

> ⚠️ `UGCPawnAttrSystem` 已废弃，统一 `UGCAttributeSystem`。

## 全局公式

| 公式 | 蓝图 | 用途 |
|------|------|------|
| 伤害 | `UGCGlobalDamageCalculation` | 所有 TakeDamage 的统一结算入口 |
| 治疗 | `UGCGlobalRecoveryCalculation` | 所有治疗的统一结算入口 |

定制两步：① `ga_set_formula_mask_flags` 设内置修改逻辑开关（Mask：武器伤害衰减 WeaponDamageAttenuation / 身体部位 BodyHurtDamage 等，`ga_get_formula_mask_options` 查枚举；mode=set/add/remove）② `ga_prepare_formula_lua('damage', ensure_stub=True)` 生成 Lua 并注入 stub → 改 `GetCalculationResult(Context, ExtraResult)` 返回最终值。

### 公式模块 Context 解构双通道（官方样本双证）

| 通道 | API | 可查性 |
|------|-----|--------|
| 库函数族 | `UGCAttributeSystem.GetVictimFromContext(Context)` / `GetCauserFromContext` / `GetInstigatorFromContext` / `GetSourceObjectFromContext` / `GetSourceMagnitudeFromContext` | ugclua-rag 可查（后者实现 = `Context.SrcMagnitude`） |
| 基类 self 方法族 | `STExtraGameMagnitudeCalculation` 派生公式内：`self:GetTargetActor(context)` / `GetCauser` / `GetSourceObject` / `GetSourceDamageMagnitude(context)` | C++ 基类方法，元数据不在 RAG；可用性以官方 SkillAttackCalculation 实证 |

```lua
-- GetCalculationResult 双返回值形态（官方 GlobalDamageCalculation 实证）
function UGCGlobalDamageCalculation:GetCalculationResult(Context, ExtraResult)
  local SkillAttack = UGCAttributeSystem.GetSourceMagnitudeFromContext(Context)
  -- 伤害类型分派全靠 DamageTypeTags（UGC.Damage.Type.Rifle / .Proj / .Property.Fire / .Result.Critical）
  if self:HasTag(Context, "UGC.Damage.Type.Direct") then return SkillAttack end
  local IsCritical = (math.random() <= CritChance)     -- 暴击掷点在公式内（Server 权威）
  if IsCritical and ExtraResult then
    ExtraResult.ResultTags:Add(UGCGameplayTagSystem.RequestGameplayTag("UGC.Damage.Result.Critical"))
  end                            -- 结果标签回写 → 下游表现读取
  return FinalDamage, ExtraResult
end
```

### 属性名常量权威来源（防瞎编属性名）

`Script/GameAttribute/game_attribute_type.lua`（引擎自动导出，require 后用全局 enum）：
- `UGCNativeGameAttributeType` —— 原生属性（`Character_Health='Health'`；武器类值含组件路径前缀：`Weapon_ReloadTime='ShootWeaponEntityComp|ReloadTime'`）
- `UGCCustomGameAttributeType` —— 自定义属性（enum 键=`组名_属性名`，**值=裸属性名字符串**，如 `UGCAttributeGroup_Character_CritChance='CritChance'`）

> ⛔ **枚举成员名 ≠ 属性名**（立案）：属性 API（`Get/Set/AddGameAttributeValue`…）吃的是**值**
> （属性名）。传**成员名**（`'Character_Health'`）真机查不到该属性 → **恒 0.0**（不报错，最容易被忽略；
> 实证：击杀判定按它读血量 → 恒判"已死"，VM 侧还因按名懒建属性槽而全绿）。
> 正确写法二选一：传枚举成员（`UGCNativeGameAttributeType.Character_Health`）或直接传真名 `'Health'`。
> VM 已按真值册硬拦（写 raise `ATTR-NAME-INVALID`、读留痕 + 0.0）——见 `tools/ugcvm/core/attr_names.py`、
> `VM_MANUAL.md` §五 #12；实测真值（工程 qiuqiu）：native 81 条 + 项目自定义 4 条。
>
> ⚠️ **"属性没有" ≠ "写错了"**（同日补充）：UGC 支持**项目自定义属性**——在【属性集】（GA 属性管理器
> Character 组，导出为 `UGCCustomGameAttributeType`）或【属性组件】（`AttrModifyComponent` 的
> `NewGameAttributeConfigs` / `GameAttributeInitialConfigs`）里定义。属性名在枚举里查不到时，先按这两处核对：
> **有定义 = 合法属性**（读到 0 是**没同步**：编辑器内跑 `scripts/sync_gameparts.py` 刷项目实况后 VM 即认）；
> **两处都没有 = 才是名字写错**。VM 侧已实装三分法：`ATTR-NAME-INVALID`（成员名/空名，真错）/
> `ATTR-WARN …项目已定义但本 actor 未初始化`（没同步）/ `ATTR-NAME-UNKNOWN`（未定义，告警+指引，不拦）。

> Lua stub 锚点是 `return <BPName>` 行，缺失则 `anchor_missing=true` 不注入。
> 公式细节与伤害 Tag/ResultTags/事件见 `damage.md`。

## 运行时 API（Lua 侧）

```lua
UGCGameSystem.UGCRequire('Script.GameAttribute.game_attribute_type')
-- 固有属性在 UGCNativeGameAttributeType，自定义在 UGCCustomGameAttributeType（官方范式：传枚举值）
```

| 操作 | API | 端 |
|------|-----|----|
| 读属性 | `UGCAttributeSystem.GetGameAttributeValue(Owner, AttrType)` | S/C |
| 设属性 | `UGCAttributeSystem.SetGameAttributeValue(Owner, AttrType, Value)` | S（自动同步） |
| 加属性 | `UGCAttributeSystem.AddGameAttributeValue(Owner, AttrType, Delta)` | S（自动同步） |
| 加修改操作（返回唯一 ID） | `UGCAttributeSystem.AddGameAttributeOperation(Owner, AttrType, EAttrOperator, Value)` | S |
| 移除修改操作 | `UGCAttributeSystem.RemoveGameAttributeOperation(Owner, UniqueID)` | S |
| 注册变化回调（返回 delegate） | `UGCAttributeSystem.AddGameAttributeChangedDelegate(Owner, AttrType, function(AttrName, CurValue) end)` | S/C |
| 清除回调 | `UGCAttributeSystem.RemoveGameAttributeChangedDelegate(Owner, AttrType, Delegate)` | S/C |
| 从 Context 读受害者/伤害源/伤害类型/伤害Tag | `GetVictimFromContext` / `GetSourceMagnitudeFromContext` / `GetDamageTypeFromContext` / `GetDamageTagsFromContext` | S |
| 读属性 Max | `GetGameAttributeValueMax(Owner, AttrName)` | S |

## 关键规则

- **写属性必须 Server 侧**（Client 写无效不同步；Set/Add/Operation 均 Server）
- 官方范式传**属性枚举**（`UGCNativeGameAttributeType.Character_Health`），字符串属性名历史用法仍见但枚举优先
- 属性名全局唯一 / description 必填 / native 只读
- OnRep 触发频率高 → 配合业务 CD

---

## 角色血量设置四连（官方 TDM 基类范式， 源码核验）

直接改 Health/HealthMax 字段会**遗漏 PlayerState 侧赋值**——官方注释原话"调用一下，避免遗漏 playerstate 的赋值"：

```lua
Character.HealthMax = Health
Character.Health = Health
Character:PostModifyHealthMaxOnServer()  -- 触发属性管线（服务器）
Character:PostModifyHealthOnServer()
Character:SetHealthMax(Health, true)   -- 收尾：同步 PlayerState（true=同步）
```

> 改角色血量一律四连，只写字段 = 表面对了、PS 侧旧值（HUD/复活继承全歪）。速度/重力同理走 `Character:SetSpeedScaleSync(v)` / `SetGravityScale(v)`（movement.md）。

---

## 避坑

| ❌ | ✅ |
|----|----|
| Client 写属性 | Server 侧写 |
| 属性名撞名 | `ga_query_attr` 先查全局唯一性 |
| 忘记 `ga_init_group` | 新项目第一步初始化属性组 |
| 独立加/乘枚举值记反 | 3=ExtraMultiply 独立乘 / 4=ExtraPlus 独立加 |
| 永久修改用 ModifierOp | Method=1 时用 `ModifierOp_DoChange`（EditCondition 互斥） |
| 覆盖类修改器滥用 | 优先加法/乘法；覆盖多个只生效最后一个 |
| 血量类属性用临时修改 | 标 `AttrInstant` 强制永久 |
| 字符串传属性名 | 官方范式传 `UGCNativeGameAttributeType.*` 枚举 |

## 属性变化监听（RAG 全量确权，3 个 high 官方样例）

```lua
-- 依据 UGCAPI/UGCAttributeSystem.lua + 官方模板 OfficialPackage/SocialChat、external::XiuXianJiYuan
local delegate = UGCAttributeSystem.AddGameAttributeChangedDelegate(
  AttributeOwner,          -- AActor（玩家/枪械等；暂不支持带属性组件的普通 Actor）
  'Health',             -- ⭐ 属性名可直接传字符串（'Health'/'HealthMax'/'SignalHP'/'SkillCDRecoverRate'/'BaseHealth'/'HealthBoost' 均有官方样例）或 UGCNativeGameAttributeType / UGCCustomGameAttributeType 枚举
  function(AttributeOwner, AttrName, CurValue) -- ⚠️ 样例中回调参数有两种形态：(AttrName, CurValue) 或 (Owner, AttrName, CurValue)——以实测为准
    -- 刷新 UI / 联动逻辑
  end)
-- 返回 Delegate（可 :Remove 解绑）；存表管理（样例 self._healthDelegates 模式）
-- 生效范围：服务器&客户端
```

- 配套全局消息：`UGCGenericMessageSystem.Messages.UGC.Attribute.GlobalAttrChanged`（全属性变化广播，XiuXianJiYuan 样例）。
- 样例范式要点：注册后**立即手动刷一次**（初值不触发回调）；按 Owner+Attr 记录 delegate 便于清理。
- `[待验证]`：回调参数的确切形态（两样例不一致，PIE 定）。
**✅ PIE 运行时确证**：`AddGameAttributeChangedDelegate` 在 PIE 客户端全局表存在；**字符串属性名 `'SpeedScale'` / `'SwimSpeedScale'` 读值合法**（`GetGameAttributeValue(Pawn, 'SpeedScale')` → 1.0，为移动/游泳速度缩放系数默认值）——废弃的 `UGCPawnAttrSystem.SetSpeedScale/SetSwimSpeedScale` 迁移属性名即此（→ `swimming-water.md` 迁移指引）。

## 结算时机与端差异（补录）

属性修改的生效链：**注册 → 集中结算 → DS 权威值 → 客户端差分同步**。实践口径：

| 主题 | 结论 |
|---|---|
| 同帧多次 Set | 属性系统按修改器序列结算（加/乘按五类型次序），同帧多次 `SetGameAttributeValue` 后读值 = 最终结算值；需要"分步叠加中间值可见"的需求要拆帧 |
| 客户端回读滞后 | DS 改值后客户端**下一帧起**同步到——客户端分支读属性做立即反馈要容忍一帧差（或改由 DS 发消息） |
| 临时属性到期恢复 | 恢复发生在 DS 结算点，客户端同步滞后一帧；用 AttrInstant 标永久（避坑表已有） |
| 速度族迁移 | `UGCPawnAttrSystem` 的 Set/Get SpeedScale/SwimSpeedScale 全族**已废弃**（→ UGCAttributeSystem）；游泳侧迁移指引 → `swimming-water.md` §1；能量属性走 `Energy/EnergyCurrent` 属性名（UGCPawnAttrSystem.SetEnergy 废弃旧路勿用） |

`[待验证]`：同帧两次 SetAttrValue 后同帧读值的确切语义、DS 改值后 Client 同步延迟帧数——PIE 计帧实测（写清步骤再测）。

---

## 伤害上下文四角色语义（主干 GameAttributeSystem 蒸馏， ）

同一份伤害上下文（FGameMagnitudeContext）区分**四个语义角色**——"谁打的"拆两层，伤害归属/击杀判定/经验分配靠这层分层才算得准：

| getter | 语义 |
|---|---|
| `GetSourceObjectFromContext` | 原对象（触发伤害的 Actor：枪械/技能 Actor） |
| `GetVictimFromContext` | 受害者（被打 Actor） |
| `GetCauserFromContext` | 攻击者实体（玩家/怪物/枪械） |
| `GetInstigatorFromContext` | 攻击者的 Controller（PC/AIController） |

修改器"ID 即句柄"纪律：`AddGameAttributeOperation` 返回的 ID 由**调用方（buff 管理器）持有并决定何时 Remove**——系统只负责"挂上给 ID、按 ID 撤下"，时长/销毁是外部生命周期责任（对比"快照旧值-覆盖-恢复"更不易错）。

---

## 关联机制

- `buff`：Buff 是临时属性修改器的主要载体（PEBuffAttributeModify）
- `damage`：全局公式 + DamageTypeTags/ResultTags/伤害事件 + 元素克制三件套
- `pawn-state`：状态互斥与属性无关但同属 Persist 系
