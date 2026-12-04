---
source_type: skill-knowledge
module: ugc-editor/assets-editor
title: 资产编辑器（材质/特效/音频）AI 操作全集
---

# 资产编辑器（材质/特效/音频）AI 操作全集

> 归并自 11 篇官方 AI 指南（创建材质/建筑/物件/植被/特殊/UI 材质 6 篇 + 特效编辑器 4 篇 + 音频编辑器 1 篇），全部带"已实测"标注。
> ⭐ 通用路径约定：wiki 示意 `/Game/` 前缀，实际执行用 `ue.get_project_root()`（如 `/Template_SysNullMap`）拼资产路径。
> ⭐ 资产操作较重：**批量一次不超过 3 个**。

## 一、材质（6 篇归并）

### 1.1 通用流程（创建材质_AI_Guide，全系列共用前置）
1. **AI 不改母材质**（`美术资源/材质/UGC通用材质` 下的 UGC 通用母材质）。标准做法：创建材质实例 MIC（`MaterialInstanceConstant`）→ 设 `Parent` → 覆写参数。
   ⚠️ `Parent` 是**对象引用**，直赋 `mic.Parent = base_mat` 被守卫拦——走 ObjectToolset：
   ```python
   from toolset_proxy import ToolsetProxy
   ToolsetProxy('UGCAskQ.UGCObjectToolset').SetProperties(
       InstancePath=mic.get_path_name(), ValuesJson=json.dumps({'Parent': base_mat_path}))  # "/Game/.../M_Base.M_Base"
   ```
2. 创建 MIC **必须用专用工厂**（factory 传 None 报错）：
```python
factory = ue.new_object(ue.find_class('UGCMaterialInstanceConstantFactoryNew'))
mic = ue.create_asset('MI_MyHouse', ue.get_project_root() + '/Asset/Material',
                      ue.find_class('MaterialInstanceConstant'), factory)
```
3. **母材质路径禁止凭资产名猜**（磁盘路径≠显示路径）：先 `ue.resolve_asset('母材质短名')` 拿 `load_path`（如植被母材质实际在 `/Game/Arts_Scenes/Materials/_BaseMaterials/`）再 `load_object`。
4. 参数写入四件套：
```python
mic.set_material_texture_parameter('BaseColor', tex)      # Texture2D
mic.set_material_scalar_parameter('NormalStrength', 1.5)  # float
mic.set_material_vector_parameter('Tint1', color)         # FLinearColor（UScriptStruct find_struct('LinearColor')）
mic.set_material_static_switch_parameter('Wind', True)    # 静态开关，改后需重编译
mic.save_package()
```
5. 参数名**大小写敏感且必须母材质已暴露**（如 'Fresnel Depth Power' 带空格名）。先打印现有覆写确认——数组元素是 UScriptStruct，读字段用 `getattr(p.ParameterName)`（无 get_property）：
```python
for p in mic.get_property('ScalarParameterValues'): print(str(p.ParameterName))
# VectorParameterValues / TextureParameterValues 同理
```

### 1.2 各族母材质参数表（速查）

| 族 | 关键参数 |
|----|---------|
| **建筑** | 贴图 `BaseColor`/`MetallicEmissiveAO`(R金属G自发光B_AO)/`NormalRoughness`(法线XY+粗糙度G)；标量 `NormalStrength`/`RoughnessMultiplier`/`AOIntensity`；烘焙 `IdeaBakeMap`+`LocalLight`（需静态光照烘焙才配） |
| **物件** | 贴图 `Albedo`/`Normal`/`RoughnessMetalicAoEmissive`；标量 `RoughnessMultiplier`；向量 `Tint1`。**不支持光照贴图**（动态物件/交互物适用）；变体：双面 / Spline（样条线道路） |
| **植被** | `Albedo`+`BaseColorTint`（四季换色）+ `SSSIntensity`/`SSSSaturation`（透光）。顶点动画（风吹摇摆）需模型有**顶点色权重**：`WindDistance`/`WindIntensity`/`WindScale`/`WindSpeed`。公告板变体=远景始终面向相机，参数同基础 |
| **特殊（溶解/流动）** | `Albedo`/`EmissiveTint`(溶解边缘发光)/`Flowmap`+`FlowSpeed`/`FlowDistance`（流向图变形）/`ScrollU`/`ScrollV`(UV 滚动流动)/`OffsetU`/`OffsetV`(静态偏移)/`UVWorldTiling`。wiki 标"不需要"的参数是母材质保留项，仍可写 |
| **UI（翻页书/序列帧）** | `X`/`Y`(分割列行)、`Switch(0-1)`(0=自动播放/1=手动)、`AutoSpeed`、`FrameNumber`(0~X×Y-1)、`Color`(叠加)、`Tint`(0全彩/1去色)。进度条母材质参数以打印法确认 |

