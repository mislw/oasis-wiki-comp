# 抛体编辑器操作

> 创建/配置抛体（碰撞/轨迹/EffectList/特效）的 ue_py Python 脚本。
> ⭐ **写入形态规范单源**：`property-write-toolset.md`——本文所有「属性赋值」一律走 ObjectToolset（含标量）；
> 文中保留的直赋写法仅限"独立 struct 值构造"例外，且**必须回读确认**。
> 嵌套 struct / 数组字段名以 `ue_read queries=["schema:<Class>?level=full"]` 输出为准。

---

## 1. 架构概述

技能抛体基于 `APESkillProjectileBase`（派生自 `AUniversalProjectileCore`），采用 **条件(Condition) - 动作(Action) - 轨迹(Path)** 模块化解耦：

| 层 | 类 | 职责 |
|----|-----|------|
| 抛体 | `APESkillProjectileBase` | 条件触发管理 + 弹道路径容器 |
| 轨迹 | `UProjectileMovementPathBase` | 飞行弹道物理逻辑（`MovementPathTemplate`） |
| 动作 | `UProjectileActionEffectBase` | 命中触发业务逻辑（`EffectList` 内） |

---

## 2. 创建抛体

```python
import unreal_engine as ue, json

# API: objed_create_asset('Skill', '抛体', '<模板名>', '<资产名>', '<子目录>')
proj_path = ue.objed_create_asset('Skill', '抛体', '龙头能量波', 'FireBlade', 'CustomSkills')

# 查询可用模板
templates = json.loads(ue.objed_query_templates('Skill', '抛体', '', 50))
```

常用模板：穿透型(`龙头能量波`/`海浪`)、命中型(`毒液`)、爆炸型(`导弹`)、追踪型(`粘弹`)、弹射型(`弹射镖`)、投掷物(`手雷抛体`/`燃烧瓶抛体`)。

---

## 3. 碰撞盒替换（Sphere → Box）

```python
from unreal_engine.classes import Blueprint
from toolset_proxy import ToolsetProxy

bp = ue.load_object(Blueprint, proj_path + '.FireBlade')

# 添加 Box
box_class = ue.find_class('BoxComponent')
ue.add_component_to_blueprint(bp, box_class, 'Box')
ue.compile_blueprint(bp)

# 配置 Box：BoxExtent / BodyInstance 走 ObjectToolset（内置 Struct 用 JSON 对象形态）
ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')
box = ue.get_blueprint_editable_component_template(bp, 'Box')
ts.SetProperties(InstancePath=box.get_path_name(),
 ValuesJson='{"BoxExtent": {"X": 55.0, "Y": 100.0, "Z": 20.0},'
 ' "BodyInstance": {"CollisionProfileName": "Custom",'
 ' "CollisionEnabled": 1, "ObjectType": 30}}')
# 回读验证（setProperties 返回属性名 ≠ 写入成功）：
print(ts.GetProperties(InstancePath=box.get_path_name(), PropertyNames='BoxExtent'))

# 碰撞响应
box.SetCollisionResponseToAllChannels(0) # 全部 Ignore
for ch in [0, 1, 2, 6, 16]: # Static/Dynamic/Pawn/Vehicle/PlayerPawn
 box.SetCollisionResponseToChannel(ch, 2) # Block

# 移除旧 Sphere
ue.remove_component_from_blueprint(bp, 'Sphere')
ue.compile_blueprint(bp)
bp.save_package()
```

> ⚠️ 旧写法 `box.BoxExtent = FVector(...)` / `bi.CollisionEnabled = 1`（分量/链式直赋）已被守卫拦或静默失败——
> 统一改成上面的嵌套 JSON。**字段名以 schema 输出为准**（`BodyInstance` 的子字段名不要凭记忆写）。

---

## 4. 飞行轨迹

### 4.1 修改已有轨迹属性

```python
from toolset_proxy import ToolsetProxy
ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')
cdo = bp.GeneratedClass.get_cdo()

# ✅ 新（推荐）：嵌套 JSON 一次原子写多字段（含 FFloatGetter.Value / bool）
ts.SetProperties(InstancePath=cdo.get_path_name(), ValuesJson=
 '{"MovementPathTemplate": {"MaxPenetrateCount": {"Value": 999},'
 ' "PenetrateImpactInterval": {"Value": 0.2},'
 ' "InitialSpeed": {"Value": 1000.0}, "MaxSpeed": {"Value": 9999.0},'
 ' "ProjectileGravityScale": {"Value": 0.0}, "bRotationFollowsVelocity": true}}')
# 回读验证
print(ts.GetProperties(InstancePath=cdo.get_path_name(), PropertyNames='MovementPathTemplate'))
```

