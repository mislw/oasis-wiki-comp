---
name: careat-mainui-wbp-psd-alignment
description: 2026-12-14 对照 Z_主界面.psd 与 MainUI：按钮文字/图标/底框均已独立，吞噬图标和车卡车型图仍烘在贴图里
metadata:
  node_type: memory
  type: project
  originSessionId: 70ca5668-254e-4ddf-90f1-40bcfc31f0ae
  modified: 2026-12-14T01:50:30.684Z
---

2026-12-14 用 psd-tools 解析美术给的 `Z_主界面.psd`（1920×1080，在微信文件夹里），和华哥 ce39d32876 的 MainUI WBP 逐组对照：顶部 10 个入口、左列战车/炮塔/武装、右上副本/爬塔/传送、技能按钮、车信息卡、掉落倍率的文字和图标都已经是独立控件（TextBlock / Image / Button 样式底图分开）。残留：吞噬按钮图标烘在样式贴图 `Main_Btn_Devour` 里；车卡车型图和 `Main_Img_ChariotDetail_BG` 合成一张；PSD 升阶车型名带「」而 WBP 没带。用户 2026-12-14 决定这几处暂时不拆。

**Why:** 下次再听到「UI 文字和图标混在一起」时，先区分是旧版资产还是新版，不要重复拆已经拆好的控件。

**How to apply:** 改主界面前先跑一遍控件树 dump（ue.load_object(UGCWidgetBlueprint, path) + Slots/Content），以编辑器实查为准；只有吞噬图标和车卡图需要走「导 PSD 图层→导贴图→改 WBP」。相关：[[careat-main-hud-reference-spec]]、[[careat-car-model-config]]
