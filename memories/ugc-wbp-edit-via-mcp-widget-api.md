---
name: ugc-wbp-edit-via-mcp-widget-api
description: 用 MCP Python 改 WBP 控件树的完整步骤与坑（加 TextBlock、设 Canvas 布局、字体复制、编译保存）
metadata:
  node_type: memory
  type: reference
  originSessionId: b5f81523-a9f9-4d19-a68f-1a566ef0d8e6
  modified: 2026-12-04T04:08:47.781Z
---

在编辑器（MCP ue_py）里直接给 WBP 加控件并改布局的实测流程，2026-10-23 在 Preferential 上验证：

1. `ue.widget_add(wbp, 'TextBlock', '新控件名', '父容器名')`；删除用 `ue.widget_remove(wbp, 名字)`（不存在时报错，可 pcall）。
2. Canvas 布局：
   - `slot = widget.Slot`；`layout = slot.LayoutData`。
   - **Offsets 可以直接原地改**：`layout.Offsets.Left/Top/Right/Bottom = ...`（Right/Bottom 是尺寸，不是右/下边界）。
   - **Anchors / Alignment 原地改无效**，要整体赋值：`layout.Anchors.Minimum = ue.FVector2D(1,1)`、`layout.Alignment = ue.FVector2D(1,1)`。
   - Canvas 语义：锚点 1,1 + 对齐 1,1 时，控件右下角 = 父右下角 + Pos，所以 Pos 用「相对按钮右下角的偏移」算，和兄弟控件可直接对齐。
