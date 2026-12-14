---
name: careat-spawner-dropitems
description: CarEat 刷怪点掉落：Stage_MonsterSpawner 的 Item_Type/Item_Num 两列 | 分隔多物品（2026-12-10 定稿）
metadata:
  node_type: memory
  type: project
  originSessionId: 289a2a99-7a8f-410f-aa6d-c2850f1ab6b6
  modified: 2026-12-10T09:18:32.245Z
---

2026-12-10 按赤壁 `ParseFixedReward` 的路子，把 `Stage_MonsterSpawner` 的单物品掉落改成多物品。最初加过一列 `DropItems` 写 `ID,数量|ID,数量`，用户否掉，要求**直接用回原表两列**：

**表结构**：`Item_Type`（string，填物品ID，多个用 `|` 分隔）、`Item_Num`（string，填数量，同样 `|` 分隔，按位置和 Item_Type 一一对应）。例如 `Item_Type = 8310001|1001`、`Item_Num = 2|1`。原来的 int 和 int[] 类型已删除重建，`DropItems` 列已删。

**代码**：
- `ExpOrbDrop:ParseDropItems(szTypes, szNums)`：先按 `|` 拆两列（保留空段保证下标对齐），再按下标配对；数量没填按 1 算，同一物品写多次累加，ID 不是数字的段跳过。
- `MonsterSpawner.lua` 开局读 `PointConfig.Item_Type` / `PointConfig.Item_Num`，怪死时直接派发；旧的 `Item_Type × Item_Num[普通/精英/BOSS]` 兜底已删。

**坑**：
- `struct_add_variable` 的 `UGCStructVariableDescription` 里 `MetaDataKeyValues` 不能直接赋值（MCP 守卫拦截）；设好 `VarName` + `FriendlyName` 即可，`struct_add_variable` 会自动生成 DisplayName。
- **内部 VarName 必须带 `_序号_GUID` 后缀**（如 `Item_Type_30_1A2B...`）。只写 `Item_Type` 时 Lua 读表会截成 `Item`，`Item_Type` 和 `Item_Num` 撞成同一个 key、读出来是 nil。显示名走 `FriendlyName`，编辑器列头仍是 `Item_Type`/`Item_Num`。
- 字段名带下划线（`Item_Type`/`Item_Num`）在 Lua 里可以正常读，前提是内部名带 GUID 后缀。
- 改结构体/表后必须重开 PIE（DataTable 缓存）；表页签开着可能回写旧快照，改完确认 `data_table_as_json` 是新的再存。

**链路**：DS 上 `ExpOrbDrop:NotifyMonsterDie` → `ClientRPC_KillDropExpOrbs` → 客户端生成掉落。客户端直接调 `NotifyMonsterDie` 发不出 RPC（表现 orbs=0），验证要在 `ue_pie doluastring target=ds` 里触发。

相关：[[careat-drop-model-and-vfx]]、[[careat-exp-orb-drop-global-message]]、[[ugc-custom-datatable-creation]]
