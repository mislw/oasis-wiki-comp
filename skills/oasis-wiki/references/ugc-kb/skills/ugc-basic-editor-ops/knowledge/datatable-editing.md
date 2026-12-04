# 数据表编辑器操作

> 数据表（DataTable）创建/行操作/嵌套结构体的 ue_py Python 脚本。

---

## 创建数据表

```python
import unreal_engine as ue

# ⚠️ 时序铁律：必须先打开表格编辑器再 create
# 原因：objed_create_asset 依赖 DataTable 资产 handler 注册，而注册只发生在
# 打开表格编辑器窗口/打开某个 DataTable 资产时（物编模块 Init 不注册）。
# 查询模板（objed_query_templates）直接读 Settings 不依赖 handler——查询可用 ≠ 创建可用。
ue.objed_open_editor('DataTable')

# 查询模板
templates = ue.objed_query_templates('DataTable', '功能表格', '掉落', 3)

# 创建（⚠️ 返回值 = 完整资产路径；实际落盘 Asset/Data/Table/，不是 /Asset/DataTable/）
result = ue.objed_create_asset('DataTable', '功能表格', '掉落表', 'TestDropTable')
# 加载用返回路径：ue.load_object(DataTable, result)
```

4 个 asset_type：`内置表格`（引擎表）/ `自定义表格`（自定义列空表格）/ `功能表格`（预定义结构 9 模板）/ `模板功能表格`。

> ⚠️ **保存纪律（实测）**：objed 会话内创建的表 `save_package()` 报 "no file mapped to UPackage"
> 且**不落盘**（磁盘无 .uasset），会话结束/GC 后即消失——须走 `ue.objed_save_asset(path)` 或物编编辑器保存。
> 实测旁证：会话内行操作（add/modify/remove + save_package）全部"成功"，磁盘上却无表文件。

---

## 加载/查询/添加行

```python
from unreal_engine.classes import DataTable

root = ue.get_project_root()
dt = ue.load_object(DataTable, root + '/Asset/DataTable/TestDropTable')

# 行操作全家桶（均为 dt 实例方法，不是 ue 全局函数）：
rs = dt.data_table_get_row_struct() # 行结构体类型（UserDefinedStruct/UClass 的 struct）
row = dt.data_table_empty_row() # 空行（全字段默认值）——加行唯一入口
dt.data_table_add_row('9002', row) # (row_name, row_struct)；⚠️ 不是 ue.data_table_add_row(dt, ...)
dt.data_table_modify_row('9002', 'HP', 800.0) # 直接改原始行字段
dt.data_table_remove_row('9002') / dt.data_table_rename_row(...)
data = dt.data_table_as_dict() # {行名: 行结构体}
row2 = dt.data_table_find_row('9002') # 返回拷贝，改它不回写
rows = dt.data_table_get_all_rows()
dt.save_package()
```

⚠️ **RowName 机制**：官方 C++ 表（行结构继承 `TableRowBase`）`data_table_add_row` 的 row_name 参数**被忽略**，RowName = 行结构体**第一个字段**（常见即 ID 列——行名实际被 ItemID 覆盖，按 row_name 查行要用 ID 值）；自定义表格（空表格模板）RowName 正常。

⚠️ `properties()` 是 UObject 方法——**行结构体（UScriptStruct）上没有**，查行字段用 `ue_read queries=["schema:<StructName>?level=full"]`。

### 创建行（必须是 UScriptStruct 实例，不能用 Python dict）

> ⭐ **本段是"独立 struct 值构造"保留直写例外**（`property-write-toolset.md §5.1`）——行结构体尚无宿主对象路径，
> ObjectToolset 无法寻址，故仍用 `UScriptStruct` + `set_field`。**不要**把这里的手法学到别处去。