3. 样式：`widget.Font` 是**活引用**，可逐字段赋值（FontObject/Size/TypefaceFontName/OutlineSettings），但**对它 set_field 会直接改掉这个控件自己的字号**——拿 A 的 Font 改完再赋给 B，A 也一起变（2026-11-04 踩坑，改坏前辈 3 处字号）。改 B 的字号要么 `f = A.Font.clone(); f.set_field('Size', N); B.set_property('Font', f)`，要么克隆 B 自己的再改；**严禁 `B.set_property('Font', B.Font)`**（同一控件的引用回写会把 FontObject 清成 None，文字直接消失）。`ColorAndOpacity`、`ShadowColorAndOpacity`、`ShadowOffset` 建议整体从参照控件赋值。`Justification` 0=左 1=中 2=右；`Visibility` 4=SelfHitTestInvisible。
4. 改完保存才生效——**别用 `compile_blueprint`，会崩编辑器**，见第 16 条的 SaveAssets 通道。
5. 运行时验证（不用重启也能看）：PIE 里用 `UGCTimerUtility.CreateLuaTimer(1.0, function() UGCUIManager:OpenUI(...) end, false)` 延迟打开；拿到 `UGCUIManager.UIList.<名>.Instance` 后用 `GetWidgetFromName` + `GetText()/GetIsEnabled()` 断言。**不要在 DoString 里直接 OpenUI/UE.LoadObject**（见 [[ugc-pie-verification-pitfalls]]）。2026-10-23 在 Granary_MainUI 上直接 `UGCUIManager:OpenUI("BarnUI")` 经 doluastring 打开也成功了，但仍优先用定时器方式。
6. 截图验证：PowerShell `PrintWindow(hwnd, hdc, 2)` 可按窗口标题抓 PIE 窗口（进程 MainWindowTitle 含 PIEPlayer），不需要抢焦点。
7. 读取控件树文本（2026-10-23 实测）：`wbp = ue.load_object(ue.find_class('UGCWidgetBlueprint'), 路径)`（`WidgetBlueprint` 类名不存在）；`wbp.WidgetTree.AllWidgets` 是空的，`ue.widget_inspect` 不显示 Text，要自己从 `wbp.WidgetTree.RootWidget` 递归：容器用 `w.Slots[i].Content`，单内容控件（Button 等）用 `w.Content`，然后读 `w.Text`。
8. 静态文案（未勾 Is Variable 的 TextBlock）用 `ue.widget_set_property(wbp, 名字, 'Text', '...')` 直接改模板；如需 Lua 动态改，可用同一接口设 `'bIsVariable', 'True'` 再编译（`GeneratedClass.has_property` 会变 True），然后照常 compile+save。
9. 新控件追加（2026-10-30 MainUI/Granary 红点实测）：`ue.widget_add(wbp, 'Image', 名字, 父Canvas)` 后必须 `widget_set_property(..., 'bIsVariable', 'True')` 才被 Lua 访问到；`w.Brush = 参照控件.Brush` 可整体复制贴图；`w.Slot.LayoutData = 参照slot.LayoutData` 可一次搬锚点/对齐。**对齐枚举坑**：ButtonSlot 的 `VerticalAlignment` 这套引擎里 3 渲染在顶部、1 在底部（与标准 UE EVerticalAlignment 相反），`HorizontalAlignment` 3=右正常；运行时直接改 `slot.Padding` 结构体读回值会变但布局不刷新，挪位置优先改对齐枚举。
10. 整页图片自适应（2026-11-03 GuideUI 实测）：`ue.widget_wrap(wbp, 图片名, 'SizeBox')` 会生成 `原名_Wrapper` 并保留原 Slot；再对 Wrapper 执行一次 wrap 得到 `原名_Wrapper_Wrapper`（ScaleBox）。ScaleBox 的 `Stretch` 枚举是 0=None、2=ScaleToFit（写 0 不缩放，图片会按 SizeBox 原始尺寸铺满屏幕，PIE 截图里会盖住整个弹窗）；SizeBox 要设 `bOverride_WidthOverride/HeightOverride=True` 再写 WidthOverride/HeightOverride。wrap 之后 `WidgetTree.AllWidgets` 读不到新控件（快照未刷新），改用 `ue.find_object(wbp.get_path_name()+':WidgetTree.'+名字)` 定位。
11. 改完必须保存（SaveAssets，见第 16 条）；WBP 类在 PIE 启动时加载，改完要重启 PIE 才能看到新布局。
12. **结构体回写会清零（2026-11-03 GuideUI 踩坑）**：`ld = w.Slot.LayoutData` 拿到的是副本，`ld.Offsets.Left = x` 后**不要**再 `w.Slot.LayoutData = ld`——回写会把锚点清成 0,0-0,0、偏移全 0，控件跑到画布左上小方框里，UI 整体错乱。同理 `w.Brush.ImageSize = ...` 这类链式写会把 Brush 的 ResourceObject 弄丢（贴图变纯白块）。正确做法是 Codex 用过的引用式 API：`s = w.get_property('Slot')`；`ld = s.get_property('LayoutData').ref()`；`an = ld.get_field('Anchors').ref()`；`an.set_field('Minimum', ue.FVector2D(0,0))`；`ld.set_field('Alignment', ue.FVector2D(...))`；`ld.get_field('Offsets').ref().set_field('Left', x)`；贴图改 `w.get_property('Brush').ref().set_field('ResourceObject', tex)`。改完用 get_field 读回核验锚点/偏移（widget_inspect 的 Anchors 行只反映模板值，锚点被清零时也会显示旧值，不能只看它）。

