---
name: careat-scene-map-ownership
description: CarEat 地图归属：12-03 起 StartMapName 正式指向 Scene，但出生点还留在 UGCmap，Scene 无 PlayerStart 会掉 0,0,0；保存会连带重存子关卡
metadata:
  node_type: memory
  type: project
  modified: 2026-12-04T06:45:41.110Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

**归属**：地图以大哥（ShaoSheng）搭的场景为准（`a00ce3d` 白模、后来同事的沙漠 `Scene.umap`），我们只做玩法。

**结构（2026-11-18 起）**：`CarEat/Scene.umap`（沙漠风：227 StaticMeshActor + 91 块地形，X≈10229）作为子关卡挂进 UGCmap：`ue.add_level_to_world(world, "/CarEat/Scene")` → `LevelStreamingKismet_0` → 置 `bInitiallyLoaded/bInitiallyVisible/bShouldBeLoaded/bShouldBeVisible=True`。UGCmap 仍是 `StartMapName`，玩法物件（出生点/测试怪/车怪/天空盒/后处理/反射球）留在持久关卡。PIE 落点 z=342，DS 导出目录出现 `Scene.umap + Scene.ubulk`，说明子关卡会被打包。

**旧场景 63 个 Actor 是隐藏不是删除**：`bHidden/bHiddenEd=True` 之外，必须逐组件 `SetVisibility(False)`+`SetHiddenInGame(True)`+`SetCollisionEnabled(0)`，否则编辑器视口仍渲染、旧平地形 z=100 的碰撞还在。Actor 级 `SetActorEnableCollision` 走 `call_function` 无效，要用 `set_property("bActorEnableCollision", False)` + 组件级关闭。

**坑（都踩过）**：
1. 编辑器「保存当前关卡」会连子关卡一起重存，把 Scene.umap 从 6.8MB 写成 8.5MB 并丢掉空骨骼参考 Actor `CH_Base_SK_2`。保存后先看 Scene.umap 有没有被改，有就 checkout。
2. 编辑器窗口在后台时视口不重绘，`editor_get_active_viewport_screenshot()` 拿到旧帧；先用 `WScript.Shell.AppActivate('ShadowTrackerExtra')` 再截。
3. **别用 `move_actor_to_level` 挪旧场景**：它直接销毁 Actor（状态 invalid），`editor_undo` 对脚本无效，不可恢复。正确做法只有"隐藏 + 关碰撞"。
4. 内存坏了之后 `close/open_editor_for_asset` 重载不回来，只能重启编辑器进程，**重启前千万别保存**。
5. 地图相关：git 拉下来的图 PIE 启动时会被重新导出到 `Saved/UGCLinuxDebug/CarEat`（不像 MCP 直写那样滞后）；编辑器开着时拉图，内存里的旧图一保存就覆盖回去（[[ugc-asset-operations]]）。

**地形**：大哥改过地形（64 个 HeightfieldGuid 全变），存盘时烘焙的 PhysX 缓存为空，但原始高度数据完整，编辑器加载和 PIE 导出会重新生成；已验证射线打中 z=100、DS 副本 ubulk 字节数与旧图一致。

**导航仍未做**：地图没有 NavMeshBoundsVolume/AI World Volume，`Navmesh/` 为空，DS 有 `NavBounds is invalid`。以后做寻路要手拖体积并构建（见 [[careat-carcannon-autotarget-damage]]），先和大哥协调。

**StartMapName 坑（2026-11-27）**：PIE 的起始地图读 `CarEat.ugcproj` 的 `StartMapName`，不是编辑器当前打开的地图。被改成 `/CarEat/Scene` 后，因为 `Scene.umap` 里 0 个 PlayerStart（UGCmap 有 6 个），服务端 `GetDynamicPlayerStart There are 0 SelectablePlayerStarts` → `RestartPlayerAtPlayerStart (0,0,0)`，人直接掉虚空。改回 `/CarEat/UGCmap` 后恢复出生点 `(20830,29156,188)`。磁盘改完编辑器内存仍缓存旧值，之后点「保存项目配置」会把旧值写回；改完要重启编辑器。以后出生点跑到原点先查这一行，别满地图找 PlayerStart。

**现状（2026-12-04）**：方向已变——黄哥 12-03 提交 `a4aefe4d9` 把 `StartMapName` 正式改成 `/CarEat/Scene`，刷怪点、StageTeleport 也都在 Scene，**不要再改回 UGCmap**。但 Scene 里 0 个 PlayerStart，出生点仍在 `UGCmap.umap`（BP_STPlayerStart ×4，老营地 `20830,29156,221`，周边废墟/集装箱都在 Scene 里，位置可用）。DS 日志特征：`GetPlayerStarts() Num[0]` → `There are 0 SelectablePlayerStarts` → `RestartPlayerAtPlayerStart StartSpot=STWorldSettings (0,0,0)`，Pawn 生成在 `(0,0,152)`。编辑器内存会缓存旧 StartMapName，12-03 之后 PIE 仍从 UGCmap 起了几局，12-04 14:25 缓存刷新后才暴露。修法：往 Scene 营地补一个 `BP_STPlayerStart`（资产 `/Game/BluePrints/Player/PlayerStart/BP_STPlayerStart`），不是改 StartMapName。

**离线工具**（`~/.local/bin/python3.12.exe`，在 `C:\Users\Administrator\.codex\tmp\careat-map\`）：`parse_umap.py` 列 Actor/引用/WorldSettings，`diff_maps.py` 逐 Actor 比位置，`check_collision.py` 看地形碰撞；umap ver=521 已验证可解析。

**How to apply:** 碰 UGCmap 前先 fetch 看有没有新提交；往图里放玩法物件先跟用户确认；拉图前关编辑器。
