---
name: ugc-attribute-manager-mcp
description: UGC 属性管理器的脚本接口（ue.ga_*）：初始化属性集、增删改自定义属性、导出 game_attribute_type.lua
metadata:
  node_type: memory
  type: reference
  originSessionId: 26a7fa72-3795-404c-b276-a70e2e560fa8
  modified: 2026-11-26T02:01:40.463Z
---

属性管理器不只是编辑器面板，`ue_py` 里有完整脚本接口（先 `ue_read queries=["py:ga_add_attr"]` 查签名）：

- `ue.ga_list_groups()` → 列出属性集（Basic/Character/Weapon/Vehicle/Vehicle_Internal），`has_blueprint=false` 表示还没初始化。
- `ue.ga_init_group('Character')` → 在 `Asset/Blueprint/Attributes/` 下生成 `UGCAttributeGroup_Character`，必须先生成才能加属性。
- `ue.ga_add_attr(group, json.dumps({...}))` → 新增自定义属性。必填 `name`、`type`；可选 `default_value/min_value/max_value/description/enable_replicate/attr_category/support_derived`。`description` 不能为空，`name` 全局唯一（不能是 `|`、`$`）。
- `ue.ga_modify_attr(group, name, json)`、`ue.ga_remove_attr(group, name)`、`ue.ga_get_attrs(group, 'custom')`。
- `ue.ga_export_lua()` → 重新生成 `Script/GameAttribute/game_attribute_type.lua`，自定义属性出现在 `UGCCustomGameAttributeType`（形如 `UGCAttributeGroup_Character_Attack = 'Attack'`）。

要点：只有属性管理器里定义过的属性，`UGCAttributeSystem.SetGameAttributeValue/GetGameAttributeValue` 才认。自建 DataTable 只能存显示信息（显示名/百分比/排序/图标），不能代替属性定义。用户对象必须有属性修改组件（AttrModifyComp）才有这些属性；UGC 玩家角色实测可以直接读写（HealthMax 默认 50000）。

属性 name 是全局 key，重复会出事：原生 Character 组本来就有 `HealthMax`，2026-11-26 在 Basic 组又建了一个同名自定义属性，导出的 `game_attribute_type.lua` 里就出现 `Character_HealthMax` 和 `UGCAttributeGroup_Base_HealthMax` 两处都等于 `'HealthMax'`，运行时读哪个不确定。删掉自定义那个后回落原生。建属性前先 `ue.ga_get_attrs(group,'custom')` 查一遍，并对照 `Script/GameAttribute/game_attribute_type.lua` 里原生属性有没有同名。

相关：[[ugc-custom-datatable-creation]]、[[careat-car-upgrade-recon-2026-11]]。
