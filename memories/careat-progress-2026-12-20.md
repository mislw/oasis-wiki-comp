---
name: careat-progress-2026-12-20
description: CarEat 12-19~12-20 进展与交接索引：CarPanel 组件化、裂地坦克适配、五座炮塔模型/减面/图标/特效/冰能塔音效、性能审计、交接包与公司开工核对
metadata:
  node_type: memory
  type: project
  modified: 2026-12-20T15:10:00.000Z
---

2026-12-20 23:00 快照：CarEat HEAD `6ceeba1825`（与 `origin/master` 同步），工作区只有 `Thumbnail.png` 的编辑器副作用改动。12-15~12-19 提交见 [[careat-progress-2026-12-19]]。

## 交接文档与专题记忆
- 裂地坦克适配与主炮通用炮口（下一步）：[[careat-tank-muzzle-2026-12-20]]。
- 战车面板 CarPanel 组件化：[[careat-car-panel-componentization-2026-12-19]]。
- 性能优化审计（仅静态，未改代码）：[[careat-performance-audit-2026-12-20]]。

## 12-19 ~ 12-20 进展
- 战车 UI：`CarPanel` + `CarModelItem`/`CarStatRow` 组件化并接主界面入口，复用已有车型后端（[[careat-car-panel-componentization-2026-12-19]]）。
- 坦克：二阶 `TK_Bind` 车身、常驻履带、九个挂件、六个副炮位、静态主炮已接入；待做主炮通用炮口、履带车速、染色槽位与双端验收（[[careat-tank-muzzle-2026-12-20]]）。
- 炮塔模型与表现（提交 `f54e0d72d4`、`6ceeba1825` 等）：
  - 添加火箭塔、喷火塔、闪电塔、冰能塔模型，新增冰能塔（Type 6）；哨兵塔模型与动画重建并删旧资源。
  - 六个炮塔图标 + 品质框；六种炮塔特效按类型整理到独立目录。
  - 冰能塔开火/命中音效用官方「冰冻箭_发射」「冰冻箭_命中」（`DT_IceAudio` / `Struct_IceAudio`，只冰能塔绑定）；`6ceeba1825` 同时更改炮塔合成规则。
- 炮塔减面（Codex 12-19~20 打包核对，未改项目模型）：

  | 炮塔 | 高精 | Mobile（第一轮） | Lite（第二轮） | 项目当前 |
  |---|---:|---:|---:|---|
  | 哨兵塔 | 45,320 | 11,160 | 5,612 | Mobile |
  | 喷火塔 | 36,676 | 10,416 | 5,536 | Mobile |
  | 火箭塔 | 23,380 | 8,548 | 4,772 | Mobile |
  | 闪电塔 | 30,884 | 10,160 | 5,028 | Lite |
  | 冰能塔 | 24,016 | 8,236 | — | Mobile |

  目前只有闪电塔用 Lite；哨兵/喷火/火箭的 Lite 已做好未替换；冰能塔只有高精和 Mobile。建议冰能塔也减到约 5,000 面后统一用 Lite：五座各一座合计约 43,388 → 25,948 三角面（几何负载约少 40%，实际性能待实机测）。

## 交接包与外部资产（不在 git）
- 炮塔模型交接包：`D:\CarEat_Art\CarEat_Turrets_20261220.zip`（255 MB，208 个文件，解压目录 `D:\CarEat_Art\Turrets\`，内部根 `CarEat_Turrets_20261220/`）。结构：`00_对接说明.txt`、`01_Current`（当前在用的五座塔 Oasis 版骨骼 FBX + Albedo/Normal/RMAE + 源工程/GLB/FBX）、`02_Lite`（哨兵/喷火/火箭 Lite，尚未进项目）、`03_High`、`04_Animation`（哨兵、火箭演示动作，仅参考）、`05_Preview`（离线 HTML/MP4，空格切 Mobile/Lite）、`06_CarEat`（五座现用炮塔项目资产快照；换机重新导入要重指 01_Current 的 FBX/贴图，Lua/地图/表/粒子沿用公司工程）、`07_Prototype`（早期单管原型 Turret_A；公司已有普通炮塔 Pocket 用公司版）、`SHA256SUMS.txt`。
- 挂点：02 Sentry `SK_MG_Sentry`（Yaw/Spin/Recoil，装车缩放 0.54）；03 Flame `SK_Flame`（Yaw、Muzzle_L/Muzzle_R）；04 Rocket `SK_Rocket`（Pod 俯仰、R1~R6，以 Oasis 骨骼名为准）；05 Lightning `SK_Lightning`（Tip_L/Tip_R 待机电弧，Tip 首跳）；06 Ice `SK_Ice`（Yaw、Muzzle 发射冰弹、Core 闪光）。
- 坦克适配交接包：`C:\Users\Administrator\.codex\visualizations\2026\12\20\01a29361-3895-7123-825a-eb09c5c21446\CarEat-Tank-20261220.zip`（交接文档、`CarEat_MainMuzzleAudit.py`、`Import-CarEat.ps1`、`index-row.tsv`、README），导入方法见 [[careat-tank-muzzle-2026-12-20]]。

## 到公司先核对
- 拉 CarEat `master` 到 `6ceeba1825` 或更新，核对分支/工作区/编辑器资源，别覆盖已有炮塔改动；UGCProjects 仍由用户本人提交推送。
- `owc` 的 wiki 仓库 `mislw/oasis-wiki-comp` 2026-12-20 发现是 GitHub 公开仓库（见 [[oasis-wiki-maintenance]]），记忆如何带到公司按该条与交接包走。
- 性能优化未动手，先定 P0 清理还是 MonsterManager（[[careat-performance-audit-2026-12-20]]）。
