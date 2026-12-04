---
name: oasis-wiki-ui-pipeline-codex-only
description: oasis-wiki 的 UI 生产流水线依赖 Codex 内置 image-generation/ImageOptimize/image_gen，Claude Code 环境跑不通
metadata:
  node_type: memory
  type: project
  originSessionId: ce2d9a8c-0941-43bc-a996-079e59a00abd
  modified: 2026-11-27T09:58:42.256Z
---

oasis-wiki 的 Cowart / game-ui 生产流水线是照 Codex 环境写的，硬依赖三个 Codex 宿主自带能力：`image-generation` Skill、它里面的 `image_optimize` 工具、以及出图用的内置 `image_gen` 工具。这三个都不在 skill 包里，`~/.claude/skills` 和 `~/.codex/skills` 都没有独立目录，同事只下载 skill 不可能补齐。

硬卡点有两处：`scripts/game-ui/prepare_image_generation.py` 看不到 `image_gen` 直接退出码 3 打 `IMAGE_GENERATION_UNAVAILABLE`；`scripts/game-ui/generation_pipeline.py` 校验 `required_capability == codex_builtin_image_gen` 会 raise。

要留在 Claude Code 跑，必须改 skill：第 4 步换成本地产出 schema-1 `ImageGenerationSpec`，第 7 步接 [[agnes-image-api]] 或 [[local-moss-image-generation]]，并放宽两个脚本的硬校验；代价是偏离作者规范、Cowart 的 SHA 溯源链会断。

**Why:** 2026-11-27 同事在 Claude Code 里调这套 UI 生成，卡在「图片处理前置步骤」并误判为环境缺工具链。
**How to apply:** 有人报 image_optimize / image-generation 调不到，先说明这是 Codex 内置能力、不是安装问题，建议直接去 Codex 跑；要在 Claude 用则单独改一版分支，先征得用户同意。相关：[[oasis-wiki-maintenance]]、[[preview-via-artifact-page]]。
