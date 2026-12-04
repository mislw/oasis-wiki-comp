---
name: ugc-umg-canvaspanel-desired-size
description: UGC/UE4.18 里 CanvasPanel 的期望尺寸会计入可见子控件的固定 slot 尺寸，全屏子控件会把整个界面撑大
metadata:
  node_type: memory
  type: project
  originSessionId: d5449df8-3ff9-4a9c-809e-8eed053bca44
  modified: 2026-11-24T00:46:08.887Z
---

2026-10-22 在 RedCliff 主城界面遇到：给 `Maincity_MainUI` 的 `CanvasPanel_Popup` 加了一个 1920x1080 的全屏透明按钮（用于点击空白关闭材料详情弹窗），运行时按钮一显示，整个主城界面就放大并上移，标题栏被顶出屏幕，看起来像"UI 歪了"。

根因：这个引擎版本的 CanvasPanel（SConstraintCanvas）计算**期望尺寸**时，会把*可见*子控件的固定 slot 尺寸算进去（不只是 bAutoSize 的子控件）。弹窗画布原本期望尺寸来自背景图 `Image_60` 的 1600x892；新按钮 slot 1920x1080 一显示，弹窗期望尺寸变成 1920x1080，UGC UI 根节点按期望尺寸布局，整块 ScaleBox 内容被放大裁切。

**How to apply:** 往 UGC 界面 CanvasPanel 里加覆盖层（关闭遮罩、运行时创建的 tip 等）时，slot 尺寸不要超过所在弹窗的背景尺寸——主城弹窗是 1600x892。弹窗外的黑边点击由根层 `Button_Black_Close` 兜底即可（Lua 里它同样先关详情再关界面）。排查方法：在 Lua 定时器里读 `widget:GetDesiredSize()`，对比覆盖层显示/隐藏前后 CanvasPanel 的期望尺寸（不要在 DoString 里建控件/加载资产）。

**同类：文案变长压字（2026-11-13 主城升级条件）**：`Maincity_MainUI.UpdateMainCityUpgradeConditions` 的 label（如"城墙等级达到%d"）和 progress（"（当前/需求）"）是两列绝对定位。label PIE 实测 desired=193×36（Size 21 中文约 28/字），而 progress 的 Left 只有 155~173 → label 尾部被 progress 压住，只有升到 4 级出现城墙条件时才复现。修复=三个 Progress 的 `Offsets.Left` 统一改 216。
**教训**：label 文案由 Lua 拼接时，按最长文案（含 2 位数）量 `GetDesiredSize().X` 再定旁边控件的 x，别按设计师给的短占位文案定坐标。

相关 [[ugc-wbp-edit-via-mcp-widget-api]]、[[ugc-pie-verification-pitfalls]]
