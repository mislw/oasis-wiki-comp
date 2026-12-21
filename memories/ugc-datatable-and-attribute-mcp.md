---
name: ugc-datatable-and-attribute-mcp
description: 建 DataTable/结构体/行的已验证步骤、枚举项增删改、属性管理器 ue.ga_*、配置工作台 D:\tools\ugc-config-workbench、UGCObjectMapping 别删、AttributeKey 枚举改字符串 key
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：ugc-custom-datatable-creation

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

---

## 附录：ugc-userdefinedenum-edit-via-mcp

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

---

## 附录：ugc-attribute-manager-mcp

属性管理器不只是编辑器面板，`ue_py` 里有完整脚本接口（先 `ue_read queries=["py:ga_add_attr"]` 查签名）：

- `ue.ga_list_groups()` → 列出属性集（Basic/Character/Weapon/Vehicle/Vehicle_Internal），`has_blueprint=false` 表示还没初始化。
- `ue.ga_init_group('Character')` → 在 `Asset/Blueprint/Attributes/` 下生成 `UGCAttributeGroup_Character`，必须先生成才能加属性。
- `ue.ga_add_attr(group, json.dumps({...}))` → 新增自定义属性。必填 `name`、`type`；可选 `default_value/min_value/max_value/description/enable_replicate/attr_category/support_derived`。`description` 不能为空，`name` 全局唯一（不能是 `|`、`$`）。
- `ue.ga_modify_attr(group, name, json)`、`ue.ga_remove_attr(group, name)`、`ue.ga_get_attrs(group, 'custom')`。
- `ue.ga_export_lua()` → 重新生成 `Script/GameAttribute/game_attribute_type.lua`，自定义属性出现在 `UGCCustomGameAttributeType`（形如 `UGCAttributeGroup_Character_Attack = 'Attack'`）。

要点：只有属性管理器里定义过的属性，`UGCAttributeSystem.SetGameAttributeValue/GetGameAttributeValue` 才认。自建 DataTable 只能存显示信息（显示名/百分比/排序/图标），不能代替属性定义。用户对象必须有属性修改组件（AttrModifyComp）才有这些属性；UGC 玩家角色实测可以直接读写（HealthMax 默认 50000）。

属性 name 是全局 key，重复会出事：原生 Character 组本来就有 `HealthMax`，2026-11-26 在 Basic 组又建了一个同名自定义属性，导出的 `game_attribute_type.lua` 里就出现 `Character_HealthMax` 和 `UGCAttributeGroup_Base_HealthMax` 两处都等于 `'HealthMax'`，运行时读哪个不确定。删掉自定义那个后回落原生。建属性前先 `ue.ga_get_attrs(group,'custom')` 查一遍，并对照 `Script/GameAttribute/game_attribute_type.lua` 里原生属性有没有同名。

相关：[[ugc-custom-datatable-creation]]、[[careat-car-upgrade-recon-2026-11]]。

---

## 附录：ugc-config-workbench

2026-10-29 为策划搭的本地工具，已通用化为「UGC 配置工作台」（任意 UGC 工程可用），位于 `D:\tools\ugc-config-workbench`（仓库外，不进 UGC 工程）。纯 Node 无依赖 + 便携 `runtime/node.exe`，双击 `启动工作台.bat` 启动，浏览器打开 `http://127.0.0.1:17866`。重复双击会复用已运行实例。

