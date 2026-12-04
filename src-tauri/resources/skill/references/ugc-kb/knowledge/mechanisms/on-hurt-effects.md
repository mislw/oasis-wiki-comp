---
source_type: methodology
module: ugc-gameplay/mechanism
title: 受击表现资产（OnHurtEffectsDataAsset 五模块）
---

# 机制：on-hurt-effects（受击表现资产）

> 技能/抛体/Buff/枪械大量地方造伤害，受击表现（特效/音效/震屏/菲涅尔/击退）统一收敛到**受击资产** `OnHurtEffectsDataAsset`（UDataAsset 派生）复用。
>
> ⭐ 写入形态规范单源：agent-profiles/skills/ugc-basic-editor-ops/knowledge/property-write-toolset.md（ObjectToolset 优先，含标量）。

---

## 五模块 + 自定义处理器

| 模块 | 结构体 | 内容 |
|------|--------|------|
| `Particle` | FOnHurtEffect_Particle | `ParticleSystem` / `Scale` / `Offset`(FTransform) |
| `Sound` | FOnHurtEffect_Sound | 受击音效（含**爆头**专属音效） |
| `CameraShake` | FOnHurtEffect_CameraShake | 震屏 |
| `Fresnel` | FOnHurtEffect_Fresnel | 菲涅尔高亮 |
| `HitBack` | FOnHurtEffect_HitBack | 击退参数 |
| `OnHurtEffectHandlerClass` | UClass* | 自定义受击蓝图处理器（可选，特殊表现走这里） |

## 创建/查询/配置

```python
import unreal_engine as ue
root = ue.get_project_root()

# 创建（DataAsset 无需工厂）
asset = ue.create_asset('DA_OnHurt_Default', root + '/Asset/Blueprint/OnHurt',
            ue.find_class('OnHurtEffectsDataAsset'), None)
asset.save_package()

# 查询项目已有受击资产（不加载内存）
for a in ue.find_assets_by_class('OnHurtEffectsDataAsset', root):
  print(a['name'], a['load_path'])
# 短名精确反查
hits = ue.resolve_asset('DA_OnHurt_Default', 'OnHurtEffectsDataAsset')

# 配置（⚠️ 5 模块都是 UStruct：写入走 ObjectToolset 嵌套 JSON，见文首规范单源）
asset = ue.load_object(ue.find_class('OnHurtEffectsDataAsset'), root + '/Asset/Blueprint/OnHurt/DA_OnHurt_Default')
# ❌ 旧（对象引用直赋被 Strict 守卫拦；标量链式直写也不推荐）：
#  asset.Particle.ParticleSystem = ue.load_object(ue.find_class('ParticleSystem'), '/Game/Effects/P_OnHurt_Blood')
#  asset.Particle.Scale = 1.5
from toolset_proxy import ToolsetProxy
obj_ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')
obj_ts.SetProperties(InstancePath=asset.get_path_name(),
  ValuesJson='{"Particle": {"ParticleSystem": "/Game/Effects/P_OnHurt_Blood.P_OnHurt_Blood", "Scale": 1.5}}')
# 对象引用值 = "包路径.对象名"（原 ue.load_object 的 '/Game/Effects/P_OnHurt_Blood' 需补对象名后缀）
asset.save_package()
# 回读校验（Toolset 返回属性名列表 ≠ 写入成功）：
# obj_ts.GetProperties(InstancePath=asset.get_path_name(), PropertyNames='Particle')
```

## 组件层：UOnHurtComponent（运行时触发）

> 大部分角色**自带** `OnHurtComponent`，无需重复添加；受击信息+效果资产传给组件即触发表现。

```lua
-- 触发受击（EffectAsset 传 nil 用组件默认配置的 DefaultEffect）
OnHurtComp:SetOnHurtHitInfo(Info /*FOnHurtHitInfo*/, EffectAsset /*nil=默认*/)

-- 击退（仅 Server 生效）
OnHurtComp:StartHitBack(Direction /*XY=水平速度向量, Z=垂直*/, HitBackParam)
```

**击退前置条件**：受击角色的 `STCharacterMovement` 组件 `CustomMovementManager` 需配置击退运动模式蓝图：
`/Game/Arts_PlayerBluePrints/Character/CustomMovement/SimpleFlying/BP_CustomMovementHitBack.BP_CustomMovementHitBack`

**FOnHurtEffect_HitBack 参数**：`HorizontalSpeed` / `HorizontalFriction`（0=无衰减，越大衰减越快）/ `VerticalSpeed` / `Duration` / `Priority`（**高优先级可替代低优先级击退，反之不行**，默认 0）

> 组件默认效果：组件上配 `DefaultEffect` 资产，外部触发受击未传资产时兜底。编辑器侧属性名以反射为准。
> 注意与 `TakeDamageLogicComp`（伤害管线组件）分工：TakeDamageLogicComp 管**伤害数值管线**，OnHurtComponent 管**受击表现**。

## 挂接点（谁引用受击资产）

| 挂接处 | 字段 |
|--------|------|
| Buff 伤害效果 | `PEBuffDamage.DamageConfig.OnHurtEffectAsset` |
| 部位伤害差异化 | `OnHurtEffectsDataAsset` 按部位配置（见 damage.md §10） |
| 武器/抛体伤害配置 | 各自的伤害配置结构里的受击效果字段 |

## 避坑

| ❌ | ✅ |
|----|----|
| 每个伤害源各写一套受击特效 Lua | 建共享 DA_OnHurt 资产，伤害源统一引用 |
| 用 `/Game/` 路径创建 | `ue.get_project_root()` 前缀 |
| 特殊受击逻辑硬塞五模块 | `OnHurtEffectHandlerClass` 自定义处理器蓝图 |
