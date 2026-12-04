---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：EMPZone（电磁干扰区）
---

# GamePart：EMPZone（电磁干扰）

> 注册：`RegisterGamePart("EMPZone", "电磁干扰", "GP_EMPZone_C", "", {})`——纯配置（GameMode 组）。
> 需求词：电磁区 / EMP / 干扰区。

## 用法

- 运行时 API 走 world-play.md 的 **`UGCEMPZoneSystem`**（类名 UGCEMPZoneManager）；
- ⚠️ 占位状态：GamePart 配置驱动，本地模板零调用实例，无独立 Lua 范式。

## 关联

- `world-play.md`（电磁区节）