- 直连编辑器 UGCAskQ MCP（默认端口 12463）浏览当前打开工程 `Asset/Data/Table`；界面以英文表名为主、中文别名和分组为辅，支持行搜索、列显隐、CSV 导出、规则体检、Excel 导入导出。
- **别名按工程区分（2026-11-13）**：config.json 里 `tableAliases` 只放跨工程通用表（UGCShop/UGCDrop/UGCObject/UGCBattleItem/UGCLottery 等），工程专属别名放 `tableAliasesByProject`（现分 RedCliff 43 条、StealItemV2 16 条，值为 null 可禁用通用别名），server.js 按 `ue.get_project_root()` 末段匹配后合并。起因：CarEat 撞名 UGCBattleItem 继承了偷鸡的「灵兽」分组，被用户发现；改后 CarEat 只显示「物品」分组，赤壁/偷鸡别名已脚本核对全部命真实表。
- **MCP 传输（2026-11-13 更新）**：编辑器已升级为 UGCEditor-PIE v2.0.0，老 SSE 传输被移除（GET /sse 返回 404）；现在只有 `/mcp` 的 Streamable HTTP（GET /mcp 回 405，POST initialize 回 200 + application/json + `Mcp-Session-Id` 响应头，后续请求要带该头）。工作台 server.js 已把 McpClient 从 SSE 改成 Streamable HTTP（POST /mcp、会话头、404 时自动重连重试一次），config.json 的 mcpUrl 改为 `http://127.0.0.1:12463/mcp`。已实测 /api/status 识别工程 CarEat、/api/tables 和表数据读取正常。
- **Excel 往返（v0.2）**：导出支持单表（表头按钮）和「选择表导出」（弹窗多选、搜索、全选推荐表/全选/全不选），多 Sheet 工作簿（隐藏 `__meta` 记录 sheet→表路径/字段类型，Sheet 名为英文表名）；策划在 Excel 改值后，「导入 Excel」先在浏览器用 SheetJS 解析并上传 JSON，服务端对比编辑器当前数据出差异预览，确认后逐表写入。
- 写回流程：写入前整表快照存 `data/snapshots/`；`ue_plan_submit` 生成 PRV 计划 → `ue_py`（plan_id）逐行 `data_table_modify_row` + `save_package` → `data_table_as_json` 回读、按 `字段_GUID` 前缀匹配核对。
- 写回限制：空白单元格=不修改；只改已有行已有字段，不支持新增/删除行；结构体数组/结构/资产引用列只读（表头带 [只读]），基本类型数组可写（JSON 数组文本）；表在编辑器打开时提示先关页签；PIE 不热更，写完需重启 PIE。
- 中文：2026-10-29 已用工作台真实链路复现——把 `UGCBattleItem` 行 8310002 的 `ItemName` 改成「测试改名」、`TagsV2` 字符串数组加 `TestTag`，写入后 `data_table_as_json` 回读中文与数组均正确（unicode_escape 验证），随后用快照还原，资产 git 干净。结论：工具写回链路对中文和基本类型数组无问题；乱码来自 GBK：已加三层防护——.xls 按 codepage 936 读、预览检测到疑似乱码时硬拦截写入、提供一键按 GBK 修复（latin1→gbk，修复后必须人工核对）。导出一律 .xlsx，使用说明首行强调不要 .xls/.et/CSV；每次写入的发送值与回读值记录在 `data/logs/import-*.log`。
- 原生结构体表（如 UGCBattleItem）的列类型按前 300 行推断（含数组元素类型），避免首行整数/后面小数导致的误判。
- **缓存新鲜度检查（当前唯一相关功能，自动重启已移除）**：`/api/editor/staleness`。编辑器启动时间用占用 MCP 端口的进程反查（多开不认错）；递归扫描 `<engine>/UGCProjects/<project>/Asset` 下 `.uasset/.umap` 的 mtime；读 `<repo>/.git/logs/HEAD` 最后一条判断最近 pull/切分支时间。判定：仓库更新晚于编辑器启动 → stale；无仓库记录但有资产更新 → maybe（编辑器自己保存也会触发）；否则 fresh。过期时只提示手动保存并重启编辑器（工具不再碰编辑器进程）。自动重启（/api/editor/refresh、runRefresh）2026-10-29 已移除：曾因 MCP 断开时未处理的 Promise 让工作台崩溃，现已加全局 unhandledRejection 兜底。
- 坑：`data_table_as_dict()` 返回 UScriptStruct 实例不能取字段值；UDS 内部字段名带 GUID 后缀，需按 `struct_get_variables()` 的 FriendlyName 映射；原生表（UGCProductDataTable 等）JSON 字段名是干净的；bat 正文必须纯 ASCII（cmd 按本地代码页解析中文会错行）；部分行缓存不能当全表数据；0 值不参与主键重复判断。
- 状态：2026-10-29 用户在工作台实测 `travelspeed` 100→101 写入成功：快照记录原值 100，编辑器回读 101，uasset 变更；PRV 计划 + 写回 + 回读核对整条链路已验证。导出/diff/零变更应用也已实测。相关：[[ugc-custom-datatable-creation]]、[[ugc-editor-cache-and-refresh]]、[[ugcaskq-mcp-bridge-fragility]]。

---

## 附录：ugc-virtual-item-mapping-table

`Asset/Data/Table/UGCObjectMapping.uasset` 行结构是 `UGCVirtualItemMappingData`，两个字段：`VirtualItemID`（行名，Int）→ `ClassicItemID`（Int）。它是官方 UGCGame `VirtualItemManager` 的映射表，挂在 `DA_GameModeGeneral`（`UGCGameModeGeneralDataAsset`）的 `MappingDataTable` 字段上，同一 DataAsset 还有 `UGCObjectDataTable`、`VirtualItemDataTable` 两个字段。

