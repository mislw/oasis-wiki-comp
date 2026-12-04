# 工厂创建非物编资产（Enum / Curve / UserDefinedStruct / DataAsset）

> 物编资产（技能/物品/怪物/Buff/抛体/法术场）走 `objed_create_asset`（见 `./pitfalls.md` §D 参数表）；**本文档管非物编通用资产**：UserDefinedEnum、CurveFloat、UserDefinedStruct、DataAsset、Material、Texture2D 等。

---

## 核心 API

> ⛔ **定论（2026-12-04 修正）：Python 通道创建工厂类资产不可用，创建改走 MCP AssetToolset。**
> `create_asset` 第 4 参传 `None`（自动补 Factory）已被现行构建禁用；显式构造 Factory
> （`ue.new_object(ue.find_class('UGCEnumFactory'))`，单参）**必然触发引擎断言**
> `GIsEditor || bCreatingCDO || !CLASS_Abstract`（UObjectGlobals.cpp:3456）→ **UGCEditor 直接崩溃**
> （Assert 弹窗确认 = appError 退出进程，无法跳过；多参/None Outer 形式同样断言）。
> ⇒ 非物编工厂资产（Enum/Curve/UserDefinedStruct/DataAsset/Material/Texture2D）**用 MCP
> `UGCAskQ.UGCAskQAssetToolset.CreateAssetWithFactory` 创建**（C++ 侧建 Factory，不经过 Python，
> 失败自动清理空包、可同名重试；已实测 `DescribeAssetFactory('UGCEnumFactory')` 返回 UserDefinedEnum）。
> Python 侧只做查询（find_assets_by_class / load_object）与删除（delete_object(obj,True) 实测可用）。
> （服务端 create_asset 报错文案中建议的 `new_object(find_class(...))` 姿势本身即触发断言——勿信。）

| API | 签名 | 说明 |
|-----|------|------|
| `AssetToolset.CreateAssetWithFactory` | `call_toolset("UGCAskQ.UGCAskQAssetToolset", ...)`，参数 `{FolderPath, AssetName, FactoryName, FactoryPropsJson}` | ✅ **创建工厂资产的唯一可用路线**（C++ 侧建 Factory；失败自清空包、可同名重试） |
| `ue.create_asset` | `(asset_name, package_path, uclass, factory)` **4 个位置参数** | ⛔ Python 工厂资产创建通道**不可用**（见上）。禁 keyword（报 "takes no keyword arguments"） |
| `factory.factory_create_new` | `(full_path)` → UObject | Factory 实例方法——但 Factory 实例无法经 Python 构造（断言崩溃），**不可达** |
| `ue.delete_object` | `(obj, True)` | force=True 强制删除+清理；比 `delete_asset` 可靠（实测可用） |
| `ue.find_assets_by_class` | `(class_name, root)` → list[dict] | AssetRegistry 元数据查询（不 LoadObject），实测可用 |

## 常用 Factory → UClass 映射

| Factory 类 | 资产类型 | Python import |
|-----------|---------|---------------|
| `UGCEnumFactory` | UserDefinedEnum | `from unreal_engine.classes import UserDefinedEnum` |
| `UGCDataTableFactory` | DataTable | `DataTable` |
| `UGCCurveFloatFactory` | CurveFloat | `CurveFloat` |
| `UGCStructureFactory` | UserDefinedStruct | `UserDefinedStruct` |
| `UGCDataAssetFactory` | DataAsset | `DataAsset` |
| `UGCMaterialFactoryNew` | Material | `Material` |
| `UGCTexture2DFactoryNew` | Texture2D | `Texture2D` |
| `UGCAnimSequenceFactory` | AnimSequence | `AnimSequence` |
| `UGCParticleSystemFactoryNew` | ParticleSystem | `ParticleSystem` |

> 未知类型两步查：`ue_read queries=["subclasses:UGCFactory"]` 列全部（82 个）→ `queries=["schema:<FactoryName>"]` 看 SupportedClass。

## 标准流程

```python
# 创建：走 MCP AssetToolset（不要用 ue_py 构造 Factory——会崩编辑器，见上）
# 步骤 1：查可创建类型（必要时）
#   call_toolset("UGCAskQ.UGCAskQAssetToolset", "ListCreatableAssetTypes", {"Filter": "Enum"})
# 步骤 2：看工厂 schema（可选）
#   call_toolset("UGCAskQ.UGCAskQAssetToolset", "DescribeAssetFactory", {"FactoryName": "UGCEnumFactory"})
# 步骤 3：创建
#   call_toolset("UGCAskQ.UGCAskQAssetToolset", "CreateAssetWithFactory", {
#     "FolderPath": "/Game/UGC/.../Asset", "AssetName": "MyEnum",
#     "FactoryName": "UGCEnumFactory", "FactoryPropsJson": "{}"})
# 返回 RefPath；失败自动清理空包，可同名重试。

# Python 侧仅查询（元数据，不加载）
for a in ue.find_assets_by_class('UserDefinedEnum', root):
 print(a['name'], a['load_path'])

# 删除
obj = ue.load_object(UserDefinedEnum, root + '/Asset/MyEnum')
ue.delete_object(obj, True) # ✅ 不用 delete_asset（对 Enum 不可靠）
```

## UserDefinedEnum 条目增删改

```python
enum = ue.load_object(UserDefinedEnum, root + '/Asset/MyEnum')

new_idx = enum.enum_add_enumerator() # 加条目（自动命名，返回 index）→ save_package
enum.enum_rename_enumerator(new_idx, 'MyName') # 改名 → save_package
enum.enum_remove_enumerator(0) # 删条目 → save_package

enum.enum_names() # 内部名
enum.enum_values() # 整数值
enum.enum_user_defined_names() # 显示名
enum.EnumDescription # 描述属性读写
```

## 关键约束

| 约束 | 说明 |
|------|------|
| **4 个位置参数（仅 Python 路线）** | `create_asset` 禁 keyword（实测报 "takes no keyword arguments"）；Python 路线整体不用于创建，走 AssetToolset |
| asset_name 不含 `/` | 短名；package_path 是目录 |
| UGC 路径 | 必须 `root + '/Asset/'` 下；`/Game/` 被拒 |
| **⛔ UserDefinedEnum 禁 `dir()`** | 枚举的 getattr 会拦截属性名查枚举值，`dir()` 触发崩溃——只用 `enum_*` 方法 |
| **⛔ 不要用 Python 构造 Factory** | 单参 `ue.new_object(ue.find_class('X'))` 与多参形式均触发断言崩溃（pitfalls.md E17）；创建走 `CreateAssetWithFactory` |
| 创建后确认保存 | `CreateAssetWithFactory` 返回后确认资产未 dirty，必要时 `SaveAllDirty` |

## 常见错误

| 错误 | 原因 | 解决 |
|------|------|------|
| `takes exactly 4 arguments` | 用了 keyword | 4 位置参数 |
| `argument is not a UUGCFactory` | Python 路线第 4 参不是 Factory | 不要走 Python；用 `CreateAssetWithFactory` |
| `unknown enum name` / 崩溃 | `dir()` 或随意 getattr | 仅 `enum_*` 方法 |
| 删除后资产仍在 | `delete_asset` 不可靠 | `delete_object(obj, True)` |
