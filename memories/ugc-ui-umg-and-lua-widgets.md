---
name: ugc-ui-umg-and-lua-widgets
description: widget_add/Canvas 布局/字体克隆、CanvasPanel 期望尺寸、Lua 只能访问 IsVariable、复制变量写法、取类名与软路径、贴图通道 BGRA/RGBA、OpenUI 缺资产崩溃、UI 贴图放 UIresources、新 Lua 要登记 UGCLuaBindFiles
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：ugc-wbp-edit-via-mcp-widget-api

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

18. **给 WBP 资产改名会把引用它的父 WBP 弄坏（2026-12-07 CarEat/MainUI 实测，崩过一次编辑器）**：
    - `AssetToolset.Move` / `ue.rename_asset` 只动资产本身，**不会修正其它 WBP 里把该 WBP 当子控件用的类引用**。MainUI 里 5 个 `SkillIcon_*` 改名后仍指向旧类 `/CarEat/Asset/UI/Common_SkillButton.Common_SkillButton.MainUI_SkillIcon_C`，Lua 找不到脚本，`MainUI:Construct` 第一句就 `attempt to call a nil value (method 'UpdateInfo')`，后面整段初始化（攻击力/生命值/按钮绑定）全不执行。
    - `ue.rename_asset(path, new_name)` 只改**包名**、不改资产对象名，会留下「包名 Common_SkillButton / 资产名 MainUI_SkillIcon」的坏包；`ue.delete_asset` 和 `AssetToolset.Delete` 都删不掉（ObjectTools 报 in use，弹的对话框 MCP 关不掉）。直接删磁盘文件可以，但 registry 条目要等编辑器重启才消失。
    - 修法是把子控件重建：`ue.widget_add(bp, '<完整类路径>', 名字, 父容器)` **支持自定义 WBP 类**，但要传 `/CarEat/Asset/UI/Common/Common_SkillButton.Common_SkillButton_C` 全路径；传短名 `Common_SkillButton` 报 unknown widget type。
    - **同名重建会撞断言** `Objects have the same fully qualified name but different paths`，编辑器直接退出。必须分两次调用：先 `ue.widget_remove` 全部 + `bp.save_package()`，再在另一次 `ue_py` 里 add（同一次脚本里 remove 完立刻 add 会崩）。
    - 槽位复刻用：`s = slot`（`w.Slots[i]` 的 Slot）；`ld = s.get_property('LayoutData')`；`off = ld.get_field('Offsets')`；`off.set_field('Left'/'Top'/'Right'/'Bottom', v)`；`s.set_property('ZOrder', 8)`；`c.set_property('Visibility', 4)`。`widget_slot(..., 'Position')` 仍然失败。
    - 结论：WBP 要改名趁还没被别的 WBP 当子控件用之前改；一旦被引用，改完只能重建所有子控件。

19. **设计器里的色块 = 没贴图的 Image 按 tint 画出来的（2026-12-07 Common_SkillButton 实测）**：子控件用的通用 WBP 组件，在 MainUI 设计器里显示成橙/米色方块，是因为组件模板里 `Image_Ring`（橙 0.87,0.35,0.04）、`Image_Icon`（米 0.90,0.82,0.69）`Brush.ResourceObject` 是 null，设计器会按 ImageSize（默认 32×32）用 `ColorAndOpacity` 画成纯色块；`Button_Skill` 的默认 WidgetStyle 也会画底色。修法：①底图 `Image_Bg` 给一张真实贴图（Brush 走 `get_property('Brush').ref().set_field('ResourceObject', tex)`，ImageSize 用 `set_field('ImageSize', ue.FVector2D(w,h))`，直接改 .x/.y 无效）；②不用又没贴图的装饰层把 `ColorAndOpacity` alpha 设 0；③`Button_Skill` 四个状态 `DrawAs` 设 0；④模板里的 `TextBlock_Name` 文案清空。改完必须 `SaveAssets`，而且**设计器页签不会自动刷新，要关掉重开**。
    - 本工程 `Visibility` 数值同标准 `ESlateVisibility`：0=Visible 1=Collapsed 2=Hidden 3=HitTestInvisible 4=SelfHitTestInvisible（`from unreal_engine.enums import ESlateVisibility` 可直接用）。

