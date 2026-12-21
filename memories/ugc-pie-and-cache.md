---
name: ugc-pie-and-cache
description: 编辑器没有刷新缓存、DataTable 要重载+重开 PIE、表页签回写旧快照；PIE 验证坑（DoString 崩、热重载旧委托不换、资产来源不同、地图跟 ugcproj 走）；ES31 只是模拟；PIE 存档不跨局
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：ugc-editor-cache-and-refresh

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

---

## 附录：ugc-pie-verification-pitfalls

## DoString 里别创建 UMG 控件
PIE 用 `doluastring` 执行 Lua 时 `OpenUI`/`UE.LoadObject` 创建控件会触发 `StaticFindObjectFast` 断言，直接把客户端搞崩（`UGCUIManager` / 控件构造路径）。要验证 UI 用定时器延迟打开：`UGCTimerUtility.CreateLuaTimer(1.0, function() UGCUIManager:OpenUI(...) end, false)`；要真实流程（如关卡切换）就用 DS 置数据/走正常入口，不要凭空造控件。

## 热重载后旧控件仍绑旧函数
`reloadlua` 只换模块表，已有 UI 实例的 Button 委托仍指向旧函数对象 → 点按钮执行旧逻辑，看起来像"改了没用"。而且 reloadlua 对已绑定的 BP 类、文件顶部的 local 常量都不生效。**验证要重启 PIE**（核心 Pawn 尤其：reloadlua 还会让 DS 每帧抛 "arithmetic on userdata"）。

UI 类的**方法表**也不会跟着换（2026-12-14 实测 TurretPanel 加 `RefreshAnglePreview`）：reloadlua 后 `ui:RefreshAnglePreview()` 能调通但不执行新代码——函数体里新加的 `print` 一行不出，`require("Script.UI.TurretPanel.TurretPanel").RefreshAnglePreview` 还是 nil，而 `ui.RefreshAnglePreview` 是 function（两套表）。也就是说已注册 UI 类在会话启动时就绑死了方法，改 UI Lua 一律 `ue_pie action=restartclient` 再验证。

物品 Handle 同理（2026-11-25 实测）：新增 `OnUseV2` 后 reloadlua 再新建物品实例也不行，DS 日志报 `LuaBind: CallLua Failed: InObject[ExpOrb_1_C_1] GetFinalFunction[OnUseV2] failed`——函数表在会话启动绑定 C++ 类时就固定了。看到 `GetFinalFunction[...] failed` 就是"这个 Lua 函数在这次会话里根本没绑上"，只能重开会话。

## PIE 资产来源分两端
- 客户端读工程目录（改了源文件立刻生效）。
- 远端 DS 用 `Saved/UGCLinuxDebug/<Project>` 的导出副本（旧的），且 git 拉下来的地图会在 PIE 启动时重新导出。
所以"客户端对了 DS 不对"先查导出副本是否过期。视觉验证一律看客户端。

## DS 的 FullLog 开局一分钟后就不再落盘
PIE 的远端 DS 日志在 `Saved/Logs/<Project>/DSlog/`：`FullLog/*_realtime.log` 只覆盖启动那 60 秒左右，之后 Lua `print` 和引擎日志都不再写进去，看起来像"进程卡死"。真正持续写到结束的是同目录 `TagLog/*_taglog.log`（含 `[UGCGameSystem.SendGameTlog] Success: Index=...` 这类 TagLog 行）。排查运行时行为先看 TagLog；FullLog 只适合看启动阶段。
另：`doluastring` 的返回值拿不到（`__askq_result` 不生效），要看运行时状态可以 `error("DIAG ...")` 把内容塞进报错消息，工具会把 `targets[].message` 带回来。

## UGC Lua 的 print 只输出第一个参数
`print("A=" .. tostring(x))` 正常；`print("A=", x)` 只会打出 `A=`，后面的参数被丢掉（2026-12-07 排查 MainUI 时因为这点白跑了两轮 doluastring）。要拼成单字符串再打。

