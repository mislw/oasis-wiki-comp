---
name: oasis-context-locations
description: 接手前先读的三处历史：Codex 记忆库、oasis-project-cache 项目知识、Claude 会话 jsonl
metadata:
  node_type: memory
  type: reference
  modified: 2026-11-24T00:45:40.460Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

## Codex 记忆库 `C:\Users\Administrator\.codex\memories\`
`MEMORY.md`（按 Task Group 的提炼）、`memory_summary.md`（用户画像/偏好/项目索引）、`rollout_summaries/`（每次任务详细总结）、`raw_memories.md`（原始记录，量大按需 grep）。RedCliff 历史上下文主要在这。

## 项目级蒸馏知识 `~/.codex/oasis-project-cache/<项目>-<hash>/`
- `features/*.md` + `features.tsv` 索引：已验证的功能记忆。
- `planning/*.md`：需求、系统、经济、UI/关卡流程、决策、待确认。
- `index/`：工程结构索引。
项目键：StealItemV2 `StealItemV2-cde98a3b2ab9`、RedCliff `RedCliff-315ec4dafe7f`、CarEat `CarEat-5ec51d1fd714`。
**回答历史功能/资产/数值/决策前先 `rg` features.tsv 和 planning/，再打开源码核对。**

## Claude 会话记录
`C:\Users\Administrator\.claude\projects\<路径slug>\<sessionId>.jsonl`（每个工作目录一个 slug；记忆统一放在 `...UGCProjects/memory/`）。
提取姿势：只取 `type` user/assistant、`isSidechain` 为假、content 里的 text 块；跳过带 `toolUseResult` 的 user 行；先看全部 user 原话，再看每会话最后 2~3 条 assistant 总结。单文件可能十几 MB（base64 图片），逐行 `json.loads` 不要整文件载入。Python 用 `~/.local/bin/python3.12.exe -I -X utf8`。
2026-11-17 侧边栏 55 个旧会话已归档（不删内容，可在「已归档」恢复）。

相关 [[oasis-wiki-maintenance]]、[[session-cache-hygiene]]。
