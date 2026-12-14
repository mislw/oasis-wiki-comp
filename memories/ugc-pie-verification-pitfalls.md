---
name: ugc-pie-verification-pitfalls
description: PIE 验证四个坑：DoString 里建 UMG 会崩、热重载后旧控件还绑旧函数、客户端与远端 DS 资产来源不同、ES31 模拟移动端
metadata:
  node_type: memory
  type: reference
  modified: 2026-12-07T09:07:17.575Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

## DoString 里别创建 UMG 控件
PIE 用 `doluastring` 执行 Lua 时 `OpenUI`/`UE.LoadObject` 创建控件会触发 `StaticFindObjectFast` 断言，直接把客户端搞崩（`UGCUIManager` / 控件构造路径）。要验证 UI 用定时器延迟打开：`UGCTimerUtility.CreateLuaTimer(1.0, function() UGCUIManager:OpenUI(...) end, false)`；要真实流程（如关卡切换）就用 DS 置数据/走正常入口，不要凭空造控件。

## 热重载后旧控件仍绑旧函数
`reloadlua` 只换模块表，已有 UI 实例的 Button 委托仍指向旧函数对象 → 点按钮执行旧逻辑，看起来像"改了没用"。而且 reloadlua 对已绑定的 BP 类、文件顶部的 local 常量都不生效。**验证要重启 PIE**（核心 Pawn 尤其：reloadlua 还会让 DS 每帧抛 "arithmetic on userdata"）。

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
