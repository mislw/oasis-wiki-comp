---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：CircleManager（毒圈/信号圈）
---

# GamePart：CircleManager（毒圈管理）

> 注册：`RegisterGamePart("CircleManager", "毒圈管理", "GP_CircleManager_C", "", {})`——纯配置（GameMode 组），无 GlobalActor/PlayerComponent。
> 需求词：毒圈 / 缩圈 / 信号圈。

## 用法

- 配置驱动（编辑器毒圈配置 + `GP_CircleManager_C` Config），**运行时 API 走 world-play.md 的 `UGCCircleManagerSystem`**（StartCircle/PauseCircle/ResumeCircle/StopCircle——注意 Pause/Resume/Stop 是 RAG 补勘的新 API，机制文档此前漏）；
- ⚠️ **占位状态**：本 GamePart 无独立运行时 Lua 用法实例（引擎/配置侧驱动），用法全在 world-play.md；
- DefendOasis RAG 样本有圈相关证据（玩法层）。

## 关联

- `world-play.md`（信号圈主文档）
