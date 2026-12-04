---
source_type: methodology
module: ugc-gameplay/mechanism
title: 数据表机制（运行时查询/RowName 铁律/建表避坑/表驱动刷怪）
---

# 机制：datatable
> 需求词：配置表 / 数值表 / 建表 / 改表 / 读表 / 批量量产

> 引用方：物品/怪物/技能。解决"数据表怎么用"的问题。
> Python 操作代码见 `ugc-basic-editor-ops/knowledge/datatable-editing.md`。

---

## 概念

DataTable 是 UE 的行式数据表，每行一个 UScriptStruct 实例。UGC 中用于物品配置、掉落表、等级表等。

---

## 运行时查询（Lua 侧）

> ⭐ 实测 ：正确 API 是 `UGCGameSystem`，**`UGCDataTableSystem` 是 nil**（旧文档误导，勿用）。

```lua
local TablePath = UGCGameSystem.GetUGCResourcesFullPath('Asset/Data/Table/DT_Xxx')
local DataTable = UE.LoadObject(TablePath)
local RowData  = UGCGameSystem.GetDataTableDataByRowName(DataTable, '9002')
```

| 操作 | API |
|------|-----|
| 拿表路径 | `UGCGameSystem.GetUGCResourcesFullPath('Asset/Data/Table/X')` |
| 加载表对象 | `UE.LoadObject(TablePath)` |
| 读全部行 | `UGCGameSystem.GetDataTableData(DataTable)` |
| 按行名查 | `UGCGameSystem.GetDataTableDataByRowName(DataTable, RowName)` |
| 读行数 | `UGCGameSystem.GetDataTableRowCount(DataTable)` |

### 防御式读取（所有表读取必抄此形态）

> ⭐ 表空/缺行/表资产加载失败是常态（inline 档位策划案的配置表 0 行占位待回填），**裸读运行时必炸 nil index**。codegen 生成读表代码时必须按此形态写，不带防御即错：

```lua
local DataTable = UE.LoadObject(TablePath)
local Row = DataTable and UGCGameSystem.GetDataTableDataByRowName(DataTable, RowName)
if not Row then
  Row = { Count = 10, Interval = 5 } -- 占位默认值：数值从策划案原文占位，表回填后自动失效
  UGCLogSystem.Log('[Config] 表缺行 fallback:%s', tostring(RowName))
end
local Count = Row.Count  -- 默认值行保证字段存在，安全
```

- 全表遍历同样先判空：`local Rows = DataTable and UGCGameSystem.GetDataTableData(DataTable) or {}`。
- 占位默认值 = codegen 从策划案原文抄的数值；策划回填配置表后默认值自动失效，**零代码改动**。

---

## 关键规则

- 行数据类型必须是 UScriptStruct 实例（不能用 Lua table 代替）
- ⭐ **表读取防御铁律**：`GetDataTableData / GetDataTableDataByRowName` 返回值必须判空后使用，缺行/空表回退占位默认值（见上文"防御式读取"）——禁止 `Row.Xxx` 裸访问（inline 档位案表 0 行是常态，裸读必炸）
- 嵌套结构体需 `ue.find_struct('Name')()` 实例化
- 资产路径始终用 `ue.get_project_root()` 前缀
- 编辑器 Tab 名：`'UGCDataTableManagerEditor'`（不是 `'Main'`）
- ⭐ **RowName 机制**：`data_table_add_row(row_name, row)` 的 row_name 参数被忽略，RowName = 行结构体**第一个字段**（仅官方 C++ struct 继承 `TableRowBase` 才有正常 RowName）
- ⚠️ **自定义表正确姿势（实测）**：
 - ✅ **正解**：先 `objed_open_editor('DataTable')` 触发 handler 注册，再 `objed_create_asset('DataTable','自定义表格','空表格',...)`，模板 Duplicate 出的 `UGCTemplateRowStruct_表名` RowName 正常；加列用 `desc.Category = 'int'/'float'/'string'`（**不是** `PinValueType.TerminalCategory`）
 - ❌ 反例 1：不先 `objed_open_editor` 直接 `objed_create_asset`，报 `Cannot get asset handler for DataTable/功能表格`
 - ❌ 反例 2：`create_asset + UGCStructureFactory` 自建 UserDefinedStruct 作 RowStruct，RowName 读到垃圾内存（不继承 TableRowBase），无法按 ID 查行

---

## 波次表（表驱动刷怪配置）

> ⭐ 完整链路（实测打通）：模板表建表 → 改 RowStruct → 安全写行 → Lua 读。

### 建表 + 安全写行（Python，编辑器侧）

```python
import unreal_engine as ue

# 1. 触发 handler 注册（⚠️ 必须先 open，否则 create_asset 报 handler 不存在）
ue.objed_open_editor('DataTable')

# 2. 用"模板表 duplicate"建新表（create_asset 对 DataTable 通道已失效，duplicate 最稳）
ue.objed_duplicate_asset('DT_E2E_Test', 'DT_WaveConfig', 'DataTable')

# 3. 改 RowStruct 指向自定义 struct（字段：RowName/WaveID/MonsterClass/Count/Interval）
ue.data_table_set_row_struct('DT_WaveConfig', 'MonsterWave')

# 4. 安全写行：整体 set_rows，避免 RowName 被覆盖
rows = [
  {'RowName': 'Wave_1', 'WaveID': 1, 'MonsterClass': 'BP_Grunt', 'Count': 10, 'Interval': 5},
  {'RowName': 'Wave_2', 'WaveID': 2, 'MonsterClass': 'BP_Grunt', 'Count': 15, 'Interval': 4},
  {'RowName': 'Wave_3', 'WaveID': 3, 'MonsterClass': 'BP_Ranger', 'Count': 20, 'Interval': 3},
  {'RowName': 'Wave_4', 'WaveID': 4, 'MonsterClass': 'BP_Tank',  'Count': 5, 'Interval': 2},
]
ue.data_table_set_rows('DT_WaveConfig', rows)
```

### 波次表字段（自定义 struct MonsterWave）

| 字段 | 类型 | 语义 |
|------|------|------|
| RowName | FName | 行名（Wave_1/Wave_2/...），**必须第一字段**，否则按行名查不到 |
| WaveID | int32 | 波次序号 |
| MonsterClass | string | 怪物蓝图路径（或怪物组表 ID，二选一） |
| Count | int32 | 本波刷怪数 |
| Interval | float | 本波刷怪间隔（秒） |

### Lua 读波次表

```lua
local TablePath = UGCGameSystem.GetUGCResourcesFullPath('Asset/Data/Table/DT_WaveConfig')
local DataTable = UE.LoadObject(TablePath)
local Row = DataTable and UGCGameSystem.GetDataTableDataByRowName(DataTable, 'Wave_1')
if not Row then
  Row = { WaveID = 1, MonsterClass = 'BP_Grunt', Count = 10, Interval = 5 } -- 占位默认值
  UGCLogSystem.Log('[Config] Wave_1 缺行，使用占位默认值')
end
local Count = Row.Count
```

> ⚠️ 避坑：① 建表用 `duplicate` 不用 `create_asset` ② 写行用整体 `set_rows` 不用逐行 append（append 丢 RowName）③ RowName 必须是 struct 第一字段。

---

## 关联机制

- `backpack`：物品配置表驱动背包系统
- `damage`：伤害公式可读表内属性值
