---
name: agent-desktop-computer-use
description: 本机已装 agent-desktop（UIA 桌面自动化 CLI+MCP），可读写 Windows 应用控件树；UE 编辑器无 UIA 树
metadata:
  node_type: memory
  type: project
  originSessionId: 6238c4fc-371f-418e-b3ea-4f051fad7276
  modified: 2026-11-17T01:50:49.828Z
---

2026-11-13 在用户要求下部署了 vercel-labs/agent-desktop（v1.3.0，Windows UIA）。

- 全局 npm 安装：`npm.cmd install -g agent-desktop`（npm 11 需 `--allow-scripts=agent-desktop` 才会装原生二进制，否则每次多 125ms 走 Node launcher）。
- 原生 exe：`C:\Users\Administrator\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node_modules\agent-desktop\bin\agent-desktop-win32-x64.exe`
- MCP 已用户级注册到 `~/.claude.json`：`agent-desktop`（stdio，该 exe + `mcp`），工具名 `desktop_*`，**新会话重启后可用**。
- Bash 里直接 `agent-desktop <cmd>` 也完全可用（`agent-desktop.cmd` 在 PATH）。
- 已接入：Codex `~/.codex/config.toml` 的 `[mcp_servers.agent-desktop]`（`codex mcp list` 验过 enabled）；CC Switch 库 `~/.cc-switch/cc-switch.db` 的 `mcp_servers` 表新增 id=agent-desktop，enabled_claude/enabled_codex=1。
- WorkBuddy 接不了 `connectors/default/mcp.json`：它的 MCP 全来自插件/账号（日志里是 `custom-mcp:*`，plugin catalog），这个文件只是市场连接器注册表，写进去不生效。要加只能走它界面里的自定义 MCP。

用法要点：先 `agent-desktop skills get desktop` 和 `skills get platform`；ref 形如 `@<snapshot_id>:eN`，动作后要重新 snapshot 验证；`--headed` 才动真鼠标键盘，默认走语义 API 不动焦点。错误 `AMBIGUOUS_TARGET`/`STALE_REF` 就重拍快照。

用户口径（2026-11-13）："需要操控电脑就用这个" —— 要动真实窗口/点界面时优先用 agent-desktop，别再手写 PowerShell/UIA 脚本。

已知限制：**UE 编辑器（ShadowTrackerExtraUGCEditor.exe）UIA 树 ref_count=0**，Slate 不暴露控件，所以没法用它点编辑器 UI——编辑器操作仍走 ugcaskq MCP / 编辑器内脚本。Win11 Notepad、Electron 应用（微信/抖音/Claude）读树正常。

**打开 UGC 项目的正确路径（2026-11-13 踩坑）**：走 WeGame 启动页 → 找项目名 → 单击「打开」→ 项目浏览器，**不要直接拉编辑器 exe**（会被 WeGame 拦，白开一次）。另外取窗口 bounds 和点击之间不能有任何会挪窗口的操作（`focus-window` 会把窗口重新居中，坐标全偏、点空）；UE 编辑器冷启动本身约 4 分钟，别当成卡死。相关：[[ugcaskq-mcp-bridge-fragility]]、[[ugc-pie-verification-pitfalls]]