> ⚠️ 旧写法 `path.MaxPenetrateCount.Value = 999`（链式直赋）已不推荐——统一走上面的嵌套 JSON。
> `FFloatGetter/FIntGetter/FGameMagnitudeWrapper` 的 `Value` 层不能省（写成 `{"InitialSpeed": 1000.0}` 无效）。

### 4.2 替换轨迹类型（`InstancedClass` 一步创建+配置）

```python
# ✅ 新（推荐）：内联创建 instanced 子对象，Toolset 自动挂正确 Outer 链
ts.SetProperties(InstancePath=cdo.get_path_name(), ValuesJson=
 '{"MovementPathTemplate": {'
 ' "InstancedClass": "/Script/ShadowTrackerExtra.ProjectileMovementPath_Penetrate",'
 ' "InstancedValues": {"InitialSpeed": {"Value": 1000.0}}}}')

# ❌ 旧（被守卫拦，且 Outer 错会 'external private object' 崩溃）：
# new_path = ue.new_object(ProjectileMovementPath_Penetrate, cdo, 'PenetratePath')
# cdo.MovementPathTemplate = new_path
```

> 已有实例的嵌套修改（不传 `InstancedClass`，in-place 复用）：
> `'{"MovementPathTemplate": {"InstancedValues": {"InitialSpeed": {"Value": 2000.0}}}}'`
> ⚠️ `InstancedClass` 用 **`/Script/Module.ClassName` 全路径**（裸短名依赖类已加载，易解析失败）。

其他常用轨迹类：`ProjectileMovementPath_Homing`（追踪）、`ProjectileMovementPath_Boomerang`（回旋镖）、`ProjectileMovementPath_BounceTargets`（多目标弹射）。

---

## 5. EffectList 动作（伤害/Buff/粒子/音效等）

### 5.1 修改已有动作（伤害配置）

```python
from toolset_proxy import ToolsetProxy
ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')

for w in cdo.EffectList:
 for e in w.Effects:
 if 'Damage' in e.get_class().get_name():
 # ✅ 动作对象本身有路径——直接以它为 InstancePath，语义最清晰
 ts.SetProperties(InstancePath=e.get_path_name(), ValuesJson=
 '{"bIsEnable": true, "DamageValueWrapper": {"Value": 100.0, "CalculatorType": 0},'
 ' "DamageTypeData": {"CurDamageType": 3}}') # 3 = SkillDamage
```

### 5.2 动态添加新动作（`InstancedClass` 内联创建）

```python
# ✅ 新（推荐）：数组**全量替换**语义——读旧 + 规范化 + 拼新 + 整体写回
# ⚠️ 实测关键区分：
# · **改元素 ✅**：同尺寸「reassign 换类 + 设值」已验证持久（§10.3）
# · **增删元素**：标量数组 ✅ 正常；**EffectList 这种 instanced 元素 ❌**——元素含 FFloatGetter →
# 其 GameAttributeX(FGameAttributeContainer) 是 **ReadOnly struct**，"逐字原样"与"可回写"不可兼得（§10.4）
# → 这类增删需求改用「**尺寸固定 + reassign 换类 + bIsEnable=False 禁用多余项**」或**官方模板派生**
# 详见 property-write-toolset.md §10.3 / §10.4
import json
cur = json.loads(ts.GetProperties(InstancePath=cdo.get_path_name(),
 PropertyNames='EffectList'))
wraps = cur['EffectList'] # 现有 wrapper 列表
# 新元素内联创建（不传 RefPath——ue.new_object 建的对象用 RefPath 挂接保存后会变 None）
wraps[0]['Effects'].append({
 'InstancedClass': '/Script/ShadowTrackerExtra.ProjectileActionEffect_RangeDamage',
 'InstancedValues': {
 'bIsEnable': True,
 'ShapeType': 0, # Sphere
 'ObjectTypes': [2, 7], # Pawn + PlayerPawn
 'Radius': {'Value': 400.0}, # FFloatGetter.Value
 'ExplosionDamageValueWrapper': {'CalculatorType': 0, 'Value': 50.0},
 }})
ts.SetProperties(InstancePath=cdo.get_path_name(),
 ValuesJson=json.dumps({'EffectList': wraps}))
```

