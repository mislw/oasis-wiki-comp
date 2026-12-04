---
name: cc-switch-usage-cache-analysis
description: CC Switch 用量/缓存命中数据在 ~/.cc-switch/cc-switch.db，附口径和 2026-10-21 的分析结论
metadata:
  node_type: memory
  type: reference
  originSessionId: 9aed9095-226a-4235-9fd0-7120c5edfbcc
  modified: 2026-10-21T07:39:05.697Z
---

CC Switch 的用量统计存在 `C:\Users\Administrator\.cc-switch\cc-switch.db`（SQLite），核心表 `proxy_request_logs`，按请求记录 input / cache_read / cache_creation / output token 与成本。`created_at` 是 Unix 秒；SQLite 的 `strftime('%s', '2026-10-19 00:00:00')` 按 **UTC** 解析，做本地时间窗要自己换算（+08:00）。没有 sqlite3 CLI，用 Node 24 的 `node:sqlite`。

界面口径：缓存命中率 = cache_read / (input + cache_read + cache_creation)；截图统计的是当前供应商（DeepSeek V4.1 Flash）+ claude-desktop 代理这一路的数据，不是全部。

2026-10-21 结论：命中率 99.7%→98.2% 不是缓存退化，而是会话结构变化——隔夜恢复长会话全量重读、空闲 >5 分钟缓存过期、新会话固定冷启动摊在小得多的总用量上；排除这些后纯会话内命中率两天都是 99%+。应对规则见 [[session-cache-hygiene]]。
