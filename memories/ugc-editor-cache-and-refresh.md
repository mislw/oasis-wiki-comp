---
name: ugc-editor-cache-and-refresh
description: UGC 编辑器缓存四件事：没有刷新缓存功能、DataTable 磁盘更新不重载、打开的表页签会回写旧快照、UMG 设计器预览不刷新
metadata:
  node_type: memory
  type: project
  modified: 2026-12-03T07:57:15.684Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

## 没有内置"刷新缓存"
UGC 编辑器没有刷新缓存菜单/命令；UGCResourceDaemon 虽 watch `Asset` 目录，但已加载的 uasset 以内存为准，磁盘被 git 覆盖后不会自动重载。`ue.unload_package(pkg)` 返回成功但重新 `load_object` 拿到同一个对象指针，并没有真卸载。**可靠刷新 = 保存所有脏包后重启编辑器**（`ue.get_all_edited_assets()` / `obj.package_is_dirty()` / `obj.save_package()`）。编辑器启动：`Binaries/Win64/ShadowTrackerExtraUGCEditor.exe ShadowTrackerExtra -WeGameSDK -GameId=2001776`。

## DataTable 磁盘更新后要先重载 + 重开 PIE
策划 git 更新表后，本地磁盘已新但编辑器内存还是旧值，MCP `data_table_as_json` 返回旧值，PIE 也复用缓存；重载资产后**必须重开 PIE**，旧会话不会热更 DataTable。
排查顺序：`git status` → 解析磁盘 uasset 核对值 → MCP 读内存值 → 不一致就重载 + 重开 PIE。
注意 `AssetImportData` 指向策划本机 CSV 的表，本机不存在，用「重新加载(Reload)」不要「重新导入(Reimport)」。

## 打开着的表页签会覆盖 MCP 修改
DataTable 页签持有自己的内存快照，外部 MCP 改完保存后，编辑器后续保存会把旧快照写回。2026-10-28 实例：MainUIButtonUnlock 通过 MCP 重建 11 行并回读正确，编辑器随后保存落盘成 10 行，丢了 `Button_PVE`，运行时默认显示且可点击。
**改表前先让用户关页签；改完提醒别保存；改完用 `ue.load_object` + `data_table_as_dict()` 重新读盘核对行数，不要只信内存回读。**

## UMG 设计器预览不刷新
Python 直写 UWidgetBlueprint 模板后，已打开的设计器不会重建预览（槽位移动可能生效，Visibility/Brush/删除控件不生效），`compile_blueprint`+`save_package` 也不刷新。要真正关掉再开页签：
```python
ed = ue.find_editor_for_asset(bp)
ed.close_window()          # ue.close_editor_for_asset 不一定生效
ue.open_editor_for_asset(bp)
```
`ue.get_all_edited_assets()` 里消失才算真关了。

## 技能编辑器（pskill_*）的两个坑（2026-11-24 实测）
1. **改嵌套 Instanced 子对象后 `SaveAssets` 是空转**：`pskill_get_task(...).Picker.Angle.Value = 60` 只改了内存，包没被标脏，`UGCAskQAssetToolset.SaveAssets` 返回 true、`IsDirty` 返回 false，但磁盘字节与 HEAD 完全一致（用 `git hash-object` 对比才发现）。嵌套 picker 的写入不会 MarkPackageDirty。
2. **`UGCAskQAssetToolset.ReloadAsset` 会把该资产的 PersistSkill 编辑器实例干掉**，之后所有 `pskill_*` 报 `No PersistSkill editor is currently active (found 0 editors)`；`pskill_open_skill_asset` / `open_editor_for_asset` / `objed_open_asset` 都拉不回来（返回成功但编辑器数还是 0），只能人工重开技能编辑器。

可靠改法（不需要技能编辑器）：
```python
cls = ue.find_class('PESkillTask_SelectTargets')
task = [o for o in ue.tobject_iterator(cls) if 'Skill_CarCannon' in o.get_path_name()][0]
task.Picker.Angle.Value = 60.0
task.modify()                                  # 标脏
ue.find_asset('/CarEat/Asset/Blueprint/Prefabs/Skills/Skill_CarCannon').save_package()
```
存完再用 `git hash-object` 对比 HEAD blob 确认真落盘，最后 `ReloadAsset` + 重新读值复核；`ue.all_objects` 不存在，枚举对象用 `ue.tobject_iterator`。

## reloadlua 热重载会保留旧 closure（2026-12-03 实测）
UnLua 热重载对**已经存在过的函数**打 `HotReloadModule CopyLuaClosure success, keep old closure identity: XXX`，新文件里的函数体和它捕获的局部常量（模块级 `local` 表/数值）**不会替换**，新建的控件实例照样跑旧逻辑。表现：改了 `TurretTotalCount` 和相机高度，reloadlua 后重开界面数值/画面都没变；日志里对每个函数都有一行 keep old closure identity。
**验证只能在干净环境做**：改完函数体或模块级 local 常量，必须 `ue_pie restartclient`（或重开 PIE）再开界面，reloadlua 只适合验证"新增函数"或做临时调试。

相关 [[ugc-wbp-edit-via-mcp-widget-api]]、[[ugc-asset-operations]]、[[ugcaskq-mcp-bridge-fragility]]、[[careat-carcannon-autotarget-damage]]、[[careat-turret-shell-fx]]。
