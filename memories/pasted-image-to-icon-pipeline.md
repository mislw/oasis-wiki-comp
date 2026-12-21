---
name: pasted-image-to-icon-pipeline
description: 剪贴板取图、PIL 抠底裁剪、import_asset 导入、ReferenceAssetList 登记；UI 图必须设 TC_EditorIcon/NoMip/UI组/NeverStream
metadata:
  node_type: memory
  type: reference
  originSessionId: 289a2a99-7a8f-410f-aa6d-c2850f1ab6b6
  modified: 2026-12-21T00:48:20.000Z
---

用户在桌面端聊天里粘贴的图片，**不一定**落到 `%TEMP%/claude/.../images/` 目录。图片没落盘时用剪贴板取：

```powershell
Add-Type -AssemblyName System.Windows.Forms; Add-Type -AssemblyName System.Drawing
$img=[System.Windows.Forms.Clipboard]::GetImage(); $img.Save($p,[System.Drawing.Imaging.ImageFormat]::Png)
```

**抠底做 icon 的流程**（Pillow，`pip install pillow` 可用）：
1. `ImageDraw.floodfill` 从四角 + 四边中点灌背景色（thresh≈50，背景是纯色深灰）。
2. 对非背景像素做连通域标记，只保留面积 ≥ 最大块 20% 的块，去掉粘贴图里残留的边线/杂点。
3. 按保留块的外接框裁剪，补 10% 透明边、拉成正方形，LANCZOS 缩到 256×256。
4. `ue.import_asset(png绝对路径, '/CarEat/Asset/UIresources/Item')` 导入（资产名=文件名），`save_package()`。
5. 路径写进 `ReferenceAssetList.txt`，否则打包后 Lua 加载不到（见 [[careat-car-anim-reference-asset-list]]）。

**注意**：`export_to_file(path, exporter)` 在这个 MCP 里用不了（第 2 个参数要字符串、传类/实例都报 `uobject is not a UExporter`）；要读贴图像素用 `tex.texture_get_source_data()`（BGRA 原始字节）+ 自己写 PNG，`texture_get_data()` 是压缩后的 mip 数据。

## UI 图标导入后必改的纹理设置（2026-12-11 实测）
默认导入是 `CompressionSettings=0 (TC_Default)` + `LODGroup=0 (World)` + 生成 mip。缩略图会显示透明区一大片彩色横条——不是图坏了，是 UE 建 mip 时对 alpha=0 区域做颜色扩散（dilate），内容浏览器的缩略图按 RGB 直接画出来。

项目里 `MainHUD/HUD_Absorb` 这类正常 UI 图的配置是：
```
CompressionSettings = 7   # TC_EditorIcon
MipGenSettings      = 13  # NoMipmaps
LODGroup            = 16  # TEXTUREGROUP_UI
NeverStream         = True
```
按这套设完重新 `save_package()`，缩略图立刻变成棋盘格 + 干净图标。**新导入的 UI 图一定要跟着设一遍**。

## 覆盖同名资产的两道确认框
`ImportAsset`/`ue.import_asset` 导入到已有同名资产时会弹两个 MessageDialog（"要覆盖已经存在的资产吗" → "您想覆盖现有设置吗"）。MCP 里 `alert_resolve` 不可用、`PostMessage` 到 Slate 无效，只能用 `SendInput` 真实鼠标点击（SetForegroundWindow + SetCursorPos + mouse_event，脚本已放在 `%TEMP%/click_dialog*.py` 的模式）。更省事的办法：先 `UGCAskQAssetToolset.Delete` 再导入（无引用时）；有引用（如 `Icon_Item_01` 被 UGCPlayerController/UGCObject 表引用）就只能走确认框覆盖。

已产出：`/CarEat/Asset/UIresources/Item/Icon_GachaTicket`（抽奖券，飞入动画用）、`Icon_PowerCore`（动力核）、`Icon_Item_01`（齿轮）。PIE 截图确认客户端能加载并显示。
