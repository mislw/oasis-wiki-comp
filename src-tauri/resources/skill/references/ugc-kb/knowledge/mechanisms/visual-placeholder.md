---
source_type: methodology
module: ugc-gameplay/mechanism
title: 表现占位兜底（无模型实体补通用占位球 + PickupWrapper 模型来源链）
---

# 机制：visual-placeholder（表现占位兜底）

> 需求词：没模型 / 看不见 / 占位球 / 拾取物隐形 / PickupWrapper 模型哪来的
> 引用方：item（拾取物）/ scene（场景 Actor）/ monster / interactive-actor。
> 收尾验收纪律（用户定标）：**需求做完，凡"玩家应能看到"的实体无可见表现 → 最后补一个纯表现、无碰撞的通用占位球**。

---

## 一、判定规则（收尾验收必查）

**查什么**：目标实体是否挂了任一"可见表现"——
- StaticMeshComponent / SkeletalMeshComponent 且 mesh 非空；
- 或常驻可见特效（Particle/NS，非一次性爆点）。

**判定（两级， 用户定标）**：
- 有 mesh 组件但 mesh 为空 → **也算无可见表现**，先配它自己的组件（SetStaticMesh / SkeletalMesh 属性）；
- 完全无 mesh 组件且无特效 → 才加占位球组件（§三配方）。
- 骨骼模型同操作：SkeletalMeshComponent 配 SkeletalMesh 资产（属性名 `SkeletalMesh`），与 StaticMesh 同构。

**豁免**：需求本来就要"隐形"（如纯逻辑触发器、隐身机关）→ 显式声明无表现，不补。

**典型中招场景**：
- 物品 `PickupWrapperMesh` 为空（空白物品模板派生最常见）→ 场景拾取物**完全不可见**；
- 纯逻辑 Actor（Lua SpawnActor 的机关/管理器）误放进玩家可达区域。

---

## 二、PickupWrapper 模型来源链（源码确权 ）

`AUGCPickUpWrapperActor::GenerateIndicatorMesh(ItemID)`（引擎源码 UGCPickUpWrapperActor.cpp（源码未随包提供））：

| 通道 | 优先级/场景 | 锚点 |
|------|------------|------|
| ① 实例数据表行 `BattleItemInstance.PickupWrapperMesh` | 有实例数据（词条/分级）时覆盖 | 运行时 `GetPickupWrapperMeshPathV2ByDefineID`（cpp:239） |
| ② 运行时属性重写 `EItemOverrideKey.PickupWrapperMeshPath(10)` | 已注册重写时 | 服务器+客户端双端注册 |
| ③ 物编 CDO `PickupWrapperMesh`（SoftObjectPath） | 默认来源；**模板派生自带**（急救包模板=医疗箱模型等；空白物品模板默认为空） | 编辑器 cpp:263 `UGC_GetPickupWrapperMeshPath` |
| ④ `TransformOffset`（FTransform） | 模型轴心偏移，随上三通道 | cpp:240/264 |

**空值行为（坑）**：`MeshRef` 无效 → `StaticMeshComp->SetStaticMesh(nullptr)`（cpp:278-281）——**拾取物在场景里完全不可见**，无报错、功能正常（能拾取、能进包），只有"看不见"这一个问题。PIE 功能断言测不出来，必须目测/专项检查。

**结构事实**：wrapper 的 `StaticMeshComp` 构造即 `NoCollision`（cpp:295-300）——**拾取碰撞由 wrapper 自身的 overlap 组件承担，模型从来就不参与碰撞**。占位球"纯表现无碰撞"与引擎结构天然一致。

## 三、占位球配方（默认球—— 用户定标：默认配置，不是运行时挂组件）

**资产**：引擎自带 `/Engine/BasicShapes/Sphere.Sphere`（直径 100cm，4.18 必有）。

**⭐ PickupWrapper 自带 StaticMeshComp**（`UGCPickUpWrapperActor.cpp:295-300`：`CreateDefaultSubobject<UStaticMeshComponent>("StaticMesh")`，构造即 `NoCollision`）——占位 = **给 mesh 路径一个默认配置**，不需要、也不应该运行时挂组件。

**首选姿势——item_emit 内置兜底（自动）**：拾取物资产的 `PickupWrapperMesh` 未声明且 CDO 实际为空 →
emit 生成的落地脚本自动写默认球（`tools/item_emit.py` §2.6），verify 段回读
`AssetPathName` 并在 `__askq_result.pickup_wrapper_mesh` 报 `visible` 真值。
隐形需求：显式配置 `PickupWrapperMesh='NONE'` 即跳过兜底。

**人工姿势（emit manual 项兜底/独立修配）**——⭐ SoftObjectPath **直写被引擎拒**
（`Complex property 'PickupWrapperMesh' cannot be assigned directly`，实测），必须走 ObjectToolset：

```python
# 脚本内（ue_py，本编辑器构建实测可用）
from toolset_proxy import ToolsetProxy
ToolsetProxy('UGCAskQ.UGCObjectToolset').SetProperties(
  InstancePath=cdo.get_path_name(),
  ValuesJson='{"PickupWrapperMesh": "/Engine/BasicShapes/Sphere.Sphere"}')

# MCP 等价式（⚠️ 参数名是 InstancePath / ValuesJson，不是 instance / values）
# call_toolset("UGCAskQ.UGCObjectToolset", "SetProperties",
#  {"InstancePath": "<CDO 路径>", "ValuesJson": "{\"PickupWrapperMesh\": \"/Engine/BasicShapes/Sphere.Sphere\"}"})
```