用途：虚拟物品兑换成经典模式道具时才查这张表。CarEat 抽奖发奖走 `VirtualItemManager:AddVirtualItems(PC, AwardList)`，按虚拟物品 ID 直接记账，不查映射表，所以空表完全正常。RedCliff、StealItemV2 也是空表在跑；StarFleet / StarMon 填了数据（如 4010→经典道具 ID）。

别删：删了 DataAsset 字段引用会断，可能像 [[ugc-openui-null-class-crash]] 一样在 GamePart 初始化时断言。CarEat 这张表是 2026-12-07 接官方抽奖 Lottery 时随 DA_GameModeGeneral 配置一起建的。

**Why:** 看目录里孤零零一张空表容易误以为是自己多建的垃圾。
**How to apply:** 以后做经典物品发放/官方商店时再往表里填；平时不要清理。

相关：[[careat-car-model-config]]、[[careat-main-hud-reference-spec]]

---

## 附录：ugc-attribute-key-enum-to-string

2026-10-27 在 RedCliff 完成 AttributeKey 改造：`Struct_Gem` 和 `Struct_EquipmentLevel` 现在都只有一列字符串 `AttributeKey`（存属性库 key，如 `king_atk`）和一列 float `AttributeValue`（存数值）。原来的 `GemAttributeKeyType` 枚举、`EffectValue`、`BreakAttributeKey`、`BreakAttributeValue`、以及迁移期临时列 `AttributeKeyName` / `BreakAttributeKeyName` 全部退场，枚举资产保留但结构体和代码都不再引用。

配套代码：
- `UGCPlayerController.AttributeKeyToFieldName`：属性库 key → 内部消费字段（31 个 key）；
- `AddAttributeKeyBonusToCache`：宝石/装备 key 的累加入口，未收录 key 打「属性配置未接入消费」警告；
- `AddGemEffectToCache`、`RefreshEquipmentAttribute`：只走字符串 key；
- `ApplyHeroAttributePoolBonus`：在 `SummonHero` 和肉鸽生命/暴击/暴伤刷新点把英雄生命、暴击率、暴击伤害加成叠加到英雄属性，避免改 20 个英雄脚本；
- `HeroDamageConfig` 新增 `HeroHealthBonus`、五职业 `HealthBonus`、`HeroCriticalHitRateBonus`、`HeroCriticalHitDamageBonus`；
- `HeroDamageCalculator.GetAttributeBonus`：新增宝石缓存一项，并导出 `JobAttributePrefix`；
- `GlobalConfig.GetAttributeKeyDisplayInfo`：UI 显示名，按属性库 DisplayText/ValueType，支持覆盖百分比显示；原 `EquipmentAttributeName` 枚举表已删除。

数据侧：`AttributeConfigRuntime` 41 行，只做属性字典（AttributeKey / DisplayText / ValueType / FieldName）；Value 字段已从结构体删除。Gem 120 行（king_atk 48、king_crit 24、king_critdmg 24、king_hp 24），EquipmentLevel 1200 行（1146 行 king_atk、54 行空）。

**主公攻击力的口径（用户确认）**：`king_atk` 同时表示绝对值与百分比——宝石按 `GemValueType` 区分（绝对值走 `Attack`，百分比走 `AttackPercentageBonus`），装备突破固定按百分比处理。旧枚举的「攻击速度」实际是主公技能冷却 `king_cd`，暂无消费端；「全职业攻击力」是英雄属性 `hero_atk`，与主公攻击力分开。

当前缺口：各职业技能冷却（`king_cd`、`*_cd`）和怪物减免（`res_*`）还没有消费端，配到表里会打警告不生效。

**Why:** 策划后续要在宝石/装备表直接投放属性库的 42 条属性，这是配置入口；枚举无法脚本追加项，所以最终把原字段类型换成了字符串。

**How to apply:** 在这两张表的 `AttributeKey` 直接填 `AttributeConfigRuntime` 的 AttributeKey，数值填同行的 `AttributeValue`（宝石用 ValueType 区分绝对值/百分比，装备突破固定按百分比）。新增可投放属性时同步扩展 `AttributeKeyToFieldName` 并补消费端。相关 [[redcliff-attribute-system-plan-pending]]、[[ugc-custom-datatable-creation]]。
