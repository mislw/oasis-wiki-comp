---
name: careat-spawner-lost-in-map-overwrite
description: CarEat 策划 12-04 加的 6 个刷怪点在 8d69463de 整图覆盖里丢了，Scene.umap 只剩 1 个；表里 Point_ID 1~7 还在，且 6 个点 PointID 全是 1
metadata:
  node_type: memory
  type: project
  originSessionId: be0e5aeb-9bf5-46f5-b3a4-cce206733146
  modified: 2026-12-09T01:37:03.026Z
---

2026-12-09 查：策划（符思杰）12-04 11:41 提交 `e0bb922f7`「刷怪节点新增」往 `CarEat/Scene.umap` 放了 7 个 `MonsterSpawner`（原 `MonsterSpawner_14` + 新增 `MonsterSpawner2`~`7`），同时 `Stage_MonsterSpawner` 表配了 Point_ID 1~7（7 行，每行 18 普通 + 1 精英）。

12-04 14:44 黄颖鑫 `8d69463de`「地图配置修改」把 Scene.umap 整张覆盖回旧版（刷怪点坐标退回 30023,28616,589），**6 个新刷怪点全丢**。之后 12-07 `345731e3a`「关卡点位恢复」、`619ad7ab4`、12-07/12-08 两次「怪物刷新点回滚」都只有 1 个点；`origin/master`（2026-12-09）也还是 1 个。编辑器实查 959 个 Actor、`MonsterSpawner` 只有 1 个，和磁盘一致 → 不是显示/隐藏问题。

**Why:** 二进制 umap 冲突时有人直接用自己那份整张覆盖，git 层面看不出丢了哪些 Actor。

**How to apply:** 再有人问"刷怪点怎么没了/少了"，先 `git log -- Scene.umap` 找整图覆盖的提交，用 `C:/Users/Administrator/.codex/tmp/careat-map/parse_umap.py` 离线解析各版本数 Actor，不要在编辑器里瞎找隐藏开关。丢失的 6 个点坐标（恢复时用）：`(43176,27659,1105) (53493,17078,1628) (43344,5849,2318) (29391,3298,2935) (17053,-12796,2984) (25260,-27857,3475)`，均在 Scene。**恢复后必须把 PointID 改成 2~7**——`e0bb922f7` 里 6 个点 StageID=1/PointID=1 全和原点撞车，Lua 按 `StageID+PointID` 查表，只改位置不改 ID 会 7 个点都读 Point 1 的配置。

相关：[[careat-scene-map-ownership]]、[[ugc-level-switch-and-spawner]]、[[careat-main-line-levels-2026-11]]。
