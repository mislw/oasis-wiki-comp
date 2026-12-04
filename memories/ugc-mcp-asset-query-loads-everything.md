---
name: ugc-mcp-asset-query-loads-everything
description: "UGCAskQ 里 ue.get_assets_by_class 会加载全部匹配资产，查动画时超时并把一批 /Game 骨骼标脏；用 find_assets_by_class(类名, 路径)"
metadata:
  node_type: memory
  type: reference
  originSessionId: 4f24471e-cab0-46a6-9ad4-e57d0b7e7852
  modified: 2026-11-02T02:52:47.938Z
---

`ue.get_assets_by_class('AnimSequence')` 内部对每条 FAssetData 调 GetAsset()，会把全部动画加载进内存：2026-11-02 实测 MCP 调用超时，并让 10 个基础包骨骼（GZChicken_SK、OwlMaster/SoarBat 等 `/Game/...` Skeleton）在编辑器里变成 modified。安全写法是 `ue.find_assets_by_class('AnimSequence', '/Game/Arts_Player_PVE/Wolf')`（只查注册表、带路径过滤，返回 dict 的 load_path），或 `ue.list_assets(path)`。

同一天的另一个坑：Lua 里 `KismetSystemLibrary.LineTraceSingleForObjects` 只传前 6 个参数时，绑定层会为 TraceColor/TraceHitColor/DrawTime 各报一条 `LuaExtend::FetchPropertyValue Failed`（不致命但刷错误日志）；把 `EDrawDebugTrace.None, nil, true, {R,G,B,A}, {R,G,B,A}, 0` 全部显式传入即可。项目里 `UGCGameState:FindCanDropPosLite` 仍是 6 参写法。

**How to apply:** 按类查资产一律用 find_assets_by_class 并带路径；被标脏的 /Game 资产不是项目资产，不要保存，重启编辑器即恢复。相关：[[ugcaskq-mcp-bridge-fragility]]。
