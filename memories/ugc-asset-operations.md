---
name: ugc-asset-operations
description: UGC 资产操作规则：移动要复制+删（无 move API）、禁止直拷 uasset、批量重存会回退别人修复、删关卡 Actor 用 actor_destroy
metadata:
  node_type: memory
  type: reference
  modified: 2026-12-11T09:13:58.738Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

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
