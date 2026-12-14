---
name: ugc-custom-datatable-creation
description: 在 RedCliff 通过 UGCAskQ MCP 新建自定义 UserDefinedStruct + DataTable 的已验证步骤与坑
metadata:
  node_type: memory
  type: project
  modified: 2026-12-11T08:58:20.949Z
  originSessionId: 9dfcaa42-7460-4744-861f-b08a3cc7bb6a
---

2026-10-20 在 RedCliff 实测通过的自定义配置表创建流程（示例产物：`Asset/Data/Table/Lottery/Struct_HeroRecruitPool` + `Table_HeroRecruitPool`）：

- 结构体：`ue.find_class('UserDefinedStruct')` + `ue.new_object(ue.find_class('UGCStructureFactory'))` → `ue.create_asset(名字, 包路径, 类, factory)`。
- 加字段：`desc = ue.find_struct('UGCStructVariableDescription')()`，设置 `VarName`（纯名字，如 `MinDrawTimes`）、`FriendlyName`、`Category`（`int` / `string`）、`DefaultValue`、`ToolTip`，再 `struct.struct_add_variable(desc)`；`struct_get_variables()` 回读校验后 `save_package()`。
- 数据表：`factory = ue.new_object(ue.find_class('UGCDataTableFactory'))`，先 `factory.Struct = 结构体`，再用 `ue.find_class('UAEDataTable')` 调 `ue.create_asset`；行用 `dt.data_table_add_row(行名, dt.RowStruct())`（必须是 UScriptStruct 实例，传 dict 会报 `argument is not a UScriptStruct`；`ue.data_table_add_row` 模块级不存在，是对象方法）。已有表也可以 `dt.data_table_empty_row()` 拿到空行实例，再 `set_field(内部字段名, 值)`；内部字段名从行的 `fields()` 取（形如 `ObjectID_3_873D41...`，UserDefinedStruct 的 FName 带 GUID，不能直接写 `ObjectID`）。
- `data_table_modify_row` 只能改已存在的行，不能新增行。
- 保存后用 `dt.data_table_as_json()` 重新加载回读，确认字段名与中文值。

2026-10-22 实测补充（ItemQuality）：行名只是递增序号（"1".."47"），业务主键在 `ObjectID` 字段，运行时 GameState 按 `ObjectID` 建索引；新增道具品质要在 ItemQuality 加行，否则 `Icon_Item_General` 的品质框不显示、`Common_Item_Tip` 按默认绿色品质处理。

**Why:** 官方 DataTable 模板只覆盖内置表；自定义表必须自己建结构体，且 MCP 文档里 add_row 的参数说明与实际不符。

2026-11-11 CarEat 实测补充（MCP 新守卫后）：ue_py 里 `factory.Struct = struct` 会被 MCPPropertyGuard 拦（报 Complex property cannot be assigned directly），`ToolsetProxy('ObjectToolset').SetProperties` 对瞬态工厂对象也设不上。正解：资产工具集 `call_toolset(UGCAskQAssetToolset, CreateAssetWithFactory, {FolderPath, AssetName, FactoryName:'UGCDataTableFactory', FactoryPropsJson:'{"Struct":"<结构体对象路径>.Struct_Monster"}'})`（工厂 schema 可先用 DescribeAssetFactory 查）。结构体描述 `desc.DefaultValue` 必须是**字符串**（传数值报 invalid value for UProperty）。建行流程不变：`dt.RowStruct()` → `row.fields()` 取内部名 → `row.set_field` → `dt.data_table_add_row(行名, row)`；改已有行用 `dt.data_table_modify_row(行名, 字段名, 值)`（支持 DisplayName，改完 save_package）。另：给已有地图实例的蓝图**新增变量**时，旧实例会带 0 值序列化覆盖，需要逐个实例写正确值。

