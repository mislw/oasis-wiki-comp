---
name: ugcaskq-mcp-bridge-fragility
description: UGCAskQ MCP 桥接端点已改为 /mcp（/sse 已 404）；12463 端口消失代表桥接静默死亡，render_thumbnail/PIE stop 是已知诱因
metadata:
  node_type: memory
  type: project
  modified: 2026-11-26T07:57:20.046Z
  originSessionId: 9dfcaa42-7460-4744-861f-b08a3cc7bb6a
---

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
