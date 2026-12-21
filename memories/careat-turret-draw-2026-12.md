---
name: careat-turret-draw-2026-12
description: TurretDraw.lua 按品质表现、稀有停留、Ready 呼吸提示、Wwise 事件、GlobalConfig 新键
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

2026-12-19 的十连抽奖演出：`Script/UI/TurretDraw.lua`，十连结果按品质做不同表现（取真实奖励 item ID / UGCObject 品质，`TurretConfig` 兜底）。

- 普通停留约 0.36s（`GlobalConfig.TurretDrawStepSeconds=0.36`），稀有约 0.52s（`TurretDrawRareHold` / `TurretDrawRareQuality` 在 GlobalConfig 炮塔十连展示分区 459 起）。
- 可抽提示：`ScaleOnce / ReadyScalePlayed`——`ReadyArc / Seam` 持续呼吸，`TurretDrawReadyPeriod` 1.2s。`ScaleOnce` 只放大到 110% 一次（`ReadyScalePlayed` 防重复）。
- Wwise 事件：`TurretGateOpen / TurretDrawCommon / TurretDrawRare / TurretGateClose`。
- GlobalConfig 新键需重启客户端生效。
- 奖池本身以 `UGCLottery.uasset` 实表为准，别拿记忆里的历史状态当现状；抽奖闭环与面板见 [[careat-turret-gacha-loop]]。
- 六品质 `TurretConfig.ItemIDByQuality` / `TierByTypeQuality` 以及 `GetTypesAtQuality(nQuality)`（见 [[careat-turret-add-type-sop]]）。

相关 [[codex-rollout-2026-12-19T07-46-30-Vrxi-careat_turret_draw_ui_and_large_asset]]。
