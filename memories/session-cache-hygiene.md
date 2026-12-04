---
name: session-cache-hygiene
description: 用户确认的会话/缓存成本规则：新任务新会话、离开前 compact、少开并行会话、别中途改 MCP
metadata:
  node_type: memory
  type: feedback
  originSessionId: 9aed9095-226a-4235-9fd0-7120c5edfbcc
  modified: 2026-10-21T07:38:53.079Z
---

用户（2026-10-21）同意按这四条控制未缓存输入成本：

1. 新任务开新会话；只有真正需要旧上下文才恢复旧会话——恢复会全量重读历史，长会话恢复一次的成本远高于开新会话。
2. 长会话预计闲置超过约 5 分钟，离开前先 `/compact`（缓存还热时做），回来再续聊；否则下一条请求整段重读。
3. 同类工作串在一个会话里做，控制每天新会话数量；每个新会话固定约 5 万 token 冷启动（主要是 MCP 工具 schema）。
4. 纯代码/文档任务关掉用不上的 MCP server，并在会话开始时定好配置；不要在会话中途改 MCP/skill 配置，前缀变化会让后续请求全部缓存失效。

**Why:** 2026-10-21 账单分析显示未缓存输入约占总花费 1/3，主要来自隔夜恢复长会话（当天 1.15M）、空闲后缓存过期（0.25M）和新会话冷启动；命中率随会话结构波动大，不宜当 KPI，看未命中 token 绝对量。

**How to apply:** 发现用户要恢复旧长会话、或长会话即将长时间闲置时，先提醒并建议开新会话或先 compact；规则已写入 `oasis-wiki` skill 的 Context Budget（Session And Prompt-Cache Hygiene）。数据口径见 [[cc-switch-usage-cache-analysis]]。