2026-11-25 CarEat 复验：同一套流程在三张新表上仍然有效（`Struct_CarCore/Car_Core`、`Struct_CarLevel/Car_Level`、`Struct_AttributeConfig/AttributeConfig`）；给已有结构体**追加字段**后旧行自动补默认值、不用重建；新建的表客户端和远端 DS 都能 `GetTableData` 读到，不需要额外导出步骤。

2026-11-26 CarEat 补充——**改字段类型会清空该列数据**：没有直接改类型的接口，只能 `struct_remove_variable(GUID)` + `struct_add_variable(desc)` 重建。重建后字段跑到末尾（用 `struct_move_variable_up(GUID)` 调顺序），而该列在表里的**所有数据被清成默认值**，其他列不受影响。改之前先把表 `data_table_as_json()` 存一份，改完用 `data_table_modify_row` 逐行回填。

2026-11-30 CarEat 实测——**自定义结构体字段名别带下划线**：`GetTableData` 返回的行表里，`Skill_Value` 会变成 `Skill`、`Att_Type` 变成 `Att`（截断到第一个下划线），两个同前缀字段直接互相覆盖，`Skill_CD` 整个读不到。表编辑器里数值是对的、`data_table_as_json()` 也对，只有 Lua 侧坏。只能删列重建（`struct_remove_variable(v.get_field('VarGuid'))` + `struct_add_variable`），该列数据会被清空、需要重新回填。

2026-12-10 CarEat 修正——**根因是 MCP 建的字段内部名没带引擎的 `_序号_GUID` 后缀**，不是下划线本身：同一个表里引擎自带的 `Point_ID_2_E925F...`、`Normalmonster_Num_4_03E8...` 带下划线也能正常读成 `Point_ID`/`Normalmonster_Num`；而 MCP 用纯 `VarName='Item_Type'` 建的字段，Lua 读出来是 `Item`（`Item_Type`/`Item_Num` 撞成一个 key，值互相覆盖）。**正解**：`struct_add_variable` 时把 `VarName` 写成 `Item_Type_30_<32位hex>`、`FriendlyName` 照常写 `Item_Type`，编辑器列头不变，Lua 侧就能读到 `Item_Type`。

2026-12-11 CarEat 补充——**FSoftObjectPath 字段（图标、蓝图类路径）改不了的原因和解法**：`data_table_modify_row(行名, 'IconTexture', '路径字符串')` 必报 `unable to set field 'IconTexture'`，传 dict、`ue.FSoftObjectPath`、Texture2D 对象都不行；`data_table_find_row()` 拿到的行也是副本，`row.set_field` 写不回去。可用写法：先 `row = dt.data_table_find_row(行名)`，取子结构 `sp = row.get_field('IconTexture')`，改 `sp.set_field('AssetPathName', '/包路径/对象名')`（有子路径再设 `SubPathString`），最后 `dt.data_table_modify_row(行名, 'IconTexture', sp)` 传结构体实例，才返回 True 并真正落表；改完 `save_package()`。字符串字段（ItemHandlePath 之外的普通 FString）和 bool/int 直接 `data_table_modify_row` 就行。另记：项目物品表是 `/CarEat/Asset/Data/Table/UGCBattleItem`（UAEDataTable，3 行），和引擎经典表 `/Game/UGC/UGCGame/CSV/Item`、自定义简表 `UGCObject` 是三套东西；背包图标对应 `IconTexture`（拾取）和 `BigIconTexture`（背包），能不能在背包使用看 `Consumable`。

**How to apply:** 建表后让 Lua 用 `UGCGameSystem.GetTableData(UGCGameSystem.GetUGCResourcesFullPath('/Asset/Data/Table/.../表名.表名'))` 读取。严禁对 UserDefinedStruct 调 `fields()/as_dict()/get_struct()` 反射——历史两次把编辑器崩在 `UUAEDataTable::LoadStructDataCpp`；用 `struct_get_variables()` 和 `data_table_as_json()` 代替（本轮对 ItemQuality 行调过 `fields()` 未崩，但仍应优先 `RowStruct()`，少做结构体级反射）。相关：[[ugcaskq-mcp-bridge-fragility]]
