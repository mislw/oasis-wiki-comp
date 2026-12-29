---
name: careat-performance-test-2026-12-25
description: 12-25 CarEat 实机性能测试（PIE LogLiteStats）：常规 16 怪 DS 6.5ms / 客户端 118fps；DS 随近身活怪数线性涨到 128 只 ~30ms（ActorTick 主导）；MainUI:Tick 0.285ms/帧；KillHurtParticles 20Hz + 告警 1200 行/分；MCP 探针造成客户端假卡顿尖峰
metadata:
  node_type: memory
  type: project
  originSessionId: 4bafe6c4-a14a-4208-98ce-44a67dab6360
  modified: 2026-12-25T02:54:35.379Z
---

# CarEat 性能实测（2026-12-25，pulled from PIE LogLiteStats）

对应上一轮静态审计 [[careat-performance-audit-2026-12-20]]。本轮只测不改代码。

## 测量通道
- 解码 `LogLiteStats: compressed:`（base64+zlib）里的 `---Stat DSUGC` / `---Stat CLIENTUGC` / `---Stat DSGlobal_Timers` / `---HList UGCStats`；脚本在 `D:\tools\tmp-perf-1225`（clseries.py 等）。
- DSUGC 字段：Load = AvgTickDelta/33.3ms（DS 30Hz），AvgTickDelta=每帧 CPU ms；CLIENTUGC 同名字段不含 Frames；客户端 AvgTickDelta≈GT。
- 客户端 Lua 计时用 `os.clock()`（`GetTimeSeconds` 同帧缓存不可用）。`UGCUIManager.UIList["Main"].Instance:Tick(nil,0)` 可微基准。

## 实测数据（DS，RemoteDS PIE）
- 常规 16 怪（ActivateDistance=12000 仅 1 刷怪点激活）：6.4–7.8ms，Load ~20%，ActorTick 3.0–4.3ms，ActorCount ~1100。
- 压测（只内存改 MonsterSpawnConfig.ActivateDistance，MaxMonsters 固定 128）：32 只远处 10–13ms；80 只 18–24ms；127–128 只 26–44ms（Load 80–130%，ActorTick 15.6–26.5，CHTick 6.7–11.9，LineTrace 5508/30帧，Sweep 2516/30帧，AITick 0.73，GC 1.22）。远处不动怪 ≈0.2ms/只。
- 现场玩家走到 2 个刷怪点附近（28 只怪活着）：10:53 DS 16–20ms（Load 50–59%），ActorTick 10.7–13.7ms，ActorTick 次数 86 / CompTick 次数 371，ActorCount 1177。近身作战怪约 0.4–0.5ms/只，比远处贵。
- 结论：DS 成本随「玩家附近活怪数」线性涨，主要吃在 ActorTick（怪物 ReceiveTick 0.2s CheckRetreat + 引擎 AI/移动），远处怪不休眠；MaxMonsters=128 撑满 ≈30ms 逼近 30Hz 33ms 预算。
- 未改的热点：MonsterBase.CheckRetreat 里 pcall 玩家 Capsule:GetScaledCapsuleRadius；UGCPlayerPawn.UpdateCarRam 每怪每 0.1s 两次 GetGameAttributeValue(...,"Health")；UGCGlobalDamageCalculation 每次伤害 3 条 print（本局无战斗未触发）。

## 实测数据（客户端 PIE）
- 常规基线：~118fps（GPU 8.3–8.4ms 为瓶颈，GT 6.5–7ms，RT 1.3，Actors 1052，ActorTick 数 39，CompTick 数 142，CPU 130–140%）。
- 28 只近身怪：~87fps（GT 11.4ms，RT 2.0，GPU 11ms，Actors 1087，ActorTick 数 57，CompTick 数 260）。
- HList（119 帧样本）：WorldTickTime 3.3ms/帧，其中 UGCPlayerPawn_C ≈0.9ms/帧、UGCPlayerController_C ≈0.3ms/帧、MonsterSpawner_C 15 个共 0.13ms/帧、Normal_5_C 15 只 0.13ms/帧。
- Lua 微基准：MainUI:Tick 0.285ms/帧（其中 4 个技能按钮每帧 GetWidget 0.004ms×4 + UpdateCD 0.023ms + UpdateNum 0.008ms，全部无变化检测、无条件写 SetColorAndOpacity/SetVisibility/SetIsEnabled/SetDynamicMaterial/SetText）。
- UGCPlayerController KillHurtParticles（0.05s 定时器）：单次 0.009ms 不高，但每次全场景 GetAllActorsOfClass(Emitter) → 稳定 1200 行/分钟（20/s）`GetComponentsByClass WARNING InActor is invalid` 刷屏。客户端 FullLog 到 10:47 已 222MB/111 万行，主要是官方日志（每帧 UpdateMarkLocalData）；我们的 SetTimer/ClearTimer 首 8 分钟各 1876 条，之后 20–130/分钟。
- 客户端 250–540ms 单帧尖峰全在 TickDispatch，日志对应收到 `mcp_result {"action":"probe"/"doluastring","target":"ds"}` 的 UGCLuaConsoleMsgHandler RPC —— 是 MCP 控制台探针造成（别当玩法卡顿；自己 doluastring 也会造 70–270ms 尖峰）。
- 未压到：战斗/开火/碾压/吞噬/飘字/掉落/抽炮塔 UI；PIE GPU 数值不代表手机。