```python
row = dt.data_table_empty_row() # ✅ 推荐入口
# 或：row_struct = dt.data_table_get_row_struct(); row = ue.UScriptStruct(row_struct)
row.set_field('ID', 1001) # ⭐ 赋值统一用 set_field（不走 __setattr__、不被守卫拦）
row.set_field('HP', 800.0)

# 嵌套结构体：同样走 set_field（避免 setattr 假成功）
sub_struct = ue.find_struct('UGCDropItemData')
item = sub_struct()
item.set_field('ItemID', 2001)
item.set_field('Count', 5)
row.set_field('DropItemInfo', [item])
```

## 自定义表格（自定义 int/float/string 列）

用「自定义表格 → 空表格」模板创建后，行结构体是 `UGCTemplateRowStruct_<表名>`（UserDefinedStruct，自带占位字段），用 struct API 动态加列：

```python
dt = ue.load_object(DataTable, root + '/Asset/Data/Table/Customized/TestCustomTable')
row_struct = dt.data_table_get_row_struct()

desc_struct = ue.find_struct('UGCStructVariableDescription')
def make_desc(name, category):
 d = desc_struct()
 d.VarName = name # FName 变量名
 d.FriendlyName = name # 显示名
 d.Category = category # ⭐ 类型字段是 Category（'int'/'float'/'string'）——不是 PinValueType
 return d

row_struct.struct_add_variable(make_desc('MonsterID', 'int')) # 返回新变量 FGuid
row_struct.struct_add_variable(make_desc('HP', 'float'))
row_struct.save_package() # [!] 结构体资产必须先保存，列定义才持久化

# 然后走上面标准流程：empty_row → set_field → add_row
```

其它 struct 变量 API（均为 row_struct 对象方法）：`struct_get_variables()` / `struct_remove_variable()` / `struct_move_variable_up/down/above/below`。

## Lua 运行时读表

```lua
-- ⭐ 正确 API 是 UGCGameSystem（UGCDataTableSystem 是 nil）
local path = UGCGameSystem.GetUGCResourcesFullPath('Asset/Data/Table/DT_Xxx')
local DataTable = UE.LoadObject(path)
local RowData = UGCGameSystem.GetDataTableDataByRowName(DataTable, '9002')
local Count = UGCGameSystem.GetDataTableRowCount(DataTable)
-- RowData.ID / RowData.HP ...
```

| API | 签名 |
|-----|------|
| `GetDataTableData` | `(DataTable) -> table` 全部行 |
| `GetDataTableDataByRowName` | `(DataTable, RowName) -> row` |
| `GetDataTableRowCount` | `(DataTable) -> int` |

## 能力边界（实测）

1. **自定义表正解 = 「空表格」模板**（RowName 正常）。
2. ❌ `create_asset + UGCStructureFactory` 自建 UserDefinedStruct 作 RowStruct → 不继承 TableRowBase，RowName 读到垃圾内存，无法按 ID 查行。
3. ❌ 不先 `objed_open_editor` 直接 create → `RuntimeError: Cannot get asset handler for DataTable/...`。

---

## 避坑

| ❌ | ✅ | 原因 |
|----|----|----|
| `ue.data_table_as_dict(dt)` | `dt.data_table_as_dict()` | 是 dt 的实例方法 |
| 传 Python dict 作为行 | `dt.RowStruct()` 创建实例 | 必须是 UScriptStruct |
| 嵌套字段赋 dict | `ue.find_struct('Name')()` 实例化 | 必须是引擎结构体 |
| 路径用 `/Game/` | `ue.get_project_root()` + 相对路径 | UGC 项目路径不同 |
| 行/嵌套 struct 用 `setattr` 赋值 | `set_field` | setattr 对非法字段**静默无效**（假成功）；`set_field` 会报错 |
| 给**表外的 UObject**（蓝图 CDO / 组件模板）配属性 | ObjectToolset `SetProperties` | 表内 schema 无宿主路径走本例外；表外一律 Toolset（`property-write-toolset.md`） |
