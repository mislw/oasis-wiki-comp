---
name: ugc-editor-safety-and-assets
description: os/io/package/debug 等封禁接口；绝不按类批量删 Actor；资产移动=复制+删、禁直拷 uasset、删前查引用+扫二进制；wav 导入流程与字节/时长核对
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：oasis-editor-ban-risk-apis

绿洲官方"编辑器封禁策略"（2026-11 官方提醒封禁案例增多）。以下接口在编辑器运行时被调用可能直接封停开发者账号，任何项目里都不要用：

- **os 库**：os.execute、os.exit、os.getenv、os.remove、os.rename、os.setlocale、os.tmpname（os.time / os.date / os.clock 不受限）
- **io 库全部接口**：io.open/write/read/lines/popen/output/input/flush/close/type/tmpfile/stdin/stdout/stderr
- **package**：loadlib、searchpath、seeall、dofile、loadfile，以及修改 package.path / package.cpath
- **debug 大部分接口**：debug.debug/gethook/getlocal/getuservalue/sethook/setlocal/setmetatable（debug.traceback 不在清单内）
- **C++ 文件系统接口**：读取类 FileExists、FileSize、IsReadOnly、GetTimeStamp、GetAccessTimeStamp、OpenRead(只读)、DirectoryExists、GetStatData、IterateDirectory；写入类 DeleteFile、MoveFile、SetReadOnly、SetTimeStamp、OpenRead(可写)、OpenWrite、DeleteDirectory；建目录 CreateDirectory、CreateDirectoriesFromPath
- **打开外部 URL**：UKismetSystemLibrary.LaunchURL / CanLaunchURL

**Why:** 触发即可能封号，连坐整个开发者账号，不是项目内报错能兜底的。

**How to apply:** 写/审 UGC Lua 时把以上接口当红线；需要配置或文件数据走项目内 DataTable、Lua 配置或 MCP 工具链（MCP 是编辑器侧工具，不在清单内）。已用 rg 扫过 CarEat/RedCliff/StealItemV2/StarMon 四个项目 Script 目录，零命中（2026-11-12）。官方 Wiki：[绿洲启元Lua脚本开发指南](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=NGuCmpdG)（章节"编辑器封禁策略"）。相关：[[oasis-context-locations]]

---

## 附录：ue-never-bulk-destroy-actors

在编辑器世界清理临时 Actor 时，绝对不要 `world.all_actors()` 遍历再按类（如 `is_a(SkeletalMeshActor)`）销毁。2026-12-03 我这么干，一次删掉了关卡里 6 个 Actor，其中 `CH_Base_SK_2`、`CH_Base_SK2..5` 是场景角色，不是我的临时对象。靠事务栈 `ue.transactions()` 里有 "清理临时 Actor"，`ue.editor_undo()` 把它们撤回来了。

**Why:** `is_a` 匹配到的不只是自己生成的那个，Character 和蓝图 Actor 都可能继承到同一个基类；删了不保存虽然重启能恢复，但用户当场就会看到场景少东西。

**How to apply:** 只删自己 spawn 出来的那个对象引用，并且放在 `try/finally` 里保证一定执行；要兜底清理也只按精确名字匹配。删之前先 `ue.begin_transaction(...)`，万一误删还能 `ue.editor_undo()`。

补充：编辑器世界里 `K2_DestroyActor()` 调了不一定真删（对象还在 `all_actors()` 里），`actor_destroy()` 才稳。删完要把关卡标脏，`package_is_dirty()` 会变 True——内容其实跟原来一样，但别顺手保存关卡。

---

## 附录：ugc-asset-operations

## 移动/改名：没有 move API
`ue.rename_asset` 只能同目录改名。跨目录：`dup = ue.duplicate_asset(src, dst)` → `dup.save_package()` → `ue.delete_asset(src)`；前后用 `list_assets`/`get_asset_referencers` 验证，移动前确认无引用者。一次调用别超过 3 个资产；日志 "no file mapped to UPackage" 属正常。

