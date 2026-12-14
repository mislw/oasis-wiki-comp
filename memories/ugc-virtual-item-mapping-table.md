---
name: ugc-virtual-item-mapping-table
description: UGCObjectMapping 表是官方 VirtualItemManager 的虚拟物品→经典物品映射表，空表不影响抽奖
metadata:
  node_type: memory
  type: project
  originSessionId: edc8426b-cf7c-4c52-b091-3159990c658b
  modified: 2026-12-08T06:42:23.881Z
---

`Asset/Data/Table/UGCObjectMapping.uasset` 行结构是 `UGCVirtualItemMappingData`，两个字段：`VirtualItemID`（行名，Int）→ `ClassicItemID`（Int）。它是官方 UGCGame `VirtualItemManager` 的映射表，挂在 `DA_GameModeGeneral`（`UGCGameModeGeneralDataAsset`）的 `MappingDataTable` 字段上，同一 DataAsset 还有 `UGCObjectDataTable`、`VirtualItemDataTable` 两个字段。

用途：虚拟物品兑换成经典模式道具时才查这张表。CarEat 抽奖发奖走 `VirtualItemManager:AddVirtualItems(PC, AwardList)`，按虚拟物品 ID 直接记账，不查映射表，所以空表完全正常。RedCliff、StealItemV2 也是空表在跑；StarFleet / StarMon 填了数据（如 4010→经典道具 ID）。

别删：删了 DataAsset 字段引用会断，可能像 [[ugc-openui-null-class-crash]] 一样在 GamePart 初始化时断言。CarEat 这张表是 2026-12-07 接官方抽奖 Lottery 时随 DA_GameModeGeneral 配置一起建的。

**Why:** 看目录里孤零零一张空表容易误以为是自己多建的垃圾。
**How to apply:** 以后做经典物品发放/官方商店时再往表里填；平时不要清理。

相关：[[careat-car-model-config]]、[[careat-main-hud-reference-spec]]
