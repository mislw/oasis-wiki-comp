---
name: ugc-alive-player-num-ui-gamemode
description: 左上角官方「剩余/淘汰」计数的源头是 GameMode GlobalSettings.bAlivePlayerNumEnabled，Lua HideWidget/WidgetLayout 压不住
metadata:
  type: reference
---

和平主界面左上角「剩余 N｜淘汰 N」（及「人数」）= MainControlUI 的 `CanvasPanelSurviveKill`（子块 `CanvasPanel_2` 剩余、`CanvasPanel_KillPanel` 淘汰、`CanvasPanel_IslandPeople` 人数）。

- Lua `UGCWidgetManagerSystem.HideWidget`、WidgetLayout（MainWidget 的 `MainUI_SurviveInfo`）改可见性都压不住，官方会反复改回可见；`SetRenderOpacity(0)` 能压住但是在对抗官方逻辑。
- 源头开关：GameMode 蓝图 `DataManager.DataSources` 里 `GMDataSource_GlobalSettings_0.bAlivePlayerNumEnabled`（编辑器显示「是否显示剩余玩家人数UI」，官方 Wiki 新手入门「剩余人数规则」）。设 False 后官方自己把三块子面板 Collapsed（外层容器仍 Visible 但无内容）。
- MCP 改法：`ue.find_object('/<Proj>/Asset/Blueprint/UGCGameMode.Default__UGCGameMode_C:GMDataManager_0.GMDataSource_GlobalSettings_0').set_property('bAlivePlayerNumEnabled', False)` → `ue.compile_blueprint(bp)` → `bp.get_outermost().save_package()`；编译会顺带清掉冗余的 `ICH-DefaultSceneRoot` 覆盖记录（只有 bVisualizeComponent，无害）。DS 读 `Saved/UGCLinuxDebug` 副本，PIE 启动时会重新导出，核对副本时间戳/字段即可。

2026-11-12 CarEat 实测生效。相关 [[ugc-pie-verification-pitfalls]]。