## 禁止直接拷贝 .uasset
2026-10-21 实例：`Icon_Item_62.uasset` 直接拷进目录，但内部对象名还是 `Icon_Item62` → ensure `Cannot make FAssetData for sub object Icon_Item62.Icon_Item62`，缩略图显示 "?"，PIE 上传失败。`git` 拷贝同理可能踩文件头版本差异。新增/改名必须走编辑器或上面的 duplicate 流程。看到这个 ensure 先怀疑绕过编辑器的拷贝/改名。

## 批量重存会静默回退别人的修复（已发生 3 次）
编辑器打开/升级工程会自动整文件重存大量 uasset（不做语义合并）。2026-10-21 赤壁"怪物不攻击"就是 `5f216c57c` 批量重存 1575 个文件，把 13 个怪物蓝图覆盖回缺 `MonsterTargetProducer` 组件的旧版，撤销了 HeQirui 当天的修复。同类：`129165a02`(10-10)、`7042bfa0e`(10-20)、`64340ce33`(10-21)。
**提交大批 uasset 前后抽查关键资产**（怪物蓝图是否含 `MonsterTargetProducer`、文件是否异常缩小），`git log` 看近期同事是否改过同一批；"功能突然坏了"先比对这些。详见 [[git-workflow-rules]]。

## 删除关卡 Actor
`ue.delete_object(Actor)` 不报错但对象仍在。用 `Actor.actor_destroy()`（实例方法；模块级不存在）→ `ue.editor_command_save_current_level()` 落盘。`ue.editor_select_actor(Actor)` 只收 1 个参数。查 Actor：`ue.get_editor_world().all_actors()`，`get_name()` 是关卡名、`get_class().get_name()` 是蓝图类名。`dir(Actor)` 会混进模块级名字，不能当实例方法列表。

## 官方 /Game 资产复制不出来，别用 copy_properties 搬粒子（2026-11-24 崩过）
`ue.duplicate_asset('/Game/...', '/CarEat/...')` 直接报 "outside the UGC asset sandbox"——`/Game`、`/Engine` 对写操作只读，`objed_duplicate_asset` 也找不到这些资产。
想绕过去用 `ue.copy_properties_for_unrelated_objects(源PS, 目标PS)` 把官方 Cascade 特效整体拷到工程内新建资产：**编辑器当场崩溃**（Crash 目录有 minidump，进程消失、MCP 端口断）。粒子系统的 `Emitters` 是 instanced internal，这条路不通。
可用的替代：① 运行时给 `ParticleSystemComponent` 调 `SetRelativeScale3D` 整体缩放（只缩颗粒尺寸，世界空间速度不缩，观感是变小变稀）；② 用 `objed_create_asset` 的「子弹/拖尾/烟雾」模板新建一个尺寸可控的近似特效，Lua 里换路径。

## PNG 导入成 Texture2D（2026-11-24 验证）
`tex = ue.import_asset(r'D:\path\MainUI_Icon_X.png', '/CarEat/Asset/UIresources/MainUI')`：资产名取文件名，所以先按最终名字复制 PNG。导入默认 `CompressionSettings=0`(Default)、`LODGroup=0`(World)、`MipGenSettings=0`、`NeverStream=False`，必须对齐项目 UI 图：`CompressionSettings=7`(TC_EditorIcon)、`LODGroup=16`(UI)、`MipGenSettings=13`(无 mip)、`NeverStream=True`、`SRGB=True`，再 `texture_update_resource()` + `save_package()`。验证看客户端日志出现 `Building textures: <名字> (BGRA8, 128X128)` 就说明 UI 真用上了。项目 UI 图标统一 128×128 白图 + alpha，运行时 `SetColorAndOpacity` 染色。