> ⚠️ 旧写法（`ue.new_object` + `w.Effects = effs` 整体赋回）已被守卫拦；且 `RefPath` 引用 `new_object` 新建对象
> **保存后重载变 None（静默丢数据）**——新元素一律用 `InstancedClass` + `InstancedValues` 内联创建。
> ⚠️ 一次调用里"既改元素又改尺寸"会被 Toolset 歧义检查拒绝——**分两次写**（先追加元素，再改既有元素）。

### 5.3 TArray vs 嵌套 UStruct 写入规则（统一走 Toolset）

旧体系下两者写法相反（数组要整体赋回、嵌套 struct 要链式直写）——**现在统一走 Toolset JSON，不用再记区别**：

| 成员类型 | 正确写法（新） | 已失效的旧写法 |
|----------|----------|----------|
| `TArray`（如 `Effects`） | `{"Effects": [...]}`（**全量替换**：读旧 + 规范化 + 拼新 + 整体写回）；⚠️ **改既有元素 ✅ / 增删元素 ❌**（见 §5.2 实测注） | `w.Effects = effs`（被守卫拦）/ `w.Effects.append(x)` 不赋回（静默 no-op） |
| 嵌套 `UStruct`（如 `Radius`、`ValueWrapper`） | `{"Radius": {"Value": 400.0}}`（嵌套 JSON） | `act.Radius.Value = 400.0`（Strict 下被拦）/ 整体替换 `r.Value=400; act.Radius=r`（静默 no-op） |
| 单个 UObject 引用字段 | `{"F": "/Game/.../X.X"}`（全路径字符串） | `obj.F = ue.load_object(...)`（被拦） |
| 类引用字段 | `{"F": "/<Proj>/.../BP_X.BP_X_C"}`（`.ClassName_C`） | `obj.F = bp.get_property('GeneratedClass')`（被拦） |

```python
# ✅ 新：一次调用写多个嵌套 struct 字段（原子提交）
ts.SetProperties(InstancePath=act.get_path_name(), ValuesJson=
 '{"Radius": {"Value": 400.0}, "ExplosionDamageValueWrapper": {"Value": 50.0}}')

# ❌ 旧（已失效）
act.Radius.Value = 400.0 # Strict 下嵌套 struct 直赋被拦
r = act.Radius; r.Value = 400.0; act.Radius = r # 整体替换 = 静默 no-op
effs = w.Effects; effs.append(act); w.Effects = effs # 快照赋回写法已废弃
```

> ⭐ 唯一保留的直写例外：**独立 struct 值构造**（先 `ue.UScriptStruct(ue.find_struct('X'))` 再 `set_field`，无宿主对象路径可寻址）。

---

## 6. 粒子特效

| 位置 | 属性 | 用途 |
|------|------|------|
| ParticleSystem 组件 | `.Template` | 飞行特效（拖尾） |
| EffectList ParticleAction | `.ParticleTemplate` | 命中特效（爆炸） |

```python
# ✅ 新：资产引用传「包路径.对象名」全路径字符串（先用 resolve_asset 拿 load_path）
fly_ps_path = ue.resolve_asset(fly_name, 'ParticleSystem')[0]['load_path'] # 形如 /Game/....P_Fire_01
hit_ps_path = ue.resolve_asset(hit_name, 'ParticleSystem')[0]['load_path']

# 飞行特效（组件模板上的资产引用 → Toolset，InstancePath 指到 ComponentTemplate）
pcomp = ue.get_blueprint_editable_component_template(bp, 'ParticleSystem')
ts.SetProperties(InstancePath=pcomp.get_path_name(),
 ValuesJson=json.dumps({'Template': fly_ps_path}))

# 命中特效
for w in cdo.EffectList:
 for e in w.Effects:
 if 'Particle' in e.get_class().get_name():
 # ⚠️ 字段是 ParticleTemplate 不是 Template
 ts.SetProperties(InstancePath=e.get_path_name(),
 ValuesJson=json.dumps({'bIsHardReference': True,
 'ParticleTemplate': hit_ps_path}))
```

