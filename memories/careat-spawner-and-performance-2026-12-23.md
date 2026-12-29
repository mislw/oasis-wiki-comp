---
name: careat-spawner-and-performance-2026-12-23
description: CarEat 距离动态刷怪 MonsterSpawnManager + CrowdManager.MaxAgents 150 根因；回收不触发击杀奖励；12-24 回归优化与性能实测衔接
metadata:
  node_type: memory
  type: project
  modified: 2026-12-29T01:34:31.251Z
  originSessionId: da78616e-f46d-42cc-a4ce-15bbc707ee40
---

# CarEat 距离动态刷怪与性能优化（2026-12-23~25）

**距离动态刷怪（12-23，Codex，PIE 验证）**
- 文件：`Script/Common/MonsterSpawnManager.lua`；配置 `GlobalConfig.MonsterSpawnConfig = { ActivateDistance=12000, CheckInterval=0.5, RecycleDelay=10, MaxMonsters=128 }`。
- 行为：按玩家距离激活出生点怪物，离远了回收；每槽独立冷却；按 per-spawner 实例记账（地图流式加载会复用 StageID/PointID，不能按表行全局记）。
- 根因坑：CrowdManager `MaxAgents` 默认 CDO 150，第 151 只怪起不移动——不是寻路/AI 问题。超过上限前必须停刷或回收。
- 回收直接销毁/停用怪，不清 ownership 就不会走正常击杀流程，**回收不触发击杀奖励**（不掉动力核/经验），这是设计口径。
- 顺带修 `UGCGlobalDamageCalculation`：把 AI controller 当 PC 读 `bCarAttrInited`，要 `IsPlayerController()` 守卫；血条 nil 玩家 key 与服务端 persist 组件也要判空。
- 刷怪表仍是 `Stage_MonsterSpawner`（[[careat-drop-spawner-and-core-id-2026-12]]）。

**12-24 回归与优化（Codex）**
- 怪物 registry、共享碰撞 `GameState` 一次性初始化、换车复用炮塔 Actor。
- `CarModelSwitchDelay` 0.3 → 0.10；回弹 0.24；当时 WorldTickTime 18.82ms。

**12-25 性能实测（Claude）**：见 [[careat-performance-test-2026-12-25]]（16 怪 DS 6.5ms、28 近身怪 16–20ms、128 只 ~30ms、ActorTick 主导、KillHurtParticles 20Hz 告警）。
- 12-20 静态审计热点清单见 [[careat-performance-audit-2026-12-20]]。

相关：[[careat-carcannon-autotarget-damage]]、[[careat-progress-2026-12-29]]
