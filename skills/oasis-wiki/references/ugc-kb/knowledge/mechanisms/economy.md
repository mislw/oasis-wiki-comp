---
source_type: methodology
module: ugc-gameplay/mechanism
title: 局内经济（货币 / 商店 / 击杀奖励购买）
---

# 局内经济

> 检索关键词：经济 · 货币 · 金币 · 钱 · 商店 · 购买 · 买卖 · 击杀奖励 · Economy
> 定性（RAG 验真）：**引擎无独立货币系统库**——经济的标准实现范式是「物品计数当钱包」，官方模板 DFW 有全套实装样板（买卖/回收/宝箱/倍率道具）。

## 运作规则（三种货币载体选型）

| 方案 | 实现 | 适用 |
|------|------|------|
| A. 内建金币物品 | 金币本身是引擎有效 ItemID，`AddItemV2/GetItemCountV2` 直接当余额 | 单局短生命周期玩法（Valorant 式回合买枪）|
| B. PS/PC 自管数值 | `PC.UserInfo.Money` 字段 + **bn() 大数运算**（防科学计数法精度炸）+ 走 `SavePlayerArchiveData` 存档 | 长驻成长玩法（打宝/RPG），需要大数值上不封顶 |
| C. 虚拟物品 | 非 BattleItem 表的自定义 ID 走 `AddVirtualItem` | 只做展示不参与掉落的伪物品 |

## 标准操作链（全部 DFW 实装背书）

```
加钱  : UGCBackpackSystemV2.AddItemV2(PC, CoinItemID, N)     —— 方案A
    : self.UserInfo.Money = tostring(bn(old) + bn(delta))    —— 方案B（bn 防 1e15 显示事故）
扣钱  : 先 GetItemCountV2 校验 ≥ price，再 RemoveItemV2；不足则 ShowTipsUIByServer 提示
买东西 : 扣钱 + AddItemV2(商品) 两步必须都在 ServerRPC（HasAuthority 守卫）里完成
卖东西 : 遍历废品表 Remove 后汇总总价；加成率（Buff/魅力值）用百分整数计算后 /100
```

## 组合要点

- **击杀奖励入账**：TakeDamageOverride / 死亡全局消息拿到 Killer → 上链加钱 → RepLazyProperty 同步 HUD；
- **商店 UI**：ugc-workflow-ui/knowledge/dialog.md 的 ShowDialog 范式或独立 WBP + ServerRPC 下单；
- **宝箱/抽卡**：DT 权重表 + 权重随机缓存（`WeightRandomWithCache` 样板）→ AddItem 散件——random-pool.md 同构；
- **价格配置**：一律 DataTable（如 GiftConfig/DropItemConfig 形态），禁止 Lua 里硬编码价格。

## 官方配套系统族（RAG 蒸馏，跨局/商业化/发奖）

| 系统 | 关键 API | 定位 | 证据 |
|------|---------|------|------|
| **UGCCommoditySystem**（商业化） | `BuyUGCCommodity(CMD, Name, Icon, Desc, Count, Cost)` / `BuyUGCCommodityBatch(BuyList)` / `BuyUGCPrivilegeCommodity` / `GetSellingPriceAfterDiscount` / `GetUGCCommodityList` | 绿洲商城购买（客户端发起，自带二次确认弹窗 PromiseFuture）；**Cost 必须传 GetSellingPriceAfterDiscount 的返回值**（折扣价铁律） | B |
| 购买结果回调 | GS 侧 `OnBuyUGCCommodityResult(bSucceeded, PlayerKey, CommodityID, Count, UID, ProductID)` | server 发货/记消费（`ECurrencyType.OasisCoin / ActivityCoin`）/成就联动标准位（DFW 实装：经 GamePart CommodityOperationManager:GetProductData 拿价格） | B/C |
| ⭐ V2 API（RAG 增补） | `BuyUGCCommodity2(ProductID, Icon, Desc, Count)` → PromiseFuture（客户端标准购买入口）/ `UseUGCCommodity2(PC, ObjectID, Icon, Desc, Count, bShowDialog)` → PromiseFuture（扣款消耗；**DS 端 PC 必传**，bShowDialog 在 DS 忽略）/ `GetAllPlayerUGCCommodityList()` / GamePart `CommodityOperationManager.ServerBuyProduct(PlayerKey, ProductID, Num, CurrentPrice, bCheckPrivilege?)`（自定义货币商品） | 余额以 `GetUGCCommodityList` 返回表为准，禁自建记账；扣款是异步结算，结果以回调/PromiseFuture 为准，勿同步读余额判成功 | B |
| 购买结果委托（GamePart 实证） | `CommodityOperationManager` GlobalActor 的 `BuyProductResultDelegate:Add(fn, self)` | 取用姿势：`UGCGamePartSystem.CommodityOperationManager.IsLoaded()` 后 `GetGlobalActor()`（XiuXianJiYuan 源码用法） | C |
| 系统级结果委托（源码证实） | `ugc/Public/CommoditySystemNotify.lua` 广播 `BroadcastBuyUGCCommodityResultDelegate` / `BroadcastUseUGCCommodityResultDelegate` / `BroadcastBatchBuyUGCCommodityResultDelegate` | 系统 Buy/Use 结果委托本体存在（此前仅见回调函数形态）；订阅用委托 :Add，结算联动走 GS 侧 OnBuyUGCCommodityResult | A（源码） |
| **UGCRankSystem**（段位） | `AddRankProgress(PlayerKey, Count)` / `GetUGCRank(PlayerKey)` | **跨局段位**（引擎级，wiki《段位系统》）——与局内排行分层 | B |
| **UGCMailSystem**（邮件） | `GetMailList(UID)` / `IsMailSystemEnabled` | 离线奖励通道（段位/排行奖励发放） | B |
| 计分族 | `UGCLevelFlowSystem.LevelAddScore(TeamID, Score)` / `GameAddScore(TeamID, Score)` | 关卡分/游戏分累加（LevelSettle 同族） | B |
| 反挂机上报 | `UGCGameSystem.CollectPlayerAntiAFKData(UID, DataKey, DataValue)` | 结算数据收集（标准键：Kill / DamageAmount / TravelDistance / ReachedArchives） | B |
| 排行榜（官方 GamePart） | **RankingListManager**（`UGCGame/GamePart/RankingListManager/`，GlobalActor）：`UpdateScore(PC, UID, RankID, Score, IsIncremental)` 加分（PIE 有专用通道）/ `GetRankListData(RankID, Cycle)` 查榜 / `ClaimRankListAward` 领奖 / 6 变更委托——**平台级官方排行榜 GamePart**（跨局持久 + 榜单周期 + 好友榜 + 隐私设置，61+ 方法， 源码勘误：此前误标"项目内管理器"）；DFW 的 `UpdatePlayerRankingScore` 是它的项目内封装（大数值先 `tonumber(tostring(bn(...)))` 再入榜） | A（源码全列） |

**两层排行辨析**：平台榜单（RankingListManager GamePart，跨局持久+周期+领奖）vs 局内计分榜（GS 自管字段刷 UI，单局重置）vs 跨局段位（UGCRankSystem）——三层先定层级再选 API（gamepart-access.md §3 反查表）。

## 已知边界

- 大数显示务必 `tostring(bn(...))` 再格式化，直接拼 number 会出科学计数法（DFW 注释原话级教训）;
- 方案 A 的"金币"具体 ItemID 不同工程可能不同——从物品 CDO 或项目 Config 读，禁手编。
