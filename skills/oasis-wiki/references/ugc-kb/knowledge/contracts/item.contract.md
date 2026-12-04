---
name: contract-item
description: 物品实体的对外契约（公开字段窗口）。UI/背包/掉落等场景可引用其 public 字段（ID/名字/图标/属性），不碰物品内部数据表行特化。owner=ugc-domain-item。
metadata:
 layer: knowledge-contract
 kind: contract
 entity: item
 owner: ugc-domain-item
---

# 物品对外契约 · item.contract.md

> 读法列只给检索词，真实签名由 codegen 查 RAG / `ugc-knowledge-api`（单一真源 M3）。

## 公开字段（public）

| 字段 | 类型 | 可见性 | 语义 | 怎么读（检索词 → RAG） |
|------|------|--------|------|----------------------|
| 物品ID | int32 | public | 物编自动生成，实例用 ItemID+InstanceID（FItemDefineID） | `UGCItemSystemV2 GetItemDefineID` |
| 名字 | FString | public | 显示名 | `UGCItemSystemV2 GetItemNameV2` |
| 图标 | FSoftObjectPath | public | 图标/剪影/装备栏三类图标资源路径 | `GetItemIconTextureV2 GetWhiteIconTextureV2 GetBigIconTextureV2` |
| 类型 | enum | public | 武器/配件/子弹/服装/防具背包/药品投掷物/建造物/职业（经典拾取主枚举 1~8） | `GetItemCustomizedTypeV2` |
| 品质 | int32 | public | 0~6 越高越好 | `UGCItemSystemV2 GetItemQualityV2` |
| 堆叠上限 | int32 | public | 最大堆叠 | `GetItemMaxNumberOfStacksV2` |
| 属性 | struct | public | 枪械伤害/射速等（**结算见 mechanisms/damage**；运行时读武器实体伤害 `UGCGunSystem GetBulletBaseDamage`） | `物品 属性 攻击 UGCGunSystem GetBulletBaseDamage` |

## 公开运行时接口（public，供 UI/背包/掉落域引用）

> 检索词 → RAG 查真实签名（`item-schema.md` §四/§五 是唯一真源）。⭐ 前提：以下接口**仅在启用 V2 背包（GP_BackpackV2 GamePart）时可用**，未启用时 Backpack nil 崩。
> 签名已于 经 RAG api_index 实证（源 `UGCAPI/UGCBackpackSystemV2.lua` + GamePart/BackpackV2 源码）。

### 写路径（S 端执行；客户端调用 Remove 类返回 0）

| 接口 | 签名要点 | 关键坑 |
|------|---------|--------|
| AddItemV2 | `(Player, ItemID, Count, PresetIdx?)` → `(成功数量, ItemDefineID[])`，S 端 | 返回实例列表；发枪后要用 `defineIDs[1]` 去装备，不是 ItemID |
| AddItemByDefineIDV2 | `(Player, DefineID, Count, AllowMerge?)` → number，S 端 | 高级版：自定义实例数据/随机属性装备入口；DefineID 必须全新（`UGCItemSystemV2.GetItemDefineID`） |
| RemoveItemV2 | `(Player, ItemID, Count)` → 实际移除数量，服务器执行 | 客户端调用返回 0；数据同步有延迟，扣款后立刻读数可能滞后 |
| RemoveItemByDefineIDV2 | `(Player, DefineID, Count)` | 按实例移除 |
| DropItemV2 | `(Player, ItemID, Count)` → number | 丢弃（V1 对应 `UGCBackPackSystem.DropItem(Pawn, ItemID, Count, bDestroy)`） |
| PutInWarehouse / TakeOutWarehouse | `(Player, DefineID, Count)` | 仓库存取；仓库容量用 `AddWarehouseCellCapacity` 扩 |

### 读路径（服务器&客户端；客户端数据可能滞后）

