---
name: ugc-asset-operations
description: UGC 资产操作规则：移动要复制+删（无 move API）、禁止直拷 uasset、批量重存会回退别人修复、删关卡 Actor 用 actor_destroy
metadata:
  node_type: memory
  type: reference
  modified: 2026-11-25T09:02:45.898Z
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

## DataTable 行可以直接改（2026-11-25 验证）
`dt.data_table_modify_row(row_name, field_name, value) -> bool`，逐字段写，**第三参不是结构体**（传 UScriptStruct 报 "argument 2 must be str"，即第二参必须是字段名字符串）。写完 `dt.save_package()` 落盘。读：`dt.data_table_find_row(row_name).as_dict()` / `dt.data_table_get_all_rows()` / `dt.data_table_as_json()`。字段名用属性原名（如 `ItemDetails`、`Consumable`），不是界面显示名。之前记的"Python 没有 DataTable API"是错的，用 `ue_read queries=["py:data_table_modify_row"]` 查签名。

## 其他
- 资产操作重，别在 DoString 里批量刷；`objed_create_asset` 一次 ≤3 个。注意 `sub_dir` 会自动加 `Particles/` 前缀，写 `Particles/TurretShell` 会变成 `Asset/Particles/Particles/TurretShell`。
- 资源目录规范见 [[ugc-ui-resource-placement]]。
