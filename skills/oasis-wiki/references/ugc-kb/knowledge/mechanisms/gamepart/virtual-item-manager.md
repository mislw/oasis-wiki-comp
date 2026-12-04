---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：VirtualItemManager（虚拟物品/货币管理）
---

# GamePart：VirtualItemManager（虚拟物品管理）

> 注册：`RegisterGamePart("VirtualItemManager", "虚拟物品管理", "GP_VirtualItemManager_C", "VirtualItemManager", {})`——GlobalActor ✔ / PlayerComponent 无。
> 需求词：虚拟货币 / 点券 / 货币 UI / 充值货币展示。

## 1. 定性与背景（wiki《虚拟物品管理》补全）

绿洲商业化系统（UGCCommoditySystem 两表：`UGCObject` 物品信息 + `UGCShop` 商品信息）解决绿洲币购买与持久化；**自定义货币购买商品的流程与持久化官方不管** → 本 GamePart 专管虚拟物品：**UGCObject 表中的物品 = 虚拟物品（本质是 ID）**，任意途径添加后映射到背包/英雄/载具等系统。

**⭐ 映射表 `UGCObjectMapping`**（编辑器 **Window → Create System Default Table → Create Virtual Item Table** 创建）：配置好映射后，任意途径获得的虚拟物品**自动加入 V2 背包**；`RemoveVirtualItem` 扣虚拟物品时**联动自动扣背包物品**（源码字段 bEnableMappingItem 即此开关）。

**启用**：GamePart 配置的 **Active Game Part Config 添加 `GP_VirtualItemManager`**，或在已启用 GamePart 的 **Dependent Game Parts** 中包含（通用规则，所有 GamePart 同）。

## 1.5 方法面（wiki 签名 + 源码核验）

```lua
AddVirtualItem(PlayerController, ItemID, Num)         -- 加单个（服务器）→ bool
AddVirtualItems(PlayerController, ItemList)          -- 批量 {[ItemID]=Num}（服务器）→ bool
RemoveVirtualItem(PlayerController, ItemID, Num, Callback?)  -- 移除（服务器）Callback(Result{bSucceeded,PlayerKey,ItemID,Num})
GetVirtualItemNum(ItemID, PlayerController?)         -- 查数量（双端；客户端不传 PC=主控玩家）
GetClassicItemID(VirtualItemID)                -- 虚拟→经典背包物品 ID（ShopV2 实证）
```

> 对比 economy.md 的 UGCCommoditySystem：绿洲币购买走 BuyUGCCommodity（**还有 2 代 `BuyUGCCommodity2` / `UseUGCCommodity2`**——wiki 提及）；自定义货币商品 = UGCShop 配置自定义货币支付 + 本 GamePart 持久化。

## 2. GlobalActor 获取（两种官方姿势并存，实际项目混用）

```lua
-- 姿势 1：便捷访问器（源码自动生成）
local VIM = UGCGamePartSystem.VirtualItemManager.GetGlobalActor()
-- 姿势 2：BlueprintFunctionLibrary（等价，WC 内部按 IsServer 分流 GameMode/LocalPC）
local VIM = UGCBlueprintFunctionLibrary.GetGamePartGlobalActor(UGCGameSystem.GameState, "VirtualItemManager")
```

## 3. 加载时机（官方消息原文）

```lua
-- UGCGenericMessageSystem.lua:775 官方注释：
-- "GamePart 加载完成。在此消息回调中执行 GetGamePartGlobalActor 以确保 GamePart 对象可用。"
UGCGenericMessageSystem.Messages.UGC.GamePart.GamePartLoaded       -- 全局
UGCGenericMessageSystem.Messages.UGC.GamePart.GamePartLoadedForPlayer  -- ForPlayer 可区分客户端
```

## 4. 字段（运行时状态）

| 字段 | 说明 |
|------|------|
| ObjectDatas | UGCObject 表数据 `[ItemID]={ItemID,ItemName,ItemDesc,ItemIcon,ClassicItemID?}` |
| bEnableMappingItem | 虚拟→背包物品映射开关（UGCObjectMapping 表存在且有行时 true） |
| bTableDataReady | 表数据加载完成标记 |
| bAutoTransferActive | 自动转移到背包的运行时开关（缺省 true） |

## 5. 委托（6 个，Delegate.New）

| 委托 | 参数 | 端 |
|------|------|-----|
| AddItemResultDelegate | Result(VirtualItemAddItemResult) | 双端 |
| RemoveItemResultDelegate | Result(VirtualItemRemoveItemResult) | 双端 |
| TransferToBackpackResultDelegate | Result(VirtualItemTransferResult) | 双端 |
| TableDataReadyDelegate | 无 | 双端 |
| OnVirtualItemNumUpdatedDelegate | 无 | **客户端** |
| OnItemNumUpdatedDelegate | 无 | **客户端** |

Result 结构（注释原文）：`{bSucceeded, PlayerKey, ItemList={[ItemID]=Num}, RequestMark, Source=EVirtualItemAddItemSource}`——**RequestMark 用于区分调用发起方**（多个系统同时加减钱时归因）。

## 6. 实际项目用法（MONSTER/RogueShooting 实证）

- **货币 UI**（Lobby/Game 的 `UGC_Currency_Item_UIBP.lua`）：Construct 时取 GlobalActor → 订阅数量委托 → 刷新余额显示；
- **虚拟→经典 ID 换算**（ShopV2_Goods_UIBP:351）：`VIM:GetClassicItemID(VirtualItemID)`——商城货品（虚拟）对应到背包真实物品；
- **ShopV2Manager**（官方商店包 `ExtendResource/ShopV2/OfficialPackage/`）同时持有 CommodityOperationManager + VirtualItemManager 两个 GlobalActor（购买链见 commodity-operation-manager.md）。

## 7. 待补（子代理报告截断节）

- 增/减/查余额的具体方法签名（AddItem/RemoveItem/GetItemNum 族）——源码在 `BP_VirtualItemManager_GlobalActor.lua` 委托定义之后的函数区，下轮精读补表；
- 自动转移背包的触发条件细节。

## 关联

- 主文档：`gamepart-access.md`（注册表/访问器/反查表）
- `commodity-operation-manager.md`：购买链的上游
- `economy.md`：官方配套系统族表
