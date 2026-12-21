---
name: codex-desktop-notes
description: cc-switch 用量数据口径（proxy_request_logs）；开机卡登录页不是 cc-switch
metadata:
  node_type: memory
  type: reference
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：cc-switch-usage-cache-analysis

CC Switch 的用量统计存在 `C:\Users\Administrator\.cc-switch\cc-switch.db`（SQLite），核心表 `proxy_request_logs`，按请求记录 input / cache_read / cache_creation / output token 与成本。`created_at` 是 Unix 秒；SQLite 的 `strftime('%s', '2026-10-19 00:00:00')` 按 **UTC** 解析，做本地时间窗要自己换算（+08:00）。没有 sqlite3 CLI，用 Node 24 的 `node:sqlite`。

界面口径：缓存命中率 = cache_read / (input + cache_read + cache_creation)；截图统计的是当前供应商（DeepSeek V4.1 Flash）+ claude-desktop 代理这一路的数据，不是全部。

2026-10-21 结论：命中率 99.7%→98.2% 不是缓存退化，而是会话结构变化——隔夜恢复长会话全量重读、空闲 >5 分钟缓存过期、新会话固定冷启动摊在小得多的总用量上；排除这些后纯会话内命中率两天都是 99%+。应对规则见 [[session-cache-hygiene]]。

---

## 附录：codex-boot-signin-not-ccswitch

2026-10-21 排查「每次开 Codex 都要重新登录」：Codex 桌面版 26.1013.4894（MSIX，注册了 StartupTask 随机启动）在冷启动时 `account/read` 报 `workspace routing discovery timed out`（约 29 秒），`getAuthStatus` 超时，渲染层 59–66 秒才挂载，界面直接停在 Sign in to ChatGPT。10-20、10-21 两个早上都是这个模式，用户随后手动登录。

**Why:** 判断不是 cc-switch 的原因：`~/.codex/auth.json` 在两次登录之间 mtime 未变；cc-switch 日志全生命周期只有一条 `[SWITCH]`（10-19 16:41 切 Claude），从未切过 Codex；它只在启动时初始化并每分钟只读同步 Codex 会话。cc-switch 数据库里存的官方 Codex token 快照是 10-19 08:36 的旧 token，但从未被写回。

**How to apply:** 下次再遇到，先让用户完全退出 Codex 再打开（不要直接重登），若直接进主界面即证实冷启动超时；建议关闭 Codex 的随机自启、等系统稳定后再开。cc-switch 仍是隐患：用户版本 4.0.15 早于修复「重启丢 Codex 登录/卡登录页」的 4.0.16/4.0.17（#8431/#8573），且 `preserveCodexOfficialAuthOnSwitch=false`，建议升级并打开「保留官方登录」。相关：[[ugcaskq-mcp-bridge-fragility]] 之外的本机工具环境问题。