20. **存盘前必须让包真的变脏（2026-12-07 Common_SkillButton 二次踩坑）**：`SaveAssets` 永远返回 true，包不脏就等于什么都没写——mtime 不变、文件大小不变。反射 `set_property`/`LayoutData.set_field` 都不标脏；用 `UGCObjectToolset.SetProperties` 写**和当前值不同**的属性才会标脏（写同样的文本不算，IsDirty 仍是 false）。要么换一个值再换回来（两次 SetProperties），要么改一个真的会变的属性，然后 `IsDirty` 确认 true 再 `SaveAssets`，最后看 `.uasset` 的 mtime。
21b. **锚点不拉伸时 `Offsets.Right/Bottom` 就是宽高，不是右下角坐标**（2026-12-08 MainUI 纠正）：12-07 曾记成「SetSize 要传 x+w, y+h」，照做后 6 个 SkillIcon 的 Right/Bottom 变成 1718/910 这类绝对坐标，MainUI 设计器里按钮被拉成上千像素的巨大椭圆（组件自己设计器正常）。正确写法：`off = s.get_property('LayoutData').ref().get_field('Offsets').ref()`；`off.set_field('Right', 宽)`、`off.set_field('Bottom', 高)`，回读 Right/Bottom 应等于宽高。设计器里子组件和组件页不一样时，先查这个。
21c. **父 WBP 的设计器预览会一直缓存子组件的旧样子**（2026-12-07 MainUI 实测）：改完 Common_SkillButton 模板后，`close_editor_for_asset`、`close_all_asset_editors` 再重开 MainUI 页签，画布上 6 个实例仍是旧的橙块/扇形；只有重启编辑器才会重建。组件自己的设计器页签关掉重开能刷新。运行时（PIE）读的是新资源，不受影响。
21d. **拉伸锚点 (0,0)-(1,1) 时 Right/Bottom 是内缩量，正数往里收**（2026-12-08 Common_SkillButton）：底图想给下方留 24px 名字条要写 `Bottom=+24`；写成 -24 会往外多伸 24px，100×124 的组件里圆图被拉成 100×148 竖椭圆。名字条用 anchors(0,1)-(1,1)、`Top=-24, Bottom=24`、`bAutoSize=False`。
21e. **中文显示成方块 = TextBlock 的 `Font.FontObject` 为 None**：赤壁中文统一用 `/Game/UMG/Fonts/ZZGF.ZZGF`（字型名 `Font`），数字用 `AgencyFB_Bold`（字型名 `AgencyFBFont`）。修法 `f = w.get_property('Font').clone(); f.set_field('FontObject', zz); f.set_field('TypefaceFontName','Font'); w.set_property('Font', f)`。
21. **CanvasPanelSlot 自动尺寸下的对齐（2026-12-07 实测）**：`UCanvasPanelSlot.bAutoSize=True` 时控件尺寸取内容期望尺寸，位置 = 锚点位置 + Offsets.Left/Top − Alignment × 期望尺寸。所以「按钮底部居中挂一行字」的写法是 anchors(0.5,1)、`Alignment=(0.5,0)`、`Offsets=(0,-26,0,0)`；用 (0.5,1) 会把文字往上顶半个字高并且左移，用 (0,0) 会整体左移 Left 那么多。`FVector2D` 的字段是小写 `x`/`y`（没有 `X`），也没有 `get_field`。

22. **UImage 的 Brush.UVRegion 在这个引擎里不生效（2026-12-08 MainUI 吞噬按钮）**：贴图 210×209、可见内容只有 116×114，想用 `UVRegion.Min/Max` 裁掉透明边来缩小按钮——字段能写进去也能回读到，但画出来仍是整张贴图（内容被压缩到 74px），设计器和 PIE 都一样。**正解是把源 PNG 裁好再重导入**，让贴图尺寸本身等于可见内容。
23. **管线导入的贴图没有导入源记录，`asset_reimport()` 恒返回 False（2026-12-08 HUD_Absorb）**：`tex.asset_import_data()` 是空列表，`asset_reimport()` 返回 False 且弹出「警告: <资产名>」模态框（MCP 会卡住，用 Win32 `PostMessage(hwnd,0x0010)` 关掉即可）。修法：`tex.asset_import_data_set_sources(['D:/绝对路径/源.png'])` → `tex.asset_reimport()`（这次返回 True）→ `tex.save_package()`；重导入后 CompressionSettings/LODGroup/MipGenSettings/NeverStream/SRGB 都保持原值，但要回读确认。
24. **PIE 启动后「调试游戏」控制台窗口是模态的，会把整个编辑器 MCP 卡成 busy**（2026-12-08）：日志里能看到 `PARKED_CALL_IN_PROGRESS` / `editor_state: busy` 但 `alert.dialogs` 为空。恢复办法：关掉那个窗口（关窗会结束当前 PIE 客户端），或用任意工具带 `alert_only:true` 收走 parked 结果。`ue_read`/`list_toolsets`/`describe_toolset` 是本地静态接口，不受影响。

