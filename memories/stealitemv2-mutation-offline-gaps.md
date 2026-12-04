---
name: stealitemv2-mutation-offline-gaps
description: 启灵两处已审计但未落地的口径缺口：异变系统（物品行缺失）与离线收益（仍是偷鸡1老公式）
metadata:
  node_type: memory
  type: project
  originSessionId: 4ab58dcb-fa26-4f6b-9c3b-eda61619c557
  modified: 2026-11-30T00:34:19.068Z
---

2026-11-02 审计确认的两处「文档要求 vs 代码现状」缺口，均未改动、待拍板：

- **异变（彩绘×2 / 青花×3 / 赤玉×4）**：在线数值文档定义 56 只灵兽均可异变（含 8 只共护限定），功能拆分也把它列为灰度版本「已完成」。但表里没有 1101–1356 三段异变物品行；三条产出链路中启灵 7% 概率会静默失败、直接刷新和共护协助退回原物品（异变被吞）；UI 的异变前缀与标识永远不触发。10-23 审计只比对了概率数值，漏了物品行缺失。两条落地路线：补 56×3 条异变行（改动小），或改 MutationType 倍率模型（涉及产出/存放/偷取/离线/UI/出售，工作量大），需先和黄哥/策划定口径。见 [[stealitemv2-project-context]]。
- **离线收益**：2026-11-28 起已重做为 `SettleExitCoins`（品质系数八档 + 8 小时上限 + 倍率商品），老 `GetExitCoins` 不再走。倍率口径见 [[stealitemv2-offline-income-multiplier]]。

**Why:** 这两块都容易被误认为「已对齐」（异变概率对过、离线收益没人报 bug），但实际未生效或公式不对，排期时应单独列项。
**How to apply:** 异变先找策划/黄定「补物品行」还是「MutationType」；离线收益先定用哪套系数（倾向文档「离线收益」页），再改 `GetExitCoins` 与 `PlayerMaxExitTime/PlayerClearExitTime/PlayerExitMulti`。相关移速/共护口径见 [[ugc-stealitemv2-move-speed]]。
