---
name: image-generation
description: Agnes 在线生图默认（图像免费、视频余额 0）；本地 MOSS-Image E:\ai-image ComfyUI 8188/8190 兜底
metadata:
  node_type: memory
  type: reference
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：agnes-image-api

Agnes AI 国际站，OpenAI 兼容中转。Base URL：`https://apihub.agnes-ai.com/v1`。
**用户已指定（2026-11-03）：后续说"生图"默认用这个 API**（英文提示词）；本地 MOSS 只在离线、或素材不便外发时作兜底。
API Key 存在 `C:\Users\Administrator\.agnes-api-key`（本地秘密文件，勿写进仓库、勿外传）。
文档：https://agnes-ai.com/zh-Hans/docs/agnes-image-25-flash （网页抓不动时用每页的 `.md` 后缀，如 `.../docs/agnes-image-25-flash.md`）。

**模型**（GET /v1/models 实测）：`agnes-image-2.5-flash`（最新，推荐）、`agnes-image-2.1-flash`、`agnes-image-2.0-flash`；视频 `agnes-video-2.5`、`agnes-video-2.5-flash`；文本 `agnes-2.5-flash/pro`、`agnes-3.0-flash`。

**文生图**：`POST /v1/images/generations`，body：`model`、`prompt`、`size`（`1K/2K/3K/4K`）+ `ratio`（`1:1/3:4/4:3/16:9/9:16/2:3/3:2/21:9`），要 URL 输出加 `extra_body.response_format:"url"`，要 base64 加 `return_base64:true`。1K 实测 14–20s。2K 档 16:9 = 2624x1472；不支持的精确尺寸会被标准化。

**图生图/多图合成**：同端点，`extra_body.image: ["公共URL" 或 "data:image/png;base64,..."]`（本地图直接 base64 直传可用），输出 `extra_body.response_format` 控制。实测 33s，构图/背景保留很好。

**计费**：图像当前体验价 $0（所有档位含 4K，限时，可能随时结束）；刊例价 1K $0.010/张、4K $0.024/张。视频无免费档：720P $0.025/秒、1080P/1K $0.040/秒、2K $0.055/秒。**2026-11-03 实测账户余额 $0，POST /v1/videos 返回 403 insufficient_user_quota，视频要充值后才能用。**

**视频**（充值后）：`POST /v1/videos`（`model`、`prompt`、`seconds` 4–12、`mode`: text/keyframe/reference、`size`、`aspect_ratio`），拿 `video_id` 后轮询 `GET /agnesapi?video_id=...&model_name=agnes-video-2.5`。

**提示词经验**：英文明显比中文听话。中文「游戏UI图标，金色宝箱」出成了宝石图标九宫格；英文同义提示词出的就是单个金色宝箱。UI 出图建议写英文提示词。

**注意**：图生图会把本地图上传到外部服务，未发布的美术素材注意合规。与本地 [[local-moss-image-generation]] 互补：本地免费/隐私/中文好但 8GB 显存受限、大图慢；Agnes 高分辨率快、当前免费、但数据外发且体验价可能结束。

---

## 附录：local-moss-image-generation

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