| 接口 | 签名要点 | 备注 |
|------|---------|------|
| GetItemCountV2 | `(Player, ItemID)` → number | UI 显示数量标准读法 |
| GetItemDefineIDsByIDV2 | `(Player, ItemID)` → ItemDefineID[] | 多实例物品按实例取 DefineID |
| GetItemCountByDefineIDV2 / GetAllItemDefineIDsV2 | 按实例读 / 全实例枚举 | 背包界面遍历用 |
| GetCellItemCount / GetCellCapacity / GetMaxCellCapacity | 背包格子占用/容量 | 满包判定；扩容 `AddCellCapacity(Player, N)` |

### 使用与装备

| 接口 | 签名要点 | 关键坑 |
|------|---------|--------|
| UseItemV2 | `(Player, DefineID)` → bool | ⭐ 传 DefineID 非 ItemID（传 ItemID 静默失败）；有 UsingTime 读条 |
| DisuseItemV2 | `(Player, DefineID)` | 取消使用 |
| EquipItemToAnySlotV2 | `(Player, DefineID)` → bool | 装备任意可用槽位 |
| UnEquipItemV2 | `(Player, SlotName)` → bool | SlotName 形如 `'EquipmentSlot.Core.MainSlot1'` |
| SwapEquipSlotV2 | `(Player, Slot1, Slot2)` → bool | 交换槽位 |
| GetEquippedItemBySlotName | `(Pawn, SlotName)` → 装备信息 | 读槽位装备 |

### 组件委托（UI 刷新正道）

| 委托 | 获取 | 语义 |
|------|------|------|
| ItemChangeDelegateV2 | `UGCBackpackSystemV2.GetBackpackComponentV2(Player)` → `BackpackComp.ItemChangeDelegateV2:Add(fn, self)` | 物品数量变化 → 货币栏/背包格子刷新。⭐ 官方货币 UI 原件 `UGC_GF_Currency_Item_UIBP`（RE_RogueShooting）就绑它 |
| ItemOperationInfoDelegateV2 | 同上 | 物品操作通知，`(ItemOperationInfo)` 含 `DefineID / Count / ItemOperationType / CommonReason`；任务进度追踪（Template_TaskAndStory ConditionTracker）用它判 Pickup/Use/Drop/Shot |

### V1 接口（未启用 V2 背包的工程）

| 接口 | 签名 | 备注 |
|------|------|------|
| AddItem | `(PlayerPawn, ItemID, Count)` → bool，S 端 | 无实例列表 |
| DropItem | `(PlayerPawn, ItemID, Count, bDestroy)` | bDestroy=true 直接销毁 |
| GetItemCount | `(PlayerPawn, ItemID)` → number | — |

> 补充读法（其他接口）：`UGCGunSystem GetBulletBaseDamage`（读武器伤害，SC）；`UGCItemSystemV2 SpawnPickupWrapper`（产出拾取物）；`UGCItemSystemV2 TryPickupWrapperItem`（真实拾取，近距离传 CheckPickupCondition=false）。

## 内部特化（internal）

| 字段 | 类型 | 可见性 | 说明 |
|------|------|--------|------|
| 数据表行结构 | struct | internal | DT 完整行定义（UGCTemplateBattleItem / BattleItemInstance），别域不应直接依赖 |
| 掉落规则 | struct | internal | 死亡掉落类型/散落权重，物品域自管（DeadDropType + DeadDropItemType） |
| 实例化数据 | struct | internal | CustomData + DataID（"ItemID_Level"）+ 属性重写注册，物品域自管 |
| V2背包配置 | struct | internal | CanDrop/CanRemove/ShouldPersist/Tags，仅启用 V2 背包生效 |

## 引用机制（本实体依赖，不拥有）
- `mechanisms/datatable`（数据表定义，实例数据表 BattleItemInstance）
- `mechanisms/damage`（武器伤害）
- `mechanisms/projectile`（抛体武器）
- `mechanisms/attribute`（药品恢复项/装备属性修改）
- `mechanisms/gameplay-tag`（Tags / 槽位 SlotName）

> 背包存取（V2 背包）由 item 域自管（`item-schema.md` §七），非独立机制文档。
