---
name: ugc-level-switch-and-spawner
description: UGC 多关卡切换三条路（单图区域/子关卡 LoadStreamLevel/官方关卡流 UGCLevelFlowSystem）与官方刷怪点四种模板、怪物死亡全局消息
metadata:
  node_type: memory
  type: reference
  originSessionId: 542f55b2-f606-4002-a70a-12549c2e45d2
  modified: 2026-11-17T02:05:48.993Z
---

做"一张图多关卡/关卡切换"时，UGC 现有三条路（2026-11-17 查 wiki + 模板工程确认）：

1. **单图多区域**：同一 `UGCmap` 用坐标区分关卡，切关=传送玩家+启停刷怪组。改动最小、可任意回跳，但和"每关一张场景"字面不符。
2. **子关卡 + 蓝图加载**：关卡窗口把子关卡加载方式设为 `LoadByBP`，`GameplayStatics.LoadStreamLevel(self,"NewMap01",true,false)` / `UnloadStreamLevel`。坑：子关卡里的出生点用 `FindPlayerStartByBornPointID` 取不到，出生点建议放主关卡或加 Tag 用 `GetAllActorsWithTag`。
3. **官方关卡流**：`UGCLevelFlowSystem.EnableLevelFlow(path)` + `UGCLevelActorMgr`（DS 生成，管关卡数/顺序/通关条件）+ 每关一个 `UGCLevelActor`（通关分数、传送类型：传送点/自动传送，传送点 ActorTag=`teleport`）。切换 API：`GoToNextLevelForAllPlayers` / `GoToNextLevelForOnePlayer`、`LevelAddScore`、`GetCurrentLevelStage`、`GetTotalLevelCount`、`LevelSettle`、`GameSettle`。**只支持线性下一关，不能自选跳关**；范例见 `Template_RogueShooting`（MapMode=0 也能用）。

**官方刷怪**：`BP_UGCMobSpawner` 四种模板（波次 / 路点 / 区域触发 / 存活数量），基类 `AUGCMobSpawner` 提供 Range/Height/MaxAliveCount/SpawnCD/生成数量区间的通用参数；脚本可用 `SpawnMob(Class)`、`OnMobSpawn`、`CustomSpawnMob`，管理器 `BP_UGCMobSpawnerManager` 有 `StartSpawnerManager` / `ResumeSpawnerManager` / `SetMobConfigOverride` / `OnAllMobDie`。**"整堆清空后再倒计时重刷"官方没有现成开关**，可用波次刷怪点（Wave Delay + 全灭检测）或自己按 `PostBeKilled` 统计存活数。

**怪物死亡全局消息**：`UGCGenericMessageSystem.Messages.UGC.MobPawn.PostBeKilled`，`ListenGlobalMessage(self, Msg, self, self.OnMobDie)`（TopDownSurvivor `BP_SpawnerManager` 用法），适合做掉落钩子。受击飘字官方有 `UGC.DamageNumber`，世界 3DUI 用 `UCustomWidgetComponent`。

相关：[[careat-main-line-levels-2026-11]]、[[careat-scene-map-ownership]]。
