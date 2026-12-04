---
name: ugc-ui-resource-placement
description: RedCliff 团队 UI 贴图统一放 Asset/UIresources/<模块>/，Asset/UI 只放 WBP 控件
metadata:
  node_type: memory
  type: project
  originSessionId: 2c57957d-b121-4dd9-9880-fb79b802c087
  modified: 2026-10-20T10:03:25.054Z
---

RedCliff（赤壁）及同团队项目（Godbeast、SoldierVsBeast）的 UI 资源放置规范：

- UI 贴图（Texture2D）统一放 `Asset/UIresources/<模块>/`（编辑器里显示为 UIresources），如 `UIresources/Hero/`、`UIresources/Icon/`、`UIresources/Common/`。
- `Asset/UI/<模块>/` 只放 WBP 控件资产（Hero_MainUI、CoopSettlement 等），不放贴图。
- 不要自建 `Asset/UI/.../Textures` 或带日期的子目录；新增 UI 图直接导入 `Asset/UIresources/<模块>/` 下扁平存放。

**Why:** 2026-10-20 用户核对前辈项目结构后指出 UI 资源都在 Asset/UIresources 下，要求把 HeroRank 星级图标从 Asset/UI/Hero/Textures 迁过去并删除自建目录（提交 fc346e51a、8763cb7a2）。

**How to apply:** 做新 UI 图或导入贴图前，先按模块选好 `Asset/UIresources/<模块>/` 目标路径；不要放进 Asset/UI 下。参见 [[ugc-asset-operations]]。
