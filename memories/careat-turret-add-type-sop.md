---
name: careat-turret-add-type-sop
description: CarEat 新增炮塔种类的标准流程（表/配置/运行时/界面/验证），文档在 D:\tools\careat-docs\炮塔新增与接表流程.md
metadata:
  node_type: memory
  type: project
  originSessionId: c3e025e1-f2f7-4de0-b992-f167a5910366
  modified: 2026-12-08T07:26:01.445Z
---

以后再出炮塔，照流程走，别从头摸底。

**入口文档**：`D:\tools\careat-docs\炮塔新增与接表流程.md`（工程外，按 [[file-placement-rules]] 放）。

核心五步（文档 2026-12-04 已重写为 v2，按"参数放哪 → 七种塔进度 → 六步 → 验证 → 坑"组织）：
1. `Car_Turret` 表加一行（`Type/Range/Radius/SkillValue/SkillCD/BurstCount/Icon/Des`），`TurretConfig.lua` 自动解析，不用改代码。
2. 脚本按类型分支：模型/动画/朝向/炮口特效进 `BP_CarTurretPawn` 顶部那几张 `XxxByType` 表；新机制复用现有索敌/转向/锁定流程。
3. 可选：`GlobalConfig` 补 `TurretDamage`（兜底）、`TurretExplosion[type]`；`BP_TurretShell.ShellFx[type]` 补飞行特效。注意 `TurretMuzzleFx` 是 `BP_CarTurretPawn` 里的 local 表，不在 GlobalConfig。
4. 界面：卡片按 `Type` 升序自动生成，但 `TurretTotalCount`（库存上限，缺了=装不上）、`TurretTierColor`、`ShowcaseTurretMeshByType` 都要按 ID 补。
5. `ReferenceAssetList.txt` 登记所有 Lua 里写死的路径。

**做 4~7 号塔前的四个卡点**（2026-12-04 核对代码得出）：卡片上限 `TurretMaxCard=5` 会截断第 6/7 张（WBP 只有 5 张卡，卡底图 `TP_CardBg1..5` 要美术补）；`TurretTotalCount/TurretTierColor` 只配到 5；360°/120° 射界会被炮位 60° 优先规则卡死，要改 `GetSectorConfig` 让表值对这类塔覆盖炮位；专属参数没统一位置，建议收敛成 `TurretParamsByType`。

验证铁律：改表 → 重开 PIE；改 Lua 函数体 → `restartclient`，`reloadlua` 不换老闭包（见 [[ugc-editor-cache-and-refresh]]）；图标被卡底盖住要显式 `SetZOrder`（见 [[careat-turret-shell-fx]]）。

欠账：2026-12-08 起库存数量已接 VirtualItemManager（物品 ID 映射在 `TurretConfig.ItemIDByType`），卡片底色/名称仍写在 TurretPanel.lua，类型多了应搬进表。闭环细节见 [[careat-turret-gacha-loop]]。

2026-12-04 起另有「一塔一蓝图 + 公共 Lua 基类」的改法在议，见 [[careat-turret-base-class-plan]]；在那之前本文的「按类型分支」流程仍是现役做法。