13. **对象定位（2026-10-22）**：`ue.find_object('Button_XXX')` 可能命中间名对象（曾命中 ObjectProperty 属性对象，改动不进资产、保存即丢）。要用完整路径 `/RedCliff/Asset/UI/Pref/Preferential.Preferential:WidgetTree.Button_RefreshLimitTime`。`ue.find_asset('/…/X')` 只返回 Package，带 `.资产名` 后缀才是 UGCWidgetBlueprint；`WidgetTree.AllWidgets` 在本版本恒为空。
14. **槽位改坐标 + 存盘通道（2026-11-13，Maincity_MainUI）**：
    - 取槽：`ue.find_object(bp.get_path_name()+':WidgetTree.<名字>').Slot.get_path_name()`。
    - 读写：`call_toolset(toolset='UGCAskQ.UGCObjectToolset', tool='GetProperties'/'SetProperties', params=json字符串)`；参数键是 **`params`** 不是 `arguments`，值是 JSON 字符串。CanvasPanel 的 "Pos: 173,70" 就是 `LayoutData.Offsets.Left/Top`，整个 LayoutData 一起写回。
    - `ue.widget_slot(bp, name, 'Position', '216,70')` 对 CanvasPanelSlot 恒失败；`slot.layout_data` 在 Python 绑定里没有反射属性。
    - 保存：`ue.save_package` 不存在；`ue.objed_save_asset` 对 WBP 报 "not found in any object editor"。正解 `UGCAskQAssetToolset.IsDirty` + `SaveAssets`（`AssetPaths` 传 JSON 数组字符串，空数组=全部脏资产）。
    - 改完重启 PIE 客户端（`ue_pie restartclient` 后要再发 `{"action":"wait","operation_id":…}` 才拿到结果）。

15. **审查别人改的 WBP（2026-11-25 MainUI 实测）**：别只看截图。把 `git show <旧提交>:<uasset>` 临时换回工作区 → `ue.load_object` + 逐控件读属性（SizeBox 尺寸、Slot 偏移/锚点、字体大小、Brush）→ 采集完 `git checkout -- <文件>` 恢复并用 md5 校验一致；再对比新旧值。这样能发现「Lua 绑定字段有没有改名/丢失」「字号放大后 UTextBlock 溢出压到隔壁列」「品质条比 ScrollBox 可用宽多 4px 被裁」这类截图看不出的问题。运行时再起 PIE 打开面板，用 `GetWidgetFromName` 确认原回调/刷新函数还在。

16. **`ue.compile_blueprint(wbp)` 会让编辑器崩溃（2026-12-04 CarEat/TurretPanel 实测）**：对 `UGCWidgetBlueprint` 调编译直接断言 `Blueprint->GeneratedClass != nullptr`（BlueprintEditorUtils.cpp:1800），弹「断言失败」对话框，点「好」后 editor 进程直接退出（PIE 一起没了）。**别调编译**：`ue.widget_add` 改完只走 `UGCAskQ.UGCAskQAssetToolset.SaveAssets`（`tool='SaveAssets'`，`params={"AssetPaths":"[\"/项目/路径/资产\"]"}`），`save_package` 对 WBP 也不可靠。实测保存后重启 PIE 客户端新控件就能用，Lua 端用 `self.X or self:GetWidgetFromName("X")` 取，不依赖 GeneratedClass 的成员变量。编译崩了之后编辑器会自动重启（日志里能看到新会话），MCP 端口 12463 要等 1~3 分钟才回来。
17. **Canvas 槽位坐标（2026-12-04 实测可用）**：`ue.widget_slot(bp, 名, 'Position'/'Size', 'x,y')` 恒失败；`slot.LayoutData` 的 `set_field` 也报 "unable to set property Offsets"。可用：`w = ue.find_object(bp.get_path_name()+':WidgetTree.'+名)`；`s = w.Slot`；`s.call_function('SetPosition', ue.FVector2D(x,y))`；`s.call_function('SetSize', ue.FVector2D(right,bottom))` —— **SetSize 写的是 Offsets.Right/Bottom**，宽 = right-left。改完 `widget_inspect` 回读确认。

**Why:** 这些 API 的坑（结构体赋值方式、Offsets 语义、必须编译保存、对象定位歧义、两条保存通道）从文档看不出来，试错成本高。

**How to apply:** 加/改 WBP 控件时按上面顺序做；改完先 widget_inspect 确认 Slot，再起 PIE 用定时器打开 UI 读活控件验证。注意 `ugc-wbp-slot-edit-save-path.md`、`ugc-askq-widget-object-paths.md` 已合并进本条。相关 [[ugc-editor-cache-and-refresh]]、[[ugc-lua-widget-isvariable-access]]、[[ugc-umg-canvaspanel-desired-size]]。
