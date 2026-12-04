---
name: local-moss-image-generation
description: E:\ai-image 是本地 ComfyUI+MOSS-Image 生图（8188 API / 8190 网页），可直接调用出游戏 UI 图
metadata:
  node_type: memory
  type: reference
  originSessionId: 49e6cdfd-1e9d-470b-9dbf-76e04a597213
  modified: 2026-11-03T05:22:53.360Z
---

本地生图环境在 `E:\ai-image\MOSS-Image`（RTX 5060 8GB，便携 Python，权重 int8 量化共 12GB）。
**2026-11-03 起用户指定默认生图走 Agnes 在线 API（[[agnes-image-api]]），本地 MOSS 降为兜底**：离线、隐私素材、或 Agnes 体验期结束时使用。

**启动后端（ComfyUI，端口 8188，约 20s 就绪）：**
```
"E:/ai-image/MOSS-Image/python/python.exe" -s "E:/ai-image/MOSS-Image/ComfyUI/main.py" --port 8188 --disable-auto-launch
```
用户平时用 `一键启动.bat`（同时起 8190 网页界面并开浏览器）。

**直接调用（已验证 2026-11-03）：**
- 命令行脚本 `ComfyUI/test_moss.py "提示词" 宽 高 步数`，POST 到 `http://127.0.0.1:8188/prompt` 再轮询 `/history/{prompt_id}`，产物在 `ComfyUI/output/`。
- 标准 ComfyUI API 可用：`/prompt` + `/history` + `/view`；工作流结构见 test_moss.py 或 `webui/app.py:build_workflow`（UNETLoader+CLIPLoader(type=moss_image)+VAELoader+EmptyFlux2LatentImage+KSampler cfg3.0 euler/simple）。
- 8190 webui 有 `POST /api/generate`（text2img，body 支持 prompt/width/height/steps/batch/seed/negative/init_image/denoise，init_image 走图生图）、`/api/cowart_export`（导出 Cowart UI 交接包到 `ComfyUI/output/cowart/`，配合 oasis-wiki skill）。
- 精确排版用 `MOSSImageLayoutPrompt` + `Create Bounding Boxes` 节点（海报/菜单/图文卡片）。

**显存约束（重要）：**
- 512×512 12 步实测约 30s（含首次加载）；1024×1024 40 步需 206s、峰值 7.29GB。
- 编辑器开着时基线已占约 4.3GB，1024 会 OOM；编辑器开着时只用 ≤768。
- ComfyUI 跑完会把模型留在显存（总量到 ~6.6GB），批量任务做完要停掉后端把显存还给编辑器。

生成的 UI 贴图按 [[ugc-ui-resource-placement]] 放 `Asset/UIresources/<模块>/`；验证产物别进工程目录（[[file-placement-rules]]）。