## UGC Lua 里 UIList 的键名和引擎反射
- `UGCUIManager.UIList` 的键是注册名：主界面是 **`Main`**（不是 `MainUI`），`Turret` / `Armed` 等为 nil 直到打开过。取实例用 `UGCUIManager.UIList["Main"].Instance`。
- `widget.Slots` 是 Python list（用 `len()`），没有 `.Num()`。
- `UE.FindObject(bp.get_path_name()+":WidgetTree.X")` 能拿到 `widget_add` 新加的子控件；`ue.widget_add` 返回值是 None，别用它判断成功。

## PIE 起始地图跟工程配置走
PIE 加载的是工程配置里的 `StartMapName`（`<Project>.ugcproj`），不是编辑器当前打开的地图。改成一张没有 PlayerStart 的图后，日志会出 `GetDynamicPlayerStart There are 0 SelectablePlayerStarts`、`RestartPlayerAtPlayerStart adjustedLocation=0,0,0`，人直接掉虚空。出生点跑到原点/地图外先查这一行，别满地图找 Actor。磁盘改完编辑器进程内存仍缓存旧值，保存项目配置可能写回，改完要重启编辑器。案例见 [[careat-scene-map-ownership]]。

## ES31 模拟移动端
材质/特效的移动端问题可在 PIE 客户端配置 `WindowsNoEditor_ES31` 复现（详见 [[ugc-pie-es31-mobile-repro]]），只是模拟，最终结论仍要真机。

相关 [[ugc-editor-cache-and-refresh]]、[[ugc-lua-widget-isvariable-access]]。

---

## 附录：ugc-pie-es31-mobile-repro

PIE 起局时把客户端配置选成 **`WindowsNoEditor_ES31`**（RemoteDS + 若干客户端，用编辑器自带的 PIE 接口），就能走和平精英移动端的渲染路径，复现只在手机上出现的问题：

- 2026-11-16 StealItemV2 验证 1023/1024 异兽恢复直刷后，用这套配置跑到两只自然刷新，客户端无 D3D 断言、无崩溃（真机上曾因旧模型触发移动端预览断言）。
- CarEat 车痕材质编译失败（`... for platform PCD3D_ES31`）也只在 ES31 下暴露，默认客户端看不到（见 [[careat-cartrail-particle-es31]]）。

**注意**：这是 Windows 上的 ES31 模拟，不是真机；对"移动端断言/材质"下最终结论仍建议测试真机确认一次。日志里自然刷新要等品质轮次，可以挂后台监听关键字（如 `SpawnItem ItemID`）再回看客户端是否报错。

相关 [[ugc-pie-verification-pitfalls]]、[[ugc-mobile-log-decrypt]]。

---

## 附录：pie-player-archive-no-persist

2026-11-03 实测：在 PIE 里用 `UGCPlayerStateSystem.SavePlayerArchiveData(UID, data)` 改存档（如 nRebirthCount/nTravelSpeedMultiple），退出 PIE 再启动，重新登录读到仍是旧值（轮回 0）——**PIE 的玩家存档不跨 PIE 进程保留**（退出时的自动保存会覆盖手工写入，且新局可能重置）。给 PIE 账号造"老档"数据再重登验证的路线走不通。

**How to apply:** 要验证走读档逻辑（如 UGCPlayerController:InitControllerInfo）时，在运行中的 DS 上：①直接改 `UGCPlayerStateSystem.GetPlayerArchiveData(uid)` 返回表里的字段并 Save；②同步改 PC 上的运行时字段；③直接调用 `pc:InitControllerInfo()` 重跑真实登录路径，看日志断言。实测这样能触发 `InitControllerInfo fix nTravelSpeedMultiple[0] -> [0.05] RebirthCount[10]` 并正确回填。

相关 [[ugc-stealitemv2-move-speed]]、[[ugc-editor-cache-and-refresh]]。
