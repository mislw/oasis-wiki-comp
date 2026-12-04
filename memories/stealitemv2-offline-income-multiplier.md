---
name: stealitemv2-offline-income-multiplier
description: 启灵离线收益倍率口径：老板拍板用综合收益倍率 nBrainCoinMultiple，六项全算
metadata:
  node_type: memory
  type: project
  originSessionId: d396d253-d1fc-45eb-8940-5d4c4ae1e038
  modified: 2026-11-30T00:34:19.036Z
---

启灵离线收益（`UGCPlayerController:SettleExitCoins`）的倍率口径 2026-11-30 由老板确认：用综合收益倍率 `nBrainCoinMultiple`，不是只算轮回那部分。包含六项：轮回（每档）、轮回秒产档位、双倍金币商品（1011）、声望解锁房屋、财富狂飙台（1015）、图鉴集齐。

这个字段本身就是"玩家看到的收益加成"（MainUI 的"收益加成:+X%"同源）：秒产档位在 `StartRebrith` 时按当时基地秒产算好加进去，其余各项在购买/解锁时直接累加，存档随 `nBrainCoinMultiple` 落盘。

2026-11-29 晚的提交 2c3acec2e 曾改成只按轮回重算（新增 `GetRebirthCoinBonus`，遍历 `nRebirthCount` 累加配置倍率+档位），11-30 已回滚为 `(1 + self.nBrainCoinMultiple)`。别再改成只吃轮回。

**Why:** 只算轮回会让老玩家的双倍/房屋/狂飙/图鉴加成在离线收益里丢失，和玩家在主界面看到的收益加成对不上。
**How to apply:** 改离线收益公式直接用 `nBrainCoinMultiple`；要拆分展示各加成来源时另做逐项计算。相关：[[stealitemv2-mutation-offline-gaps]]、[[stealitemv2-project-context]]。
