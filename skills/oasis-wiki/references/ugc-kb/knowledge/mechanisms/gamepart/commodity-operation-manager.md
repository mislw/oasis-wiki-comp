---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：CommodityOperationManager（商业化操作/商品数据）
---

# GamePart：CommodityOperationManager（商业化操作管理）

> 注册：`RegisterGamePart("CommodityOperationManager", "商业化操作管理", "GP_CommodityOperationManager_C", "CommodityOperationManager", {})`——GlobalActor ✔ / PlayerComponent 无。
> 需求词：商店 / 直购 / 商品 / 购买。

## 1. 定性

官方商业化 GamePart：商品数据（GetProductData）、价格（与 UGCCommoditySystem 的 GetSellingPriceAfterDiscount 折扣联动）、购买结果分发。**实际商店 UI 不用从零写**：官方提供 `ExtendResource/ShopV2/OfficialPackage/` 可复制扩展包（ShopV2Manager 全链 + ShopV2_Goods_UIBP）。

## 2. 已验证用法（实际项目）

```lua
-- 获取（两种姿势同 VirtualItemManager）
local COM = UGCGamePartSystem.CommodityOperationManager.GetGlobalActor()
local COM = UGCBlueprintFunctionLibrary.GetGamePartGlobalActor(UGCGameSystem.GameState, "CommodityOperationManager")

-- 商品数据（ShopV2 购买链实证）
local productData = COM:GetProductData(ProductID)  -- {CurrencyType, SellingPrice, ...}（economy.md 购买回调节同源）

-- HeroSelectionShopProxy（英雄选择商店）封装形态：PC/PS 层做 Proxy，内部取 GlobalActor 暴露给 ViewModel
```

## 3. 购买链时序（ShopV2 实证骨架）

```
商品 UI 点击 → ShopV2Manager（持 COM+VIM 双 GlobalActor）
 → GetProductData 取价格（折扣后）→ UGCCommoditySystem.BuyUGCCommodity 下单（客户端）
 → GS 侧 OnBuyUGCCommodityResult(bSucceeded, PlayerKey, CommodityID, Count, UID, ProductID)
 → COM:GetProductData 拿 CurrencyType/SellingPrice 记消费 → VirtualItemManager 余额变动（AddItemResultDelegate 广播）→ UI 刷新
```

## 4. 待补（截断节）

- GlobalActor 方法面全表（GetProductData 之外的查询/校验方法）；
- 与 UGCMailSystem 发货的衔接。

## 关联

- 主文档：`gamepart-access.md`
- `economy.md`：官方配套系统族（UGCCommoditySystem/ECurrencyType/折扣铁律）
- `virtual-item-manager.md`：购买链的下游记账
