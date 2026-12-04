---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：AirAttack（空袭）
---

# GamePart：AirAttack（空袭）

> 注册：`RegisterGamePart("AirAttack", "空袭", "GP_AirAttack_C", "", {})`——纯配置（GameMode 组）。
> 需求词：空袭 / 炮击区域。

## 用法

- 运行时 API 走 world-play.md 的 **`UGCAirAttackSystem`**（类名 UGCAirAttackManager）；
- ⚠️ 占位状态：GamePart 配置驱动 + world-play.md 承载用法，本地模板零调用实例，无独立 Lua 范式。

## 关联

- `world-play.md`（空袭节）