> ⭐ 规范单源：`agent-profiles/skills/ugc-basic-editor-ops/knowledge/property-write-toolset.md`（ObjectToolset 优先，含标量）。

**判定姿势（可信校验）**：空 SoftObjectPath 回读**非 None 的空 struct**（`str()` 直读假阳性，实测）
——读 `AssetPathName` / `SubPathString` 判空；`'None'` 字符串视为空。
**BP 组件枚举**：用 `ue.get_blueprint_all_components(bp)`（含继承；返回 4 元组 `[变量名, 组件模板, isNative, 蓝图名]`）
——`cdo.get_components()` 在 BP CDO 上返回空（实测）；再核对父类链（`GeneratedClass.get_super_class()` 迭代）
确认有无原生 mesh 兜底（SupplyBox_BP 实测：父类链 Actor→Object 纯空，SCS 仅 SceneRoot+Sphere 碰撞+ClickActorComp，
无 mesh 组件 → P0-23 二级判定触发）。

**独立 Actor（裸体 actor/交互 actor/机关/怪物）——两级判定（用户定标：有 mesh 组件优先配它自己的，没组件才加组件）**：

① **有 mesh 组件 → 优先配它自己的**（不新增组件，保留原碰撞/挂接/动画配置）：
- `StaticMeshComponent` → `comp.StaticMesh = <StaticMesh 资产或占位球>`；
- `SkeletalMeshComponent` → `comp.SkeletalMesh = <SkeletalMesh 资产>`——**骨骼模型同操作**，只是资产类型与属性名不同（SkeletalMesh 语义=SetSkeletalMesh）；别往骨骼组件硬塞 StaticMesh，反之亦然。
② **完全没 mesh 组件 → 才加占位组件**：`add_actor_component + register_component`，NoCollision。

```python
from unreal_engine.classes import (StaticMesh, StaticMeshComponent,
                  SkeletalMesh, SkeletalMeshComponent)
from unreal_engine.enums import ECollisionEnabled
sphere = ue.load_object(StaticMesh, '/Engine/BasicShapes/Sphere.Sphere')
from toolset_proxy import ToolsetProxy
obj_ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')  # 对象引用一律走 Toolset（见上方规范单源）

# ① 先找已有组件（get_actor_components_by_type——py:guide 权威 API）
sm_comps = actor.get_actor_components_by_type(StaticMeshComponent) or []
sk_comps = actor.get_actor_components_by_type(SkeletalMeshComponent) or []
if sk_comps:                 # 骨骼组件优先（怪物/角色类）
  comp = sk_comps[0]
  if getattr(comp, 'SkeletalMesh', None) is None:
    # ❌ 旧（对象引用直赋被守卫拦）：comp.SkeletalMesh = <合适的 SkeletalMesh 资产>
    obj_ts.SetProperties(InstancePath=comp.get_path_name(),
      ValuesJson='{"SkeletalMesh": "/Game/.../SK_XXX.SK_XXX"}')  # 配它自己的；占位时选人形骨骼模型
elif sm_comps:                # 静态网格组件
  comp = sm_comps[0]
  if getattr(comp, 'StaticMesh', None) is None:
    # ❌ 旧：comp.StaticMesh = <合适模型> or sphere
    obj_ts.SetProperties(InstancePath=comp.get_path_name(),
      ValuesJson='{"StaticMesh": "/Engine/BasicShapes/Sphere.Sphere"}')  # 或换更合适的模型
else:                     # ② 裸体 actor：无组件才加占位
  comp = actor.add_actor_component(StaticMeshComponent, 'PH_Sphere')  # ⭐ 非 add_component（无此方法，实测）
  comp.register_component()
  # ❌ 旧：comp.StaticMesh = sphere
  obj_ts.SetProperties(InstancePath=comp.get_path_name(),
    ValuesJson='{"StaticMesh": "/Engine/BasicShapes/Sphere.Sphere"}')  # 对象引用传 "包路径.对象名"
  comp.SetCollisionEnabled(ECollisionEnabled.NoCollision)
comp.SetWorldScale3D({'X': 0.6, 'Y': 0.6, 'Z': 0.6})
```

**尺寸基准**（球默认直径 100cm，Scale 按目标调）：

| 场景 | Scale | 实际直径 |
|------|-------|---------|
| 物品拾取物（CDO.PickupWrapperMesh 路线） | 配 TransformOffset 或换小模型 | 建议 ≤80cm |
| 场景摆放的拾取球 | 0.5~0.8 | 50~80cm |
| 交互物/机关 | 1.0 | 100cm |
| 大型掉落/空投 | 2.0 | 200cm |

**进阶**（要"好看"而非几何球）：`P_Repository_Sphere_01` 等常驻指示特效见
`knowledge/modules/asset/common-asset-catalog.md` §2.1——特效占位同样守"无碰撞"纪律。

---

## 四、关联

- item 域 P0 自检：`agent-profiles/skills/ugc-workflow-item/knowledge/_lint_checklist.md` #16（拾取类物品 PickupWrapperMesh 为空且未声明隐形 → 阻断）
- 物编字段语义：item 域 `item-schema.md` §一.B（PickupWrapperMesh/TransformOffset/属性重写）
- 表现层现成资产（特效/模型/图标）：`knowledge/modules/asset/common-asset-catalog.md`