## 替换已有贴图内容：直接写源数据，绕开重导入弹窗（2026-12-08 验证）
`t.texture_set_source_data(bytearray)` **只收一个参数**（BGRA8 原始字节，行序自上而下，长度 = w*h*4），多传参数会报 "a bytes-like object is required, not 'int'"。写完 `t.texture_update_resource()`，回读 `t.texture_get_source_data(0)` 比对一致，再 `t.save_package()`（`t.package_is_dirty()` 会报 "uobject is not an UPackage"，别用）。路径同名重导入会弹阻塞对话框，这条路不用点。
透明区记得把 RGB 清零：编辑器里 alpha=0 的像素，RGB 仍会被画到别处（曾经导出带绿色彩条）。
`texture_get_data(0)` 在 TC_EditorIcon 下返回的是**未压缩** RGBA/BGRA 原文，不是 BC3。

## UMG 控件树用 ue.load_object(ue.find_class('UGCWidgetBlueprint'), path)（2026-12-08 验证）
`WidgetBlueprint` / `from unreal_engine.classes import WidgetBlueprint` 在这个构建里都不可用，会报 "cannot import name"；正确写法是上面那行，控件对象用 `ue.find_object(bp.get_path_name()+':WidgetTree.<Name>')` 取。
- `ue.widget_add(bp,'Image',名,父名)` 可用；`img.SetBrushFromTexture(tex, True)` **可用且生效**（`img.call(...)` 不行，`call()` 只收 1 个参数），设完 ImageSize 自动等于贴图尺寸。
- 按钮底样式：`btn.WidgetStyle.get_field('Normal')` 拿到的 SlateBrush 是活指针，`set_field('DrawAs', 0)` 直接生效，四个状态都要设。
- Canvas 布局：`ue.widget_slot(bp,name,'Position'/'Size',...)` **一定会失败**，改走 `btn.Slot.SetPosition(ue.FVector2D(...))` / `SetSize(...)`。
- 改完 `ue.compile_blueprint(bp)` 再 `bp.save_package()`；运行中的 PIE 不会自动刷新，要 restartclient 或重开 PIE 才看得到。
- 引擎自带的 WBP 会绑同名 Lua（如 `WBP_OpenLotteryButton.lua` 只引用 `OpenLotteryButton`），删控件前先看那个 lua 有没有按名引用。

## DataTable 行可以直接改（2026-11-25 验证）
`dt.data_table_modify_row(row_name, field_name, value) -> bool`，逐字段写，**第三参不是结构体**（传 UScriptStruct 报 "argument 2 must be str"，即第二参必须是字段名字符串）。写完 `dt.save_package()` 落盘。读：`dt.data_table_find_row(row_name).as_dict()` / `dt.data_table_get_all_rows()` / `dt.data_table_as_json()`。字段名用属性原名（如 `ItemDetails`、`Consumable`），不是界面显示名。之前记的"Python 没有 DataTable API"是错的，用 `ue_read queries=["py:data_table_modify_row"]` 查签名。

## 删资源前怎么确认没绑定（2026-12-11 验证）
1) `ue.get_asset_referencers('/包路径')` 拿硬引用者；2) 再扫一遍工程 uasset 二进制（`b'名字' in open(p,'rb').read()`），因为 DataTable 里的软路径字符串和 `ReferenceAssetList.txt` 登记都不一定算硬引用。两处都空了才能 `ue.delete_asset('/包路径')`（返回 True；`ue.get_asset` 对不存在的路径是**抛异常**不是返回 None，别拿来判断存在）。删完记得把 `ReferenceAssetList.txt` 里那行也删掉。
蓝图里引用图标的典型位置是**组件模板的默认值**：`bp.get_property('SimpleConstructionScript')` → `get_property('AllNodes')` → 每个节点的 `get_property('ComponentTemplate')`。`tpl.set_property('OasisCoinIconPath', 结构体)` 对 FSoftObjectPath 是**假成功**（读回变 None），正解是 `sp = tpl.get_property(字段名)` 直接 `sp.set_field('AssetPathName','/包.对象')`——UObject 属性返回的是活指针，改完即生效；再 `ue.compile_blueprint(bp)` + `bp.save_package()`。实例：`UGCPlayerController` 里抽奖组件的 `OasisCoinIconPath` 曾被改成 `Icon_Item_01`，恢复成官方 `Oasis_Icon_Lvzhou` 后才能删那张图。

