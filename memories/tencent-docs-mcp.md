---
name: tencent-docs-mcp
description: 腾讯文档 MCP 已配置为用户级 tencent-docs（HTTP，Authorization 头鉴权），token 在 ~/.claude.json
metadata:
  node_type: memory
  type: reference
  originSessionId: 7fc0b2ea-d934-45a3-906d-ea9fd8807564
  modified: 2026-10-23T06:42:20.681Z
---

腾讯文档 MCP 已在 **用户级** 配置（`~/.claude.json` 的 `mcpServers.tencent-docs`），不是项目 `.mcp.json`，避免 token 随 Oasis 仓库提交。

- Endpoint：`https://docs.qq.com/openapi/mcp`，transport `http`（streamable HTTP，无状态，无 Mcp-Session-Id）
- 鉴权：header 必须叫 `Authorization`，值就是 token 本身（不带 `Bearer`）。用别的 header 名会报 400006 UNAUTHENTICATED
- Token 存放：`~/.claude.json` 内，别复制到仓库或脚本里；重新配置用：
  `claude mcp add -s user -t http tencent-docs https://docs.qq.com/openapi/mcp -H "Authorization: <token>"`
- 工具数量约 226 个（doc/sheet/slide/smartsheet/manage/get_user_info 等），工具 schema 较多
- 常见错误码：400006 鉴权失败、400007 限频（免费 2000 次/天）、400012 token 失效
- 生效时机：改完配置要新开会话才有工具，当前会话不会热加载；参见 [[session-cache-hygiene]]

**Why:** 官方文档页（docs.qq.com/open/document/mcp/）只讲概念，真正的接入地址和 header 格式在外链的登录可见文档里，排查过一次就别再翻。

**How to apply:** 用户提到腾讯文档/腾讯表格相关操作时，直接用 `mcp__tencent-docs__*` 工具；若工具不存在，先确认本会话是否在配置之后启动。
