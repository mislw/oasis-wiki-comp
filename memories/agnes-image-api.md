---
name: agnes-image-api
description: Agnes AI 在线生图 API（apihub.agnes-ai.com），key 在 ~/.agnes-api-key；图像体验期免费、视频因余额为 0 调不了
metadata:
  node_type: memory
  type: reference
  originSessionId: 4c4c75bc-a940-4abd-8c77-ce9626630d2e
  modified: 2026-11-03T05:22:52.181Z
---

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
