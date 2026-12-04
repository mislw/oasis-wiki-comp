---
name: redcliff-maincity-level-fields
description: RedCliff 主城等级表新增字段语义、UnlockTowerIDs 已删除与塔解锁单一来源
metadata:
  node_type: memory
  type: project
  originSessionId: 668fea41-5965-4c38-a4a7-e00ec18523f1
  modified: 2026-10-27T00:22:50.652Z
---

RedCliff `MainCityLevel` 表（`Asset/Data/Table/Building/StructuresUpgrate/MainCityLevel`）：

- 新增 `ConditionKingLevel`、`ConditionBuildingLevel`、`UnlockDesc`。第 N 行描述 N 级本身；`LevelUpItem` 是例外（第 N 行 = N→N+1 消耗）。界面在当前 L 级读第 L+1 行显示升级条件/下一级解锁；当前侧汇总 1..L。
- 条件填 0 表示无要求，UI 隐藏该行。
- 塔解锁等级唯一来源是 `Tower.UnlockMainCityLevel`；`MainCityLevel.UnlockTowerIDs` 已于 2026-10-27 从 `Struct_MainCityLevel` 删除（删除前全项目无消费者，旧值与 Tower 表实际配置不一致）。
- `UGCGameState` 启动时缓存 `tbMainCityLevelConfig`；改表后必须重开 PIE 才能看到新值。

相关：[[oasis-context-locations]]、[[ugc-editor-cache-and-refresh]]
