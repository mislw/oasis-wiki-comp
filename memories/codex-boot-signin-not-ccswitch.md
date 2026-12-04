---
name: codex-boot-signin-not-ccswitch
description: Codex 开机卡在登录页的排查结论——不是 cc-switch 覆盖 auth.json，是桌面版冷启动 account/read 超时；cc-switch 4.0.15 有已知登录丢失 bug
metadata:
  node_type: memory
  type: project
  originSessionId: 90ae3d9f-a5c5-47ea-9068-5564f02ae3a1
  modified: 2026-10-21T02:13:17.434Z
---

2026-10-21 排查「每次开 Codex 都要重新登录」：Codex 桌面版 26.1013.4894（MSIX，注册了 StartupTask 随机启动）在冷启动时 `account/read` 报 `workspace routing discovery timed out`（约 29 秒），`getAuthStatus` 超时，渲染层 59–66 秒才挂载，界面直接停在 Sign in to ChatGPT。10-20、10-21 两个早上都是这个模式，用户随后手动登录。

**Why:** 判断不是 cc-switch 的原因：`~/.codex/auth.json` 在两次登录之间 mtime 未变；cc-switch 日志全生命周期只有一条 `[SWITCH]`（10-19 16:41 切 Claude），从未切过 Codex；它只在启动时初始化并每分钟只读同步 Codex 会话。cc-switch 数据库里存的官方 Codex token 快照是 10-19 08:36 的旧 token，但从未被写回。

**How to apply:** 下次再遇到，先让用户完全退出 Codex 再打开（不要直接重登），若直接进主界面即证实冷启动超时；建议关闭 Codex 的随机自启、等系统稳定后再开。cc-switch 仍是隐患：用户版本 4.0.15 早于修复「重启丢 Codex 登录/卡登录页」的 4.0.16/4.0.17（#8431/#8573），且 `preserveCodexOfficialAuthOnSwitch=false`，建议升级并打开「保留官方登录」。相关：[[ugcaskq-mcp-bridge-fragility]] 之外的本机工具环境问题。
