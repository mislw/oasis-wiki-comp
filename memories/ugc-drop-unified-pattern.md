---
name: ugc-drop-unified-pattern
description: 前辈惯例：所有掉落统一放 Script/DropItemMgr.lua + Script/GameConfigs/DropItemConfig.lua，不按怪物/来源拆模块
metadata:
  node_type: memory
  type: feedback
  originSessionId: 26a7fa72-3795-404c-b276-a70e2e560fa8
  modified: 2026-11-26T07:28:08.236Z
---

掉落相关逻辑不要按来源拆成多个小模块（比如 MonsterDrop、RewardDrop 各写一份）。前辈（黄哥 Huangyingxin 等）在所有工程里都是固定两个文件：`Script/DropItemMgr.lua`（刷物品：`SpawnItems` / `SpawnItem`，带随机散点、可设 LifeTime）和 `Script/GameConfigs/DropItemConfig.lua`（配置：`ItemKey` 分类 + `ItemsGroup[Key][GroupId]`，组内 `Pro` 概率、`Weigth` 权重，`GetDropItems(Key, GroupId)` 返回 `{ItemID, Count}` 列表，文件末尾自己调 `InitConfig()`）。

**Why:** 用户 2026-11-24 明确纠正过——我先写了 `Script/Common/MonsterDrop.lua` 并按怪物单独配 Lua 表，用户说"前辈他们都是统一放在 Drop 里面的，没有细分的"。

**How to apply:** 新增任何掉落（怪物、宝箱、奖励）都往这两个文件里加分组（`ItemKey.Monster` / `RewardBox` / `RandomItem`），GroupId 直接用怪物 ID 之类的业务 ID。CarEat 是 V2 背包，`DropItemMgr.SpawnItem` 里用 `UGCItemSystemV2.SpawnPickupWrapper(位置, ItemID, Count, nil)` 生成拾取物，而不是前辈用的 `BackpackUtils.GetPickupWrapperClassPath` + SpawnActor。相关 [[careat-exp-orb-drop-global-message]]、[[careat-main-flow-status]]。

**2026-11-26 补充（用户拍板的新口径）：** 怪物掉落配置改成读数据表 `Asset/Data/Table/Drop/MonsterDrop`（结构体 `Struct_MonsterDrop`：MonsterID / ItemID / Count / Probability），参考赤壁的 `UGCDrop` 但简化成单表、不做组。读取入口仍然只在 `DropItemMgr`（`GetMonsterDrops` / `GetExpOrbDropCount`），没有新开 Lua 模块，所以不违背"不按来源拆模块"；`DropItemConfig` 文件保留，只是怪物这条路径不再用它。
