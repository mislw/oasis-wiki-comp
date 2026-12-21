---
name: sculta-bonedry-tools
description: 用户指定建模用 E:/sculta、骨骼动画用 E:/bonedry；Sculta 不保留骨骼动画导出；单管炮塔产出路径
metadata:
  node_type: memory
  type: reference
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

2026-12-19 用户明确指定：建模用本机已下载的 **Sculta**（`E:/sculta`），骨骼动画用 **BoneDry**（`E:/bonedry`）；具体任务另有要求以当次为准。Blender 在 `D:\steam\steamapps\common\Blender`。

- Sculta：`sculta-cli` / `sculta-mcp`（cargo build 部署）；只做模型/材质，**不保留骨骼和动画导出**；产出 `Turret01.glb`（20K 三角面、2K 贴图）+ Preview.html + ThreeViews.png。CarEat 单管炮塔模型在工作区外：`C:/Users/Administrator/Documents/CarEat-Sculta/SingleBarrel-20261219-181902/Turret01/`。
- BoneDry：`bonedry.exe` 0.2.0，MCP tools `eval / inspect / tx / export`，负责骨骼/动画导出。
- 用户在 12-20/21 把其余五个炮塔（哨兵/喷火/火箭/闪电/冰能）模型接入 CarEat（提交 `f54e0d72d4`），配套六种图标与特效。

相关 [[codex-note-20261219-143519-994-sculta-bonedry-workflow]]、[[careat-turret-add-type-sop]]。
