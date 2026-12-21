---
name: ugc-mcp-bridge
description: 端点 12463/mcp、端口消失通常编辑器没崩、render_thumbnail/PIE stop 是诱因；按类查资产会全量加载用 find_assets_by_class、LineTrace 要传全参数
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：ugcaskq-mcp-bridge-fragility

2026-10-20 14:30:49，另一个会话对 WidgetBlueprint `CurrencyExchange` 执行 `ue_py` 的 `render_thumbnail(860,490)` 后，编辑器内 UGCAskQ 的 MCP 服务端静默死亡：

- `netstat -ano | grep 12463` 无监听，Claude 侧报 `server 'ugcaskq' has disconnected`，重连 1/5~5/5 全失败；
- 编辑器进程 `ShadowTrackerExtraUGCEditor.exe` 仍存活且 `Responding=True`，PIE 客户端日志继续写；编辑器主日志停在崩溃点 14:30:53；
- 恢复只能从编辑器侧重开 UGCAskQ 面板的 MCP Server，或重启编辑器；重启前注意其他会话可能有未保存资产（本次 CurrencyExchange 工作区是脏的）。

**Why:** MCP 断开不等于编辑器崩溃，盲目重启会连带丢掉 PIE 和其他会话未保存改动；而 `render_thumbnail`/`get_editor_window` 这类截图反射在 PIE 启动期间风险最高。

**How to apply:** 遇到 MCP 断连先查 12463 端口与编辑器 `Responding`，再决定是否让用户重启；PIE 期间不要用 ue_py 做缩略图/窗口截图，改用编辑器 UI。建表相关流程见 [[ugc-custom-datatable-creation]]

**2026-11-18 又改回来一次**：`UGCProjects/.mcp.json`（这个文件是 git 跟踪的）仍是老的 `sse` + `/sse`，会话启动直接 404；已改成 `type: http` + `http://127.0.0.1:12463/mcp` 并用 `/mcp` 的 `tools/list` 验过可用（返回 ue_pie/ue_py/ue_read 等 10 个工具）。`StealItemV2/.mcp.json` 已是新写法，不用动。改完要重开会话才生效，本会话里的 ugcaskq 依旧是断的，可以先用下面说的 curl/自写脚本绕过。

**2026-11-16 端点迁移**：桥接现在只提供 Streamable HTTP `http://127.0.0.1:12463/mcp`，老配置里的 `/sse` 返回 404，MCP 客户端会在会话启动时报 `SSE error: Non-200 status code (404)` 而整场用不了 ugcaskq。已把 `UGCProjects/.mcp.json` 和 `UGCProjects/StealItemV2/.mcp.json` 的 `type` 改成 `http`、url 改成 `/mcp`（两个文件都未被 git 跟踪）。改完要重开会话才生效。绕过方式：可以直接用 curl/node 对 `/mcp` 发 JSON-RPC（initialize 拿 `Mcp-Session-Id`，后续带该头调 `tools/call`），工具名是 `ue_pie`（start/stop/status/doluastring/wait/createclient）、`ue_py`、`ue_read`、`call_toolset` 等。

**2026-11-12 18:12 再次发生**：`ue_pie stop` 调用时 ECONNRESET，随后 12463 端口无监听（curl 000），编辑器进程存活、上传心跳日志仍在写；`mcp.mjs init` 重连失败。诱因不是 render_thumbnail，而是 PIE stop 进行中连接被重置。恢复仍需用户在编辑器侧重启 UGCAskQ 的 MCP Server（或重启编辑器）。

**2026-11-26 更严重的一次**：`ue_pie stop` 返回 ECONNREFUSED，这次不只是桥接死——`tasklist` 里 `ShadowTrackerExtraUGCEditor.exe` 整个没了，PIE 客户端也一起退，等于编辑器被带走。所以 stop 之后必须查进程，别默认编辑器还在。用户重开编辑器后桥接自愈，无需改 .mcp.json。

---

## 附录：ugc-mcp-asset-query-loads-everything

`ue.get_assets_by_class('AnimSequence')` 内部对每条 FAssetData 调 GetAsset()，会把全部动画加载进内存：2026-11-02 实测 MCP 调用超时，并让 10 个基础包骨骼（GZChicken_SK、OwlMaster/SoarBat 等 `/Game/...` Skeleton）在编辑器里变成 modified。安全写法是 `ue.find_assets_by_class('AnimSequence', '/Game/Arts_Player_PVE/Wolf')`（只查注册表、带路径过滤，返回 dict 的 load_path），或 `ue.list_assets(path)`。

同一天的另一个坑：Lua 里 `KismetSystemLibrary.LineTraceSingleForObjects` 只传前 6 个参数时，绑定层会为 TraceColor/TraceHitColor/DrawTime 各报一条 `LuaExtend::FetchPropertyValue Failed`（不致命但刷错误日志）；把 `EDrawDebugTrace.None, nil, true, {R,G,B,A}, {R,G,B,A}, 0` 全部显式传入即可。项目里 `UGCGameState:FindCanDropPosLite` 仍是 6 参写法。

**How to apply:** 按类查资产一律用 find_assets_by_class 并带路径；被标脏的 /Game 资产不是项目资产，不要保存，重启编辑器即恢复。相关：[[ugcaskq-mcp-bridge-fragility]]。