**Why:** 这些 API 的坑（结构体赋值方式、Offsets 语义、必须编译保存、对象定位歧义、两条保存通道）从文档看不出来，试错成本高。

**How to apply:** 加/改 WBP 控件时按上面顺序做；改完先 widget_inspect 确认 Slot，再起 PIE 用定时器打开 UI 读活控件验证。注意 `ugc-wbp-slot-edit-save-path.md`、`ugc-askq-widget-object-paths.md` 已合并进本条。相关 [[ugc-editor-cache-and-refresh]]、[[ugc-lua-widget-isvariable-access]]、[[ugc-umg-canvaspanel-desired-size]]。

---

## 附录：ugc-umg-canvaspanel-desired-size

2026-10-22 在 RedCliff 主城界面遇到：给 `Maincity_MainUI` 的 `CanvasPanel_Popup` 加了一个 1920x1080 的全屏透明按钮（用于点击空白关闭材料详情弹窗），运行时按钮一显示，整个主城界面就放大并上移，标题栏被顶出屏幕，看起来像"UI 歪了"。

根因：这个引擎版本的 CanvasPanel（SConstraintCanvas）计算**期望尺寸**时，会把*可见*子控件的固定 slot 尺寸算进去（不只是 bAutoSize 的子控件）。弹窗画布原本期望尺寸来自背景图 `Image_60` 的 1600x892；新按钮 slot 1920x1080 一显示，弹窗期望尺寸变成 1920x1080，UGC UI 根节点按期望尺寸布局，整块 ScaleBox 内容被放大裁切。

**How to apply:** 往 UGC 界面 CanvasPanel 里加覆盖层（关闭遮罩、运行时创建的 tip 等）时，slot 尺寸不要超过所在弹窗的背景尺寸——主城弹窗是 1600x892。弹窗外的黑边点击由根层 `Button_Black_Close` 兜底即可（Lua 里它同样先关详情再关界面）。排查方法：在 Lua 定时器里读 `widget:GetDesiredSize()`，对比覆盖层显示/隐藏前后 CanvasPanel 的期望尺寸（不要在 DoString 里建控件/加载资产）。

**同类：文案变长压字（2026-11-13 主城升级条件）**：`Maincity_MainUI.UpdateMainCityUpgradeConditions` 的 label（如"城墙等级达到%d"）和 progress（"（当前/需求）"）是两列绝对定位。label PIE 实测 desired=193×36（Size 21 中文约 28/字），而 progress 的 Left 只有 155~173 → label 尾部被 progress 压住，只有升到 4 级出现城墙条件时才复现。修复=三个 Progress 的 `Offsets.Left` 统一改 216。
**教训**：label 文案由 Lua 拼接时，按最长文案（含 2 位数）量 `GetDesiredSize().X` 再定旁边控件的 x，别按设计师给的短占位文案定坐标。

相关 [[ugc-wbp-edit-via-mcp-widget-api]]、[[ugc-pie-verification-pitfalls]]

---

## 附录：ugc-lua-widget-isvariable-access

UGC Lua 的 `self.<控件名>` 只对控件蓝图里勾选了 Is Variable 的控件有效；未勾选的控件即使在控件树中存在、有名字，运行时也是 nil，调用方法直接报错。2026-10-20 赤壁「合作挑战移除历战强化」就是踩了这个：隐藏历战强化条目时写了不存在的 `Avatar_Enhance_Container`（WBP 里它在 `SizeBox_41 → Border_46 → CanvasPanel_10` 之下，但没勾变量），实际可用的外层变量是 `SizeBox_41`。

**Why:** UGC 编辑器按 WBP 的 Is Variable 生成 Lua 变量表，脚本头部 `---@field` 列表就是这份自动生成结果；未勾选的控件不会成为生成类属性，Lua 反射取不到。

**How to apply:** 写 `self.<控件>` 前先核对脚本头部 `---@field`；不确定时用 MCP 验证：`wbp = ue.find_asset('/RedCliff/Asset/UI/Stage/Stage_MainUI.Stage_MainUI')`，再 `wbp.GeneratedClass.has_property('控件名')`。要整块隐藏 UI，优先用包住它的已勾变量容器（如 `SizeBox_41`，能连背景 Border 一起隐藏），不要为内层控件新加变量。相关 [[ugc-editor-cache-and-refresh]]、[[coop-no-rogue-kill-enhance]]。