## 其他
- 资产操作重，别在 DoString 里批量刷；`objed_create_asset` 一次 ≤3 个。注意 `sub_dir` 会自动加 `Particles/` 前缀，写 `Particles/TurretShell` 会变成 `Asset/Particles/Particles/TurretShell`。
- 资源目录规范见 [[ugc-ui-resource-placement]]。

---

## 附录：ugc-audio-import-flow

导入 wav 到 UGC 工程（2026-12-11 CarEat 炮弹音效实测）走 `ue.import_asset(绝对路径, 目标目录)`，生成的是 **AkEventObject**（Wwise 事件），同时自动产出 `Asset/WwiseAudio/<平台>/<名>.bnk` + `.wem`。

三个坑：

1. **文件名不能带下划线**，会弹「文件名有不规范字符:_」直接失败。用 `CannonFireSFX.wav` 这种纯字母名。
2. **目标目录参数会被忽略**，资产固定落在 `<工程>/Asset/WwiseEvent/<名>`（目录不存在也会自动建）。要放别的目录得导入成功后再 `UGCAskQAssetToolset.Move` 过去，并 `save_package()`。
3. **导入必定弹「Audio导入选项」框**（2D / 3D / 背景音乐 / 路径 / 导入 / 取消），选择框是 UMG 弹窗，alert 桥看不到，`alert_resolve` 不可用。GUI 专属能力（wiki 明确写了音频导入不硬编 API）。MCP 调用会一直卡住直到框被点掉；办法是并行跑一个 PowerShell：`EnumWindows` 找标题 `Audio导入选项` → `SetForegroundWindow` → DPI-aware 的 `SetCursorPos`+`mouse_event` 点「导入」（按钮在客户区约 150,278，窗口位置每次不同要实时 GetWindowRect）。点「取消」或发 `WM_CLOSE` 也能解卡。

导入后把路径写进 `ReferenceAssetList.txt`，否则打包后 Lua `UE.LoadObject` 加载不到（见 [[careat-car-anim-reference-asset-list]]）。播放接口见 [[oasis-wiki-maintenance]] 里的 audio 机制文档：3D 才支持定点播放，BGM 走 `PlaySoundWithLoop`。

## 2026-12-14 炮弹音效：导进去的不是给的文件（当前仍是错的）
- 用户给的是 `CannonFire_SFX.wav`（2.6s、499KB），工程里 `Asset/WwiseSoundWave/CannonFireSFX.wav` 却是 1.475s、283KB，两个 PCM 前 1.475s 相关系数 0.0003 —— 是**另一个完全不同的音频**，不是截断。所以游戏里听起来不一样。
- 重新导入后助手核实过 499,240 字节 / 2.6s，但**没有落进提交**：`153474dfb5` 提交里这个 wav 是 283,236→283,270 字节。现在工作区文件仍是 1.475s / 283,270 字节。用户随后说"没有发射的音效了现在"，会话中断，问题未收尾。
- 结论：**导入后必须核对文件字节数/时长（及 PCM 相关系数）再绑定**，并且提交前用 `git show <commit>:<path>` 确认进库的是正确版本。事件 ID `1879683971` 不变，重新导入覆盖 wav 后不用重绑 `Skill_CarCannon`。
- 要修：把 2.6s 源文件复制到工程外、去下划线改 `CannonFireSFX.wav`，重新走导入覆盖现有资产，核对 499,240 字节后再让用户提交。音效挂在 `Skill_CarCannon` 的 `PESkillTask_PlaySound` 上，不是炮弹蓝图。
