---
name: ugc-lua-get-class-and-softpath
description: UGC Lua 里取运行时类名要用 UGCObjectUtility.GetObjectClass（GetClass/get_class 都是 nil），DataTable 软路径字段要用 UE.GetName/UE.GetPathName
metadata:
  node_type: memory
  type: project
  originSessionId: 26a7fa72-3795-404c-b276-a70e2e560fa8
  modified: 2026-11-24T09:03:51.080Z
---

UGC Lua 里 Actor 上 `GetClass()` 和 `get_class()` 都**不存在**（调用报 `attempt to call a nil value`）。取运行时类：`UGCObjectUtility.GetObjectClass(Pawn)`，再 `UE.GetName(Class)` 得到短类名（如 `BP_TestMonster_C`）。

DataTable 里的 SoftClassPath/SoftObjectPath 字段（例如 `Row.BPClass`）是 userdata：`tostring()` 只返回 `[userdata: 0x...]`，`ToString()`/`get_asset_path_name()` 也都没有。要字符串就用 `UE.GetName(Row.BPClass)`（短名）或 `UE.GetPathName(Row.BPClass)`（全路径）。

**Why:** 2026-11-24 在 CarEat 做怪物掉落时实测，两处都踩了坑：先用 `MobPawn:GetClass()` 直接崩在回调里，改 `tostring(Row.BPClass)` 又拿不到路径。

**How to apply:** 需要按怪物配表反查 ID 时，用 `UE.GetName(UGCObjectUtility.GetObjectClass(MobPawn))` 对齐 Monster 表 `UE.GetName(Row.BPClass)`。另外 `GameplayStatics.GetAllActorsOfClass(ctx, 精确BP类)` 在 DS 上可能返回 0，用父类（如 `/Script/Engine.Character`）查再自己过滤类名更稳。相关 [[careat-exp-orb-drop-global-message]]。
