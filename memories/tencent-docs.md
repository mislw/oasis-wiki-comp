---
name: tencent-docs
description: 用户级配置，HTTP + Authorization 头，token 在 ~/.claude.json；策划案/数值以线上最新为准，禁止 MCP 改
metadata:
  node_type: memory
  type: reference
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：tencent-docs-mcp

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

---

## 附录：tencent-docs-read-only

腾讯文档（docs.qq.com）里的策划案、数值表等共享文档，我们只能读，不能改；需要变更时由策划（如 yedda）自己改。

2026-11-23 用户再次明确：以后策划案**先查线上最新版**（例如《【吞噬战车】- 策划案汇总》 `https://docs.qq.com/sheet/DYkp0Z3F1cnV0YXR6`），线上为准；本地 `Docs/` 下的设计案只是派生稿，可以改本地稿，但不能回写腾讯文档。

**Why:** 2026-11-02 我未经允许把《我在山海当阁主》数值文档V1 的「参数与概率」F6:F13 改成引用离线页，用户明确制止并要求还原。这些文档是策划的共享资产，改动会出现在他人的协作视野和版本历史里。

**How to apply:** 对 tencent-docs MCP 的任何写操作（sheet_set_*、sheet_delete_*、doc_insert_*、doc_replace_*、manage_rename/move 等）一律不做；只读查询可以。需要改文档时，把建议内容整理给用户，由用户转给策划。相关：[[tencent-docs-mcp]]、[[git-workflow-rules]]。
