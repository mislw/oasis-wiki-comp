---
name: ugc-levels-and-skills
description: 三种切关方案、刷怪四模板、怪物死亡全局消息；技能编辑器入口状态不能带 Sequence、RPC 不传 FVector；技能预览只列内置预设、Lua 不跑
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：ugc-level-switch-and-spawner

做"一张图多关卡/关卡切换"时，UGC 现有三条路（2026-11-17 查 wiki + 模板工程确认）：

1. **单图多区域**：同一 `UGCmap` 用坐标区分关卡，切关=传送玩家+启停刷怪组。改动最小、可任意回跳，但和"每关一张场景"字面不符。
2. **子关卡 + 蓝图加载**：关卡窗口把子关卡加载方式设为 `LoadByBP`，`GameplayStatics.LoadStreamLevel(self,"NewMap01",true,false)` / `UnloadStreamLevel`。坑：子关卡里的出生点用 `FindPlayerStartByBornPointID` 取不到，出生点建议放主关卡或加 Tag 用 `GetAllActorsWithTag`。
3. **官方关卡流**：`UGCLevelFlowSystem.EnableLevelFlow(path)` + `UGCLevelActorMgr`（DS 生成，管关卡数/顺序/通关条件）+ 每关一个 `UGCLevelActor`（通关分数、传送类型：传送点/自动传送，传送点 ActorTag=`teleport`）。切换 API：`GoToNextLevelForAllPlayers` / `GoToNextLevelForOnePlayer`、`LevelAddScore`、`GetCurrentLevelStage`、`GetTotalLevelCount`、`LevelSettle`、`GameSettle`。**只支持线性下一关，不能自选跳关**；范例见 `Template_RogueShooting`（MapMode=0 也能用）。

**官方刷怪**：`BP_UGCMobSpawner` 四种模板（波次 / 路点 / 区域触发 / 存活数量），基类 `AUGCMobSpawner` 提供 Range/Height/MaxAliveCount/SpawnCD/生成数量区间的通用参数；脚本可用 `SpawnMob(Class)`、`OnMobSpawn`、`CustomSpawnMob`，管理器 `BP_UGCMobSpawnerManager` 有 `StartSpawnerManager` / `ResumeSpawnerManager` / `SetMobConfigOverride` / `OnAllMobDie`。**"整堆清空后再倒计时重刷"官方没有现成开关**，可用波次刷怪点（Wave Delay + 全灭检测）或自己按 `PostBeKilled` 统计存活数。

**怪物死亡全局消息**：`UGCGenericMessageSystem.Messages.UGC.MobPawn.PostBeKilled`，`ListenGlobalMessage(self, Msg, self, self.OnMobDie)`（TopDownSurvivor `BP_SpawnerManager` 用法），适合做掉落钩子。受击飘字官方有 `UGC.DamageNumber`，世界 3DUI 用 `UCustomWidgetComponent`。

相关：[[careat-main-line-levels-2026-11]]、[[careat-scene-map-ownership]]。

---

## 附录：ugc-skill-editor-preview-limits

在技能编辑器里"什么都看不到"通常不是资产坏了，是预览本身的能力边界。

1. **预览 Actor 只能选内置预设**：`SPreview Actor Setting` 里的 `Actor类型` / `施法目标蓝图` 只列几个内置项（默认人形 + `BP_UGC_GeneralStart`），不扫工程蓝图，选不到 `BP_CarTurretPawn` 这类自己的资产。
2. **模型是运行时加载的也看不到**：`BP_CarTurretPawn` 的网格由 Lua `SetTurretType` 在运行时按类型挂，编辑器预览不跑 Lua，就算选中也是空壳。同理，凡是"模型/特效路径写在 Lua 词串里"的 Actor，编辑器里都看不到它的真身。
3. **粒子任务要有选中目标才生成**：`PESkillTask_SpawnParticle` 的 `SpawnTarget = SelectTarget` 时，没选到目标就不生成；预览里要先把 `施法目标蓝图` 放一个靶子。
4. **技能 Lua 在预览里基本不执行**：`DoDamage` 里 `UGCGameSystem.IsServer()` 为假直接 return，所以靠 Lua + RPC 做的表现（比如电弧 `MulticastRPC_PlayLightningBeam`）在编辑器预览里永远不会出现。

**打开页签的正确姿势**：`ue.pskill_open_skill_asset(path, True)` 会打开并锁定目标技能，但技能编辑器窗口的页签不一定马上出现，要再调一次 `ue.update_ui()`（或重开一次）才会看到 `编辑<资产名>` 标签；它同时可能弹出一个独立的蓝图默认值窗口，那个不是技能编辑器面板。

**headless 限制**：这个 MCP 跑在 headless 模式，`desktop_mouse_click` 会被 `POLICY_DENIED` 拒绝，UE 编辑器又没有 UIA 树（`desktop_snapshot` 只有一个 window 节点），所以任何需要点鼠标的编辑器操作都得交给用户。

**Why**：用户在预览里看不到炮塔/特效时会以为资产做坏了，实际是预览不支持。
**How to apply**：要验证塔的技能/特效一律走 PIE；在编辑器里只核对时间轴、任务属性和资产引用。

相关 [[careat-turret-lightning-skill]]、[[ugc-pie-verification-pitfalls]]、[[skill-editor-state-machine-pitfalls]]。

---

## 附录：skill-editor-state-machine-pitfalls

2026-11-09 CarEat（吞噬战车）战车炮击技能实操结论，重做技能时必看：

**Why:**
- 带 Sequence 的状态设为入口 → 技能 OnApply 时 `UPersistEffectWithState::EnterState` 原生断言崩 DS（PersistEffectWithState.cpp:628）。官方标准结构：入口 Normal（无序列）-(PESkillEvent_Skill)-> CastSkill（序列）-(PESkillEvent_SequenceEnd)-> 技能退出（参照官方模板 BP_Skill_MGL、BP_Skill_SpawnFireWork）。
- `pskill_add_transition` 会自动创建一个类型正确的默认事件，再手动 add_transition_event 会变双事件；删除迁移/事件后 UID 重编号，每次操作前重读。
- 「发射抛体」Task 的 ProjectileClass 为空 = 静默不发射（最常见“没效果”原因）；Section 要拖到 0 秒。
- `UnrealNetwork.CallUnrealRPC_Multicast` 传 FVector 参数会把 DS 打崩（CallLuaUnrealRPC_Multicast 致命错误）→ 只传 int/float/bool/string，客户端重组向量。
- 1.39 编辑器 UGCAskQ 已改为 streamable HTTP（POST http://127.0.0.1:12463/mcp，Accept 带 text/event-stream，Mcp-Session-Id 复用），不是 SSE /sse；helper 脚本在 C:\Users\Administrator\.codex\tmp\mcp_call.mjs 和 pie_ctrl.mjs。PIE 启动必须 simulation_platform=mobile。
- 编辑器面板（状态列表/UMG 设计器）不随接口改动刷新 → 关页签重开；改完 .uasset 可靠生效 = 重启编辑器。

**How to apply:** 重做/做新技能先对照官方模板结构照抄状态机；用 pskill_* 接口批量配置时带 plan、每次增删后重读；教学场景让用户自己点 UI，MCP 只做只读排查。见 [[careat-car-anim-reference-asset-list]]。