---

## 7. 基础属性

```python
# ✅ 标量也统一走 Toolset（一次原子写多字段 + 可回读）
ts.SetProperties(InstancePath=cdo.get_path_name(), ValuesJson=
 '{"MaxDistance": 800.0, "MaxLifeTime": 2.0, "bNeedIgnoreOwner": true}')
# 回读
print(ts.GetProperties(InstancePath=cdo.get_path_name(),
 PropertyNames='MaxDistance,MaxLifeTime,bNeedIgnoreOwner'))
```

> 标量直赋（`cdo.MaxDistance = 800.0`）守卫仍放行，但新文档统一教 Toolset 写法（统一心智 + 校验 + 失败明细）。

---

## 8. 可用 EffectList 动作类

| 类 | 说明 |
|----|------|
| `ProjectileActionEffect_Damage` | 单体伤害 |
| `ProjectileActionEffect_RangeDamage` | 范围伤害 |
| `ProjectileActionEffect_Particle` | 粒子 |
| `ProjectileActionEffect_Audio` | 音效 |
| `ProjectileActionEffect_Buff` | 挂 Buff |
| `ProjectileActionEffect_Knockback` | 击退 |
| `ProjectileActionEffect_Destroy` | 销毁 |
| `ProjectileActionEffect_SpawnMagicField` | 生成法术场 |

---

## 9. EventCondition 枚举

| 值 | 说明 |
|----|------|
| 0 | ApplyOnImpact（命中时） |
| 4 | **ApplyOnHitPawn（击中 Pawn，最常用）** |
| 5 | ApplyContinueAlive（存活期间持续） |
| 10 | ApplyOnCompletePenetrate（穿透完成） |
| 11 | ApplyOnLaunch（发射时） |

---

## 10. 防御性编程

### 10.1 Instanced 创建三条铁律（2026 迁移后）

- **内联创建优先**：`{"InstancedClass": "/Script/Module.ClassName", "InstancedValues": {...}}`——Toolset 自动挂正确 Outer 链，不用自己 `ue.new_object`。
- **⛔ 禁用 `RefPath` 挂 `new_object` 新建对象**：保存后重载变 **None（静默丢数据）**——新元素一律内联创建。
- **全量替换语义**：改嵌套 struct 内的 TArray（如 `Effects`），必须读出完整数组 → 拼新 → 整体写回；一次调用里"既改元素又改尺寸"会被歧义检查拒绝，**分两次写**。
- **保留例外**：独立 struct 值构造（无宿主路径）仍用 `ue.UScriptStruct(...)` + `set_field`——这是唯一保留直写的场景。
- **判据是回读**：`setProperties` 返回属性名列表 ≠ 写入成功——必须 `GetProperties` 回读（"写不动"只在回读证实后按个案例外处理，见 `property-write-toolset.md §5.4`）。

### 10.2 抛体与默认子弹并存

开启 `bEnableUniversalProjectile = True` 后可能同时发射自定义抛体和默认步枪子弹。

**原因**：枪械蓝图 `ShootWeaponEntity` 组件上的 `BulletTemplate` 仍引用默认子弹。

**修复**：

```python
tmpl = ue.get_blueprint_editable_component_template(gun_bp, 'ShootWeaponEntity')
# ✅ 清空对象引用走 ObjectToolset（直赋 null 在 Strict 下同属"对象引用赋值"被拦）
ts.SetProperties(InstancePath=tmpl.get_path_name(), ValuesJson='{"BulletTemplate": null}')
ue.compile_blueprint(gun_bp)
gun_bp.save_package()
# 回读确认已清空
print(ts.GetProperties(InstancePath=tmpl.get_path_name(), PropertyNames='BulletTemplate'))
```

### 10.3 CDO 反射探索可用类（备选探索方式）

```python
from unreal_engine.classes import ProjectileActionEffect_RangeDamage

# 获取 CDO 并打印所有可编辑属性
cdo = ue.get_cdo(ProjectileActionEffect_RangeDamage)
ue.log(f"All properties: {cdo.properties()}")
```

> 对于新增的 C++ 原生轨迹/动作类，可用 `ue.find_class` / `ue.all_classes()` 动态探索，避免硬编码过期的类名列表。
