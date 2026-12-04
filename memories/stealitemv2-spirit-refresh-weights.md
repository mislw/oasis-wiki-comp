---
name: stealitemv2-spirit-refresh-weights
description: 启灵灵俑/品质1刷新池的固定概率：石纹鹿 1006 30%/买后60%，红冠鸡 1001 12%，配置在 GlobalConfig
metadata:
  node_type: memory
  type: project
  originSessionId: 8fd84e91-4f4b-43d4-9199-eb7648088fd8
  modified: 2026-11-30T01:21:08.228Z
---

2026-11-26 给灵俑池和品质 1 刷新池加「指定物品固定概率」，表一格没动，全在 Lua。

**配置（`GlobalConfig.lua`）**：
```lua
BrainRefreshItemFixedProbability = { [1001] = 0.12 }         -- 红冠鸡，品质1刷新池
SpiritDollItemFixedProbability = { [1006] = 0.30 }           -- 石纹鹿，凡兽灵俑池
SpiritDollItemFixedProbability_Buy = { [1006] = 0.60 }       -- 买幸运加成后
```
策划要调只改这三行。

**实现**：
- `BrainItemManager.lua` 的 `ApplyFixedPoolProbability`（约 :487）：池子建完后重算权重——配了的取绝对值，剩下 5 只按原比例分剩余份额。
- `Action_GameStart.lua` 的 `ExpandFixedProbabilityConfig`（约 :27）：装配刷新队列时，有独立概率的品质池按百分点展开成权重队列（品质 1 从 5 项变 100 项：12 个 1001 + 22×4），没配的品质保持原来的均匀抽。

**结果**：凡兽灵俑普通 30 / 31.5 / 17.5 / 10.5 / 7 / 3.5；买后 60 / 15.25 / 10.25 / 6.75 / 4.5 / 3.25。PIE 2 万次抽样偏差都在 0.5 个百分点内；对局日志 `FillRefreshArray 1` 队列正好 100 项。

**口径待确认**：红冠鸡 12% 是按「现状 20% 砍 40%」算的；如果策划说的是相对表里 0.45 砍 40%（落 27%），把配置改成 0.27 即可。

**副作用**：品质 1 一轮 100 次刷新才重填，同一只可能连刷甚至背靠背，原来 5 只绝不重样；其他品质、其他 7 阶灵俑不受影响。

相关 [[stealitemv2-project-context]]、[[qiling-coop-guard-tuning-2026-10]]。
