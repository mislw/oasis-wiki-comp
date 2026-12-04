---
name: redcliff-coop-wave-reward-dropgroup
description: 赤壁合作挑战波次奖励空发修复：列名对齐 UGCDropGroup.DropGroupID，改走 DropItemsByGroup，PIE 2000 次抽样 70/30 吻合
metadata:
  node_type: memory
  type: project
  modified: 2026-11-17T01:51:41.796Z
  originSessionId: 4c10aa8c-0822-4222-b388-6487505c5c9b
---

2026-11-05/06 修赤壁合作挑战波次奖励「发了但为空」。

**根因**：`CoopStageWaveReward` 表里那一列原本叫 `DropID`，而代码/掉落组表用的是 `UGCDropGroup.DropGroupID`，引用对不上；发奖调的是旧接口 `DropItems(7)`，返回 0 种 → 空发。修正为：列名改 `DropGroupID`，发奖改 `DropItemsByGroup(groupID)`。

**对表口径（已核对）**
- `UGCDropGroup` 字段：`DropGroupID` / `Description` / `Type`（0=概率，1=权重）/ `DropGroupItemInfo`（数组，每条 `{DropID, Parameter}`）；条目里的 `DropID` 本来就该指向 `UGCDrop`，不用改。
- 合作挑战 12 层对应行 7~18，每行权重 70/30：`2001@70 + 3001~3012@30`。
- 链路：`CoopStageWaveReward.DropGroupID → UGCDropGroup.DropGroupID → DropGroupItemInfo.DropID → UGCDrop`。

**验证（PIE）**：`CoopChallengeManager:Init` 加载 60 条波次奖励 / 45 drops / 18 组；`group7` 解析 type=1、entries=2；`DropItemsByGroup(7)` 2000 次抽样 70.2% 宝石池 / 29.8% 非宝石池；`BuildWaveReward` 正常出奖，`DropItems(7)` 返回 0 证实旧接口是空发根源。**未覆盖**：完整进对局走到结算看实际到账与界面概率格子。

相关：[[coop-no-rogue-kill-enhance]]。