---

## 附录：ugc-lua-replicated-properties

2026-11-13 调研兄弟项目得到的可用写法（原路径在本机 `UGCProjects/` 下）：

1. **纯 Lua 复制变量** — `Arousal/Script/Blueprint/UGCPlayerPawn.lua`：字段直接写在 Lua 类表里（如 `bIsInSwitchWeaponArea = false`），在 `GetReplicatedProperties()` 里列出名字，再写 `OnRep_<字段名>()` 回调。完全不动蓝图，服务端改值后客户端自动同步，**中途进房的玩家也能拿到当前值**（多播做不到）。
2. **手动推 table** — `AttackConuty/Script/Blueprint/UGCGameMode.lua`：服务端改完调 `UnrealNetwork.RepLazyProperty(obj, "字段名")`，table 也能推（他们推了 `tbLobbyPlayerInfo`）。适合一次推整组状态。
3. **Socket 挂点** — `Blast/Script/Blueprint/BombItem.lua`、Godbeast 同款：`Comp:K2_AttachToComponent(Mesh, "SocketName")` 直接挂骨骼 socket，不用算坐标；先跑一次 `Mesh:GetAllSocketNames()` 确认有没有 socket。
4. **表格读法** — `RedCliff/UGCGameState.lua` 的整表加载模式。

**坑（2026-11-18 CarEat 炮塔实测）**：`GetReplicatedProperties()` 必须**逐个返回字段名**（`return 'a', 'b', 'c'`）。返回一个 table 会被当成 `{字段名, 复制条件}`（官方 `{"__SubObjectRepList","Lazy"}` 就是这种），结果只有第一个字段同步，其余在客户端一直是默认值——炮塔"服务端转了、客户端不转"就是这个原因。

**How to apply:** 需要「新玩家进房能看到别人状态」时优先用第 1 条，替换 ServerRPC+多播+定时重试。CarEat 战车档位/星级正卡在这个短板，见 [[careat-chariot-parts-design]]。

---

## 附录：ugc-lua-get-class-and-softpath

UGC Lua 里 Actor 上 `GetClass()` 和 `get_class()` 都**不存在**（调用报 `attempt to call a nil value`）。取运行时类：`UGCObjectUtility.GetObjectClass(Pawn)`，再 `UE.GetName(Class)` 得到短类名（如 `BP_TestMonster_C`）。

DataTable 里的 SoftClassPath/SoftObjectPath 字段（例如 `Row.BPClass`）是 userdata：`tostring()` 只返回 `[userdata: 0x...]`，`ToString()`/`get_asset_path_name()` 也都没有。要字符串就用 `UE.GetName(Row.BPClass)`（短名）或 `UE.GetPathName(Row.BPClass)`（全路径）。

**Why:** 2026-11-24 在 CarEat 做怪物掉落时实测，两处都踩了坑：先用 `MobPawn:GetClass()` 直接崩在回调里，改 `tostring(Row.BPClass)` 又拿不到路径。

**How to apply:** 需要按怪物配表反查 ID 时，用 `UE.GetName(UGCObjectUtility.GetObjectClass(MobPawn))` 对齐 Monster 表 `UE.GetName(Row.BPClass)`。另外 `GameplayStatics.GetAllActorsOfClass(ctx, 精确BP类)` 在 DS 上可能返回 0，用父类（如 `/Script/Engine.Character`）查再自己过滤类名更稳。相关 [[careat-exp-orb-drop-global-message]]。

---

## 附录：ugc-texture-source-data-channel-order

`ue_py` 里读写贴图像素时，两个接口的通道顺序**相反**：

- `tex.texture_get_source_data()` 返回的是 **BGRA**，按 `Image.frombytes('RGBA',(w,h),data,'raw','BGRA')` 解出来颜色是对的。
- `tex.texture_set_source_data(data)` 却按 **RGBA** 接收。

所以「读出来 → 原样写回去」会把整张图的红蓝对调，棕色金属会变成钢蓝灰。2026-12-14 在 CarEat 的 `HUD_Lottery` 上踩到：回写后 PIE 里图标整个偏蓝，读回字节和写入的完全一致（`same True`），肉眼才发现是通道换了。

**正确写法**：写之前把每 4 字节的 R、B 对调一次

```python
b = bytearray(open('clean.bgra','rb').read())
for i in range(0, len(b), 4):
    b[i], b[i+2] = b[i+2], b[i]
```

