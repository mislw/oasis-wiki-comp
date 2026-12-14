---
name: ugc-userdefinedenum-edit-via-mcp
description: UserDefinedEnum 增删改枚举项有脚本接口（enum_add_enumerator / enum_rename_enumerator / enum_remove_enumerator），ue_read 的 py:enum 分类查不到；附 struct 列改枚举类型、DataTable 枚举列写值、Lua 读枚举列的已验证写法
metadata:
  node_type: memory
  type: reference
  originSessionId: 89ed3c01-05bb-4f9b-991f-f0609bafec85
  modified: 2026-12-09T02:58:18.036Z
---

**给 UserDefinedEnum 加枚举项不用手点编辑器**，对象上有三个实例方法（ue_read 的 `py:enum` 分类只列 3 个查询方法，`py:enum_add_enumerator` 搜不到，是漏项）：

```python
from unreal_engine.classes import UserDefinedEnum
e = ue.load_object(UserDefinedEnum, root + '/Asset/.../MyEnum.AttrValueType')
idx = e.enum_add_enumerator()          # 加一项，返回 index，自动命名 NewEnumeratorN
e.enum_rename_enumerator(idx, 'Absolute')  # 改的其实是显示名，内部名永远 NewEnumeratorN
e.save_package()
e.enum_names()                # ['NewEnumerator0', 'NewEnumerator1']
e.enum_user_defined_names()   # ['Absolute', 'Percent']  ← 显示名
e.enum_values()               # [0, 1]
```

⚠️ 枚举对象上 `hasattr` / `dir()` / 随意 getattr 会抛 `unknown enum name "xxx"`（getattr 被拦截去查枚举值），只用 `enum_*` 方法 + `save_package`。
⚠️ 枚举一旦被引用，改项要重开引用它的表页签；PIE 里读表会拿到旧结构。

**新建空枚举**：`call_toolset("UGCAskQ.UGCAskQAssetToolset", "CreateAssetWithFactory", {FolderPath, AssetName, FactoryName:"UGCEnumFactory", FactoryPropsJson:"{}"})`，建出来是 0 项，再 `enum_add_enumerator` 补。

## 结构体列改成枚举类型

照 `Monster` 表的 `MonsterType` 列：`Category='byte'` + `SubCategoryObject` 挂枚举 UObject。

1. 先关掉引用它的表页签（打开的页签会回写旧快照）
2. `st.struct_remove_variable(old.VarGuid)` 删旧列（**改类型只能删列重建，会清空该列数据**）
3. `d = ue.find_struct('UGCStructVariableDescription')()`；`d.Category='byte'`；**`d.SubCategoryObject = e` 会被属性守卫拦**（Complex property cannot be assigned directly），要用 `d.ref().set_field('SubCategoryObject', e)`；`d.DefaultValue='NewEnumerator0'`
4. `guid = st.struct_add_variable(d)`，新列跑到末尾 → `st.struct_move_variable_up(guid)` 挪回原位
5. `st.save_package()`

坑：`struct_remove_variable` 之后如果脚本中途报错（事务回滚不一定覆盖），字段可能已经被删掉，重新 add 即可。

## DataTable 枚举列写值

`dt.data_table_modify_row(row, 'ValueType', 'NewEnumerator0')` → `unable to set field`；**传整数 `0` 才成功**。回读 `data_table_as_json()` 显示 `NewEnumerator0`，这是正常的内部名。

## Lua 侧

- 编辑器编译时自动导出到 `Script/Common/ue_enum_custom.lua`（按枚举名升序）：`AttrValueType = { Absolute = 0, Percent = 1 }`，`require("Script.Common.ue_enum_custom")` 后全局可用
- `UGCGameSystem.GetTableData` 读枚举列拿到的是**数字**（`type=number`，`0` 不是 `"Absolute"` 也不是 `"NewEnumerator0"`），直接和 `AttrValueType.Percent` 比
- 改完 Lua 走 `ue_pie reloadlua`（比 stop/start 快）；表结构变更要重开 PIE

参考实现：RedCliff `Script/Blueprint/UGCGameState.lua:2149`（`gemConfig.ValueType == GemValueType.Percent`）、RedCliff `Asset/Data/Table/Equipment/Gem/GemValueType`。

相关：[[ugc-custom-datatable-creation]]、[[careat-attribute-library]]、[[ugc-editor-cache-and-refresh]]、[[ugc-mcp-asset-query-loads-everything]]
