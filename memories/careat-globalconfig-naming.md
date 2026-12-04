---
name: careat-globalconfig-naming
description: CarEat GlobalConfig 命名规范——PascalCase 全局名、不加 CONFIG_ 前缀，与赤壁/启灵一致
metadata:
  node_type: memory
  type: project
  originSessionId: c3e025e1-f2f7-4de0-b992-f167a5910366
  modified: 2026-12-03T03:55:54.336Z
---

CarEat 的 `Script/GameConfigs/GlobalConfig.lua` 是数值和开关的唯一落点，按功能分区（变身/驾驶/加速/碾压/贴坡/相机/场景/车痕/炮塔/怪物/动力核/主界面）。

**命名**：全局名用 PascalCase，不加 `CONFIG_` 前缀——和赤壁（`MaxPlayerCount`、`StageCostEnergy`）、启灵（`PlayerMaxCount`、`WarehouseMaxCapacity`）一致。2026-12-03 把全项目 127 个 `CONFIG_*` 批量改成 PascalCase（`TurretDamage`、`PlatformTurretClassPath`），跨 11 个 Lua 文件，纯改名、数值没动。

**Why**：CarEat 原来那批 `CONFIG_XXX` 是从 UGCPlayerPawn 顶部 86 个 local 原样搬过来的，全大写排一屏分不清；用户明确说过看不清。

**How to apply**：新增配置直接写 PascalCase 全局；Asset 路径类带 `Path`/`Paths` 后缀（`PlatformTurretClassPath`、`TurretMeshPaths`），避免和 `self.XxxClass` 这类成员字段混淆。改配置名要全项目替换，Lua 全局是运行时查表，漏改不会报编译错、只会 nil。

相关：[[careat-turret-shell-fx]]、[[careat-boost-skill]]
