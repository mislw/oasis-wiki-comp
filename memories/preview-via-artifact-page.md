---
name: preview-via-artifact-page
description: 给用户看候选图/对比图时发布成浏览器可打开的 artifact 页面，别只报文件夹路径
metadata:
  node_type: memory
  type: feedback
  originSessionId: 26a7fa72-3795-404c-b276-a70e2e560fa8
  modified: 2026-11-24T09:50:03.844Z
---

用户明确说过：生成图、候选对比、效果预览这类东西"能不能像 codex 那样放出来，而不是我还得找的"，并认可后续都用这种方式。

**Why:** 图片放在 `D:\tools\caricon\` 这类工程外目录，用户要自己去资源管理器翻，体验差；聊天里贴路径也点不开。他说"算了就正常来吧"之后仍然认可"后续就用这个浏览器的方式"。

**How to apply:** 用 `publish_artifact` 把图做成一个自包含 HTML 页面（图片用 `files` 参数按相对路径带上），给地址并 `open_artifact` 直接打开。页面里放：大图、实际尺寸（128px 原样显示）、真实控件里的模拟效果、和现有资产的横向对比。图源文件仍按 [[file-placement-rules]] 放工程外，不进仓库。
