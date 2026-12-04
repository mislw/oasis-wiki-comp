---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：AirDropManager（空投管理）
---

# GamePart：AirDropManager（空投管理）

> 注册：`RegisterGamePart("AirDropManager", "空投管理", "GP_AirDropManager_C", "", {})`——纯配置（GameMode 组）。
> 需求词：空投 / 补给投放。

## 用法

- 运行时 API 走 world-play.md 的 **`UGCAirDropManagerSystem`**：`GenerateAirDrop(ID, DroppingLocation, DroppingSpeed)` / `DestroyAirDrop(InsID)` / `GetAirDropItemList` / 配置查询 / 开始航线——注意 `UGCMiscFunctionSystem.StartAirDrop/StartNormalAirDrop` **已废弃指认本系统**；
- ⚠️ 占位状态：GamePart 本体为配置驱动（AirDropConfigsUGC 定时配置序号即 Misc 废弃 API 的 Index 参数），无独立 Lua 用法实例；MONSTER/RogueShooting 工程零调用。

## 关联

- `world-play.md`（空投主文档，API 全签名）
