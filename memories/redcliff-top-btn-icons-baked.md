---
name: redcliff-top-btn-icons-baked
description: RedCliff 主界面顶部按钮图标+文字烘焙在 Top_Btn_Icon_N 贴图里，白字深描边；字体 ZZGF_JH 在 pak 内
metadata:
  node_type: memory
  type: reference
  originSessionId: d4424703-6ea7-4346-b261-81d3c799ac63
  modified: 2026-10-27T03:53:19.547Z
---

RedCliff `MainUI` 顶部功能按钮（抽奖/特惠/商城/新手豪礼/活动/玩法说明/任务/同局排行）的图标和文字**不是 UMG 控件**，全部烘焙在 `Asset/UIresources/Common/Btn/Top_Btn_Icon_1..8.uasset`（102×102）里；WBP 路径 `CanvasPanel_Top_Btn → WrapBox_1 → SizeBox_N → Button_XXX`（SizeBox 90×90），按钮 Style 的 Normal/Hovered/Pressed 都引用同一张图。

文字样式（2026-10-27 实测）：**白色填充 + 深色描边**（约 #26222C，2px 左右）+ 轻微向下投影；白色字形填充区约 y80..95、贴底、水平中心 x≈51。

游戏 UI 字体是 `ZZGF`（`/Game/UMG/Fonts/ZZGF`，FontFace `ZZGF_JH`，源文件 `Content/UMG/Fonts/ZZGF_JH.ufont` 在 Content/Paks 的 pak 内，无法直接取 TTF）。

**注意**：这些字是美术烘焙的位图，改文字/字体/位置=改贴图像素；用系统字体（雅黑/黑体）只能近似。2026-10-27 重绘「活动」字未达到满意效果，已回退原始贴图，交由美术处理。相关 [[ugc-asset-operations]]、[[ugc-ui-resource-placement]]。
