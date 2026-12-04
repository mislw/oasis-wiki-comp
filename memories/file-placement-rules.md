---
name: file-placement-rules
description: 临时文件放工程外：验证截图和设计案 md 都不进仓库（截图曾堆 238MB、数字开头 png 卡 PIE）
metadata:
  node_type: memory
  type: feedback
  modified: 2026-11-24T00:45:45.052Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

**规则**：验证截图、设计案/策划整理 md 一律写到项目外的缓存目录（`~/.codex/tmp/...`、`~/.codex/oasis-project-cache/<项目>/planning/`），不落进 UGC 工程目录。

**Why:** 2026-10 曾在工程目录堆了 238MB 截图污染 Git；数字开头的 png（如 `1.png`）会让 PIE 启动卡住；设计案 md 进仓库会和策划文档版本脱节。

**How to apply:** 截图存 `%TEMP%` 或 `~/.codex/tmp/<task>/`；要说"打开给你看"时再拷到会话目录。交付给用户看的文档放在会话工作目录里，不放 scratchpad。
