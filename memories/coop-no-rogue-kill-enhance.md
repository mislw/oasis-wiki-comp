---
name: coop-no-rogue-kill-enhance
description: 合作挑战不做历战强化；CoopStage 表 KillPercentTarget 已于 2026-10-20 删除，主线 Stage 表仍保留
metadata:
  node_type: memory
  type: project
  originSessionId: 1c64c5fa-0663-4fce-98b0-8c061a53dd9c
  modified: 2026-10-20T08:10:16.288Z
---

2026-10-20 用户明确决定：合作挑战的关卡不需要历战强化，已清理：

- `Struct_CoopStage` 与 `CoopStage` 表删除 `KillPercentTarget` 列（原 12 层均填 `3|6|8`）。
- `CoopChallengeManager:ParseStageConfig` 不再解析 `tbKillPercentTarget`。
- `UGCGameMode:StartCoopStage` 不再算击杀节点，成员 `tbKillMonsterCountTarget` 置空；`OnCoopMonsterKilled` 不再触发 `NormalRogueStrengthen`。
- `Stage_MainUI:SetStageID` 在合作战斗内折叠 `Avatar_Enhance_Container`（历战强化 UI 条目）。
- 主线单人 `Struct_Stage` / `Stage` 表的 `KillPercentTarget` 与历战强化逻辑保持不变。

**Why:** 合作模式与主线的关卡表是分开的，容易误把主线历战配置当成合作残留重新加回去。

**How to apply:** 后续改合作关卡或战斗流程时，不要再引入 KillPercentTarget/历战节点；合作内的强化卡只能来自宝箱等既有来源。相关：[[ugc-editor-cache-and-refresh]]、[[ugc-custom-datatable-creation]]。
