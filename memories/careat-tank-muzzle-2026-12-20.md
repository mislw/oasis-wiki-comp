---
name: careat-tank-muzzle-2026-12-20
description: CarEat 裂地坦克（二阶 TK_Bind）适配与主炮通用炮口交接：A_hang/Muzzle 约定、三路弹道偏移、履带 SpeedY、染色槽 1、验收清单；未实机验收
metadata:
  node_type: memory
  type: project
  modified: 2026-12-20T15:10:00.000Z
---

2026-12-20 22:42 Codex 交接（来源：12-20 工作区/编辑器只读检查与用户讨论；未改代码/资源，未实机验收）。二阶坦克 `TK_Bind` 已有车身、常驻履带、九个挂件、六个副炮位。

**下一步顺序**：先统一普通主炮和连发的炮口 → 再接履带车速 → 验证染色与碰撞。

## 已接入与复用
- `Script/GameConfigs/CarModelConfig.lua`：`TankModel`、`TankMounts`、`MainTurret.MuzzleOffset = { X = -57.13, Y = 0.26, Z = -3.84 }`（主炮局部坐标，已与模型末端核对，旧资源可直接兼容）、`GetRuntimeModel`、`GetUnlockedParts`。
- 车型 ID 2，10~18 级；`UGCPlayerController:GrantCarModelsByLevel` 9→10 自动装备，读档保留原有合法选择；高等级存档可在战车面板选坦克；外观与成长分开，镜头已跟成长倍率，先保留默认视角。
- 交接时相关提交：CarEat 最近 `f54e0d72d4`，坦克资源 `cd30631657`，配置 `d0a769f267`。到公司先核对当前分支/工作区/编辑器资源，别覆盖已有炮塔改动（之后已有 `6ceeba1825` 冰能塔音效/合成规则提交，见 [[careat-progress-2026-12-20]]）。UGCProjects 只由用户本人提交推送。

## 主炮通用方案（待实现）
- 美术约定：`A_hang` 安装主炮，`Muzzle` 标在炮孔中心、朝炮管射出方向；皮卡客户端 `A_hang_cannon` 已有 `Muzzle` 骨骼；坦克 `A_hang_Tk_Turret` 是静态模型无插槽，可补 Muzzle Socket；若要后坐效果再提供骨骼主炮和开火动画。
- 建议在 `Script/Blueprint/UGCPlayerPawn.lua` 的 `BuildMainTurret`、`PlayMainTurretFire` 附近统一取点：优先有效标记，缺失时退回 `MuzzleOffset` 旧偏移；闪光/后坐/可见弹体/拖尾共用取点；不按车型 ID 写分支。
- 服务端主炮用静态模型，两车静态主炮均无 Muzzle；`GetCarBoneLocalLocation` 和 `Script/Common/PlatformTurret.lua` 的 Spawn 已说明专服车壳世界坐标可能滞后。取稳定局部基准，按实际挂点、父组件变换和发射朝向换算，成长倍率只算一次；保留 `d196320e3d` 的开火朝向锁定和沿弹道追平。
- 独立网格 `MainMuzzle` 或工具自动生成基准只是备选，尚未决定或验证；勿改共用骨架影响其他车。

## 三路弹道与炮口测量
- `Script/Blueprint/Prefabs/Projectiles/CarCannonShell.lua` 的 `GetMuzzlePoint` 仍用 `(326.5, -9.5, 165.4)` × 倍率，`EnlargeHitBox` 也用固定高度。
- `Skill_CarCannon` 蓝图起点另为 `(500, -9.5, 165.4)`。
- `Skill_CarRapidfire.lua` 和 `Script/Blueprint/Prefabs/Projectiles/BP_RepidfireShell.lua` 走另一条链，三路偏移 X=326、Y=-35/-20/-5、Z=423；需保留三路间距、伤害及射程规则，先测贴脸怪和隔墙，避免直接前移判定而漏怪或穿墙。
- 只读工具 `CarEat_MainMuzzleAudit.py`（编辑器 UE Python；`CASES` 为当日快照，每加一辆车就加一条）：行驶动画各采样 31 帧炮口无漂移；相对 MeshContainer，皮卡一阶约 `(625.66, -8.03, 194.55)` cm，坦克二阶约 `(929.90, -6.18, 54.83)` cm；共享骨架参考姿势与动画首帧按一阶折算相差约 61 cm；未计运行时父级偏移和贴坡，不能当实机命中误差。

## 其余待办与验收
- 履带 `A_hang_Tk_track` 的 `M_Tk_track` 当前 `SpeedY=-1`；验证材质实际滚动控制，补停车/前进/倒车/加速/展示台静止；车身动画仅本地驾驶员更新，检查旁观端。
- 染色 `ApplyCarModelTint` 只写槽 0，坦克主体 `MI_Material_001` 在槽 1，先核对母材质参数。
- 用测试存档做双端 PIE：9→10、18→19、手动切皮卡再切坦克、重生和重登；核对六个副炮、挂件、落车、地面接触、车辙和碾压范围；平地/贴坡/转弯/贴脸/墙边分别试普通炮和连发。
- 之前只做过编辑器检查及离线逻辑/数学验证，未通过坦克实机验收。

## 交接包
- Codex 交接包（2026-12-20 22:42）：`C:\Users\Administrator\.codex\visualizations\2026\12\20\01a29361-3895-7123-825a-eb09c5c21446\CarEat-Tank-20261220.zip`，含本交接文档、`CarEat_MainMuzzleAudit.py`、`Import-CarEat.ps1`、`index-row.tsv`、README。
  - 解压后把文件夹交给 Codex/Claude；或在 CarEat 项目根运行 `powershell -NoProfile -ExecutionPolicy Bypass -File <目录>\Import-CarEat.ps1`：校验项目根（叶子 `CarEat` + `CarEat.ugcproj`），按项目路径 SHA-256 前 12 位算 `CarEat-<key>`，把交接文档写进 `$env:CODEX_HOME`（或 `$HOME/.codex`）的 `oasis-project-cache/CarEat-<key>/planning/` 并按 `index-row.tsv` 追加 `planning.tsv` 行；已有文件不一致会中止。
- 两个 agent 的整理记忆与交接索引见 [[careat-progress-2026-12-20]]。

相关：[[careat-car-model-config]]、[[careat-camera-and-view]]、[[careat-carcannon-autotarget-damage]]、[[careat-car-movement-and-collision]]。