写完 `tex.texture_update_resource()` + `tex.save_package()`，再 `texture_get_source_data()` 按 BGRA 解回 PNG 和原图比对，应当逐像素完全一致。

尺寸从 `len(data)/4` 反推（`blueprint_get_size_x` 在这个版本里不存在）。

相关：[[pasted-image-to-icon-pipeline]]

---

## 附录：ugc-openui-null-class-crash

2026-10-21 排查赤壁"点击特权商店就卡死"确认：`UGCUIManager:OpenUI`（`Script/Common/UGCUIManager.lua`）在 `UE.LoadClass` 返回 nil 后没有判空，继续调 `NewWidgetObjectBP(playerController, nil)` → 引擎 `UObjectGlobals.cpp:4374` 断言失败，PIE 冻结（不是普通 Lua 报错）。

- 触发条件：UI 已注册进 `UGCUIManager.UIList`，但对应 WBP 资产缺失/路径错误。赤壁的 `PrivilegeShopUI` 就是这样：`FuDeJian` 的 `5f216c57c` 注册了界面并加了入口按钮，但 `Asset/UI/PrivilegeShop/` 从未提交（全仓库无此资产历史，实际在 Godbeast/御剑夺宝项目）。
- 当前状态（2026-10-26 核对）：赤壁已移除 `PrivilegeShopUI` 注册，OpenUI 会停在 "UI not exist"；但 `MainUI.lua` 仍绑定并显示 `Button_PrivilegeShop`，点击只打日志。`OpenUI` 的判空仍未加，任何同类情况都会再次触发断言。
- StealItemV2 / Godbeast 等同样复用 `UGCUIManager` 的项目风险相同。

**Why:** 崩溃发生在引擎层，Lua 日志不会给出"缺资产"的直观原因，容易误判为 UI 或蓝图损坏。

**How to apply:** 遇到点击 UI 立即卡死/冻结，先查 `OpenUI` 目标是否在 `UIList` 注册、WBP 资产是否存在；给 `OpenUI` 补 `uiClass == nil` 判空是低风险修复（改公共文件前先征得用户同意）。相关 [[ugc-pie-verification-pitfalls]]、[[ugc-wbp-edit-via-mcp-widget-api]]。

---

## 附录：ugc-ui-resource-placement

RedCliff（赤壁）及同团队项目（Godbeast、SoldierVsBeast）的 UI 资源放置规范：

- UI 贴图（Texture2D）统一放 `Asset/UIresources/<模块>/`（编辑器里显示为 UIresources），如 `UIresources/Hero/`、`UIresources/Icon/`、`UIresources/Common/`。
- `Asset/UI/<模块>/` 只放 WBP 控件资产（Hero_MainUI、CoopSettlement 等），不放贴图。
- 不要自建 `Asset/UI/.../Textures` 或带日期的子目录；新增 UI 图直接导入 `Asset/UIresources/<模块>/` 下扁平存放。

**Why:** 2026-10-20 用户核对前辈项目结构后指出 UI 资源都在 Asset/UIresources 下，要求把 HeroRank 星级图标从 Asset/UI/Hero/Textures 迁过去并删除自建目录（提交 fc346e51a、8763cb7a2）。

**How to apply:** 做新 UI 图或导入贴图前，先按模块选好 `Asset/UIresources/<模块>/` 目标路径；不要放进 Asset/UI 下。参见 [[ugc-asset-operations]]。

---

## 附录：careat-new-lua-needs-bindfiles

2026-12-08 排查"怪贴近后不攻击、伤害判定怪"时发现：新建的 `Script/Common/CarCamera.lua` 没写进 `UGCLuaBindFiles.txt`，DS 报 `LuaLoadError: file not found .../_dkfv6vtndmnh67/CarEat/Script/Common/CarCamera.lua`（客户端读得到，DS 读不到）。同一秒热重载后 DS 的 `UGCPlayerPawn:ReceiveTick` 每帧抛 `attempt to perform arithmetic on a userdata value (local 'self')`，一局累计一万多条。

**Why:** DS 只加载 bind 列表里的脚本；热重载又会破坏已有实例的方法派发（见 [[careat-carcannon-autotarget-damage]] 末尾那条）。两个叠在一起，服务端车的 tick 整个失效，表现为怪/车逻辑像坏了。

**How to apply:** 新增 `Script/Common/*.lua` 先加进 `UGCLuaBindFiles.txt`（按字母序），然后整局重开 PIE，不要 reloadlua。排查"服务端行为怪"先 grep DS 日志的 `LuaLoadError` 和 `ReceiveTick`。
