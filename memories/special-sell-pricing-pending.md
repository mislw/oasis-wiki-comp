---
name: special-sell-pricing-pending
description: 每日特惠定价口径待确认（龙玉组1:50折算、招募券约24倍溢价）；手动刷新已定为每日4次×400元宝
metadata:
  node_type: memory
  type: project
  modified: 2026-10-26T00:50:02.877Z
  originSessionId: 04d5c19e-30f1-4a40-b158-b643c1e88b2d
---

2026-10-21 排查"特惠扣费感觉有问题"，确认扣费代码与界面一致（按 CostItemCount 扣、按 Award.Count 发），但价格配置有明显不一致，等罗定口径后再改表：

- `Asset/Data/Table/SpecialOffer/Table_SpecialSell` 的 1–17 行收元宝(1002)、18–34 行收龙玉(1001)，同奖励价格严格按 **50 元宝 = 1 龙玉** 折算；而游戏内龙玉兑元宝是 100:17000（约 150–170 元宝/龙玉），龙玉组比元宝组贵约 3 倍。
- 英雄招募券最夸张：招募系统补券价是 **1 龙玉/张**（UGCShop 9000017，补券弹窗硬编码"缺 N 张扣 N 龙玉"），特惠却卖 5 张 120 龙玉（24 龙玉/张，约 24 倍）。
- 每日随机池混着两种货币，玩家只有一种货币时会出现整页买不了的情况（可能想加货币过滤）。
- 另：`Icon_Item_01` 当前美术内容是鸡腿（可能被误替换），特惠卡片价格图标已改运行时按货币取图，不再依赖它。

相关功能现状（2026-10-26 核对代码）：

- **手动刷新已改为每日 4 次、每次 400 元宝**：`GlobalConfig.DailySpecialSellManualRefreshCount = 4`、`SpecialSellRefreshCost = 400`、`SpecialSellRefreshCostItemID = GoldCoinObjectID`；`UGCPlayerController` 按 `nDailySpecialSellManualRefreshCount` 跨天重置并把已用次数同步客户端置灰（`8dfef0b5b` 10-22 先定 1 次×400，`ad41ad4ee` 10-23 改 4 次，`46da385b1` 加每日刷新后灰色蒙版）。
- 文档口径与实现不一致：`特惠商店功能说明.xlsx` 写 5 次/天，商业化表写 4 次/天 × 1000 元宝/次；当前以用户拍板的 4 次 × 400 元宝为准，如需对齐由策划确认。
- 价格图标随货币显示（`Preferential_Item2.lua`）。