## 二、特效编辑器（4 篇归并）

### 2.1 概念与创建（特效编辑器简介）
- 特效=ParticleSystem（特效系统），由**发射器**组装；5 类发射器：Sprite 精灵/Burst 爆发/Ribbon 拖尾/Beam 射线/Mesh 网格。
- 代码访问路径（已实测）：`ParticleSystem → Emitters[] → LODLevels[] → Modules[]`；模块类名可能带 `_Seeded` 变体后缀——**find_module 按前缀匹配**。
- 创建走物编模板 API：`ue.objed_query_editor_types()` → `ue.objed_query_asset_types('Asset')` → `ue.objed_query_templates('Asset', '特效', '火焰,爆炸', 5)` → `ue.objed_create_asset('Asset','特效','火焰','PS_Fire','AITest')`。
- ⚠️ **sub_dir 不支持中文**（官方文档说支持，实测报"项目名称不能包含中文字符"）；创建前必须先查询真实模板名**禁止脑补**；**发射器新增/删除/排序无 API**——GUI 专属，AI 应提示用户手工或"基于含目标发射器类型的模板重建+代码改参"。

### 2.2 系统级/发射器级参数（基本概念与操作，schema 已验证）
- 系统：`WarmupTime`（预热开局满粒子）/`bAutoDeactivate`/`SecondsBeforeInactive`/`Delay`/`bUseFixedRelativeBoundingBox`（EditCondition 两段式：**先写 bool**）/`CustomCullDistance`（需先 `bUseCustomCullDistance=True`）。
- 发射器：`EmitterName`（重命名）/`InitialAllocationCount`/`DetailMode`(0Low/1Med/2High)/`SignificanceLevel`/`bDisableWhenInsignficant`。
- 工具栏保存=`save_package()`；重新开始模拟/撤销/缩略图等无 API。

### 2.3 模块读写（粒子模块介绍两篇）

**通用写法（ObjectToolset 迁移版）**：
- 值属性类型是 UScriptStruct（RawDistributionFloat/Vector）。**写**一律走 ObjectToolset 嵌套 JSON；**读**仍用 `getattr` 逐字段（UScriptStruct 无 `properties()`）。
- 起始=MinValue/MinValueVec，结束=MaxValue/MaxValueVec；常数=Min=Max；随机=Min~Max；OverLife 类=开始 Min 结束 Max。
- ✅ **新（推荐）**：嵌套 struct 用嵌套 JSON 一次写多字段，原子提交——
  ```python
  ts.SetProperties(InstancePath=mod.get_path_name(),          # mod = 模块对象（有路径才能寻址）
      ValuesJson='{"Lifetime": {"MinValue": 0.2, "MaxValue": 0.4}}')
  ps.save_package()
  ```
- ⛔ 旧写法（**被守卫拦/已失效**）：`life.Lifetime.MinValue = 0.2`（嵌套路径直写）、
  `r = life.Lifetime; r.MinValue = 0.2; life.Lifetime = r`（副本不写回 = 白改）。
- ⚠️ **模块对象无稳定路径时**（transient 模块）ObjectToolset 无法寻址——此时按**已登记例外**保留
  `getattr` 嵌套路径写入 + `save_package()`（save+reload 读回一致才算成功），并在交付说明里注明是例外。
- 打印 struct 本体只看到 `{'struct':..., 'size':...}` 看不到字段值——逐字段 getattr。

