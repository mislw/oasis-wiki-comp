---
name: agent-memory-sync
description: D:\tools\agent-memory-sync，Claude 记忆镜像到 Codex（AGENTS.md 托管区块）+ Codex notes/rollout 导入 Claude，手动跑 sync
metadata:
  node_type: memory
  type: reference
  modified: 2026-12-21T00:48:20.000Z
  originSessionId: 159dc933-b79f-4398-85ef-bce86adee1c1
---

2026-12-18 自建的轻量记忆同步脚本：`D:\tools\agent-memory-sync\memory_sync.py`（纯标准库 Python，用 `~/.local/bin/python3.12.exe -I -X utf8` 跑）。

**用法**
- 看计划不写文件：`python memory_sync.py status`
- 双向同步：`python memory_sync.py sync`（可加 `--only claude-to-codex|codex-to-claude`、`--dry-run`、`--prune`、`--no-rollouts`、`--no-notes`）
- 没有后台常驻，Codex/Claude 任一边产生新结论后手动跑一次；连跑两次第二次应为"没有需要同步的改动"。

**Claude -> Codex**
- 把 Claude 记忆里非 Codex 来源的条目镜像到 `D:\tools\agent-memory-sync\mirror\claude\`（同名 md + `MEMORY.md` 索引，去掉 Codex 同步段）。
- `~/.codex/AGENTS.md` 末尾维护 `<!-- BEGIN/END agent-memory-sync -->` 区块，只写镜像索引路径和条数，每个 Codex 会话自动加载。
- 不动 `~/.codex/memories/` 这个 Codex 自己的 git 仓库，避免和它的自动整理冲突。

**Codex -> Claude**
- 导入 `~/.codex/memories/extensions/ad_hoc/notes/*.md` 和 `rollout_summaries/*.md`，在 Claude 记忆目录生成 `codex-note-*.md` / `codex-rollout-*.md`（frontmatter 带 `metadata.source: codex` 和 `source_path`）。
- Claude `MEMORY.md` 末尾「## 来自 Codex 的同步」段由脚本按标记维护，别手改段内行。
- 源已删除的条目默认保留并提示，`--prune` 才删。

**维护要点**
- 增量靠 `state/manifest.json`（源/目标 sha256）；首次备份在 `state/backups/`。
- 改了转换模板或解析规则要把脚本里的 `CONVERTER_VERSION` 加 1，否则老条目不会重生成。
- 只搬文件不做语义去重，同一结论两边各有一份是正常的。相关 [[oasis-context-locations]]。

**2026-12-29 改动**：`update_claude_index` 渲染索引时对 title 截 22 字、desc 截 30 字（只影响 Claude `MEMORY.md` 的「来自 Codex 的同步」段，manifest 仍存完整标题/80 字短描述），把索引从 31.7KB 压到 22.9KB；没 bump `CONVERTER_VERSION`，因为索引每次 sync 重算。