**模块速查**：
| 模块 | 关键字段 |
|------|---------|
| Spawn（基础设置） | `Rate`（每秒发射数）/`BurstList[]`(Time/Count)/持续时间=Required.`EmitterDuration` |
| Required（材质/UV） | `Material`(UMaterialInterface)/`SubImages_Horizontal`/`_Vertical`/`InterpolationMethod`(0None/1Linear/2Linear_Blend/3Random/4Random_Blend) |
| Color / ColorOverLife | `StartColor.MinValueVec`+`StartAlpha.MinValue`；OverLife=ColorOverLife/AlphaOverLife（代码只支持两段式，GUI 多标签曲线无 API） |
| Lifetime（每层必需） | `Lifetime.MinValue/MaxValue`（没有它粒子永存） |
| Location / 球体 / 圆柱 | `StartLocation`(点/盒)；Sphere：`StartRadius`/`SurfaceOnly`/`Velocity`/`VelocityScale`/六轴向开关；Cylinder：+`StartHeight`/`HeightAxis`(0X/1Y/2Z)/`RadialVelocity` |
| Velocity / Acceleration / Drag | `Velocity.MinValueVec/MaxValueVec`（Z 轴向 ±V）；`Acceleration`；`DragCoefficient`（速度倍数阻力） |
| Size / SizeOverLife / SizeBySpeed | `StartSize.MinValueVec`(正方形取 X)；表现与 Required.`ScreenAlignment` 对齐方式有关 |
| Rotation / RotationRate | 弧度制，常数=Min=Max |
| SubUV | 先配 Required 分割，本体 `SubImageIndex` 随生命 |
| CameraOffset | 防穿模（Z 正偏移）/UI 元素粘屏 |

## 三、音频编辑器（1 篇）

- **UGC 音频资产真实类型 = `AkAudioEvent`**（Wwise 事件，root `/Asset/WwiseEvent`），不是 SoundWave。类型：2D（半径 0）/3D（设 MaxAttenuationRadius）/BGM（2D+`IsInfinite=True`）。
- 查询：`ue.find_assets_by_class('AkAudioEvent', '<项目>/Asset')`（最多 500 条，始终传项目路径）；`ue.search_game_assets('门', max_results=10, class_filter='AkAudioEvent')`。
- 创建：`ue.objed_query_templates('Asset','音频','门,door',5)` → `ue.objed_create_asset('Asset','音频','Play_Door_Open','My_DoorOpen','AITest')`（sub_dir 同样禁中文）。`ue.duplicate_asset` **不能复制 /Game/ 模板资产**——模板复制必须走 objed_create_asset。
- 可写参数（反射+save_package+reload 回读验证）：`MaxAttenuationRadius`(float)/`IsInfinite`(bool)/`IsBFLoop`(bool)。只读：`MinimumDuration`/`MaximumDuration`（-1=无限）。
- **GUI 专属无 API 清单**（AI 遇到应提示用户手动）：导入本地音频文件（ue.import_asset 产 SoundWave 与 Wwise 管线不互通）/音量/音高/裁剪/渐入渐出/中断事件/改变音量/模板试听波形图。

## 四、AI 行为铁律

1. 母材质只读；一切改动进 MIC 实例（Parent + 覆写）。
2. 路径三查：`get_project_root()` 拼前缀 → `resolve_asset`/`search_game_assets` 拿真实 load_path → 再 load_object。禁止凭资产名猜 /Game/ 路径。
3. ⭐ **属性赋值一律优先 ObjectToolset `SetProperties`**（含标量）——`Parent`/对象引用、粒子模块嵌套 struct 字段全部走嵌套 JSON；
   读取侧仍可用 `getattr`（UScriptStruct 无 `properties()`/`get_property`）。
   规范单源：`property-write-toolset.md`。例外的只有"模块对象无稳定路径"这一种（见 §2.3）。
4. 模板名/sub_dir/asset_type 先 `objed_query_*` 查真值再创建，禁止脑补；sub_dir 纯英文字母数字下划线。
5. 资产创建批量 ≤3 个/次；创建+改参+save 后**reload 回读验证**才算完成（⛔ `setProperties` 返回属性名 ≠ 写入成功）。
6. 发射器增删排序、音频导入、音量音高、天气表现预览等 GUI 专属能力 → 明确提示用户手工操作，不硬编 API。
