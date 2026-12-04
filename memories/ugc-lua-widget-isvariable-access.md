---
name: ugc-lua-widget-isvariable-access
description: UGC Lua 只能访问 WBP 里勾了 Is Variable 的控件，可用生成类 has_property 反射验证
metadata:
  node_type: memory
  type: project
  originSessionId: 25f508d5-bb75-422d-a47f-bc3433104852
  modified: 2026-10-21T07:44:44.216Z
---

UGC Lua 的 `self.<控件名>` 只对控件蓝图里勾选了 Is Variable 的控件有效；未勾选的控件即使在控件树中存在、有名字，运行时也是 nil，调用方法直接报错。2026-10-20 赤壁「合作挑战移除历战强化」就是踩了这个：隐藏历战强化条目时写了不存在的 `Avatar_Enhance_Container`（WBP 里它在 `SizeBox_41 → Border_46 → CanvasPanel_10` 之下，但没勾变量），实际可用的外层变量是 `SizeBox_41`。

**Why:** UGC 编辑器按 WBP 的 Is Variable 生成 Lua 变量表，脚本头部 `---@field` 列表就是这份自动生成结果；未勾选的控件不会成为生成类属性，Lua 反射取不到。

**How to apply:** 写 `self.<控件>` 前先核对脚本头部 `---@field`；不确定时用 MCP 验证：`wbp = ue.find_asset('/RedCliff/Asset/UI/Stage/Stage_MainUI.Stage_MainUI')`，再 `wbp.GeneratedClass.has_property('控件名')`。要整块隐藏 UI，优先用包住它的已勾变量容器（如 `SizeBox_41`，能连背景 Border 一起隐藏），不要为内层控件新加变量。相关 [[ugc-editor-cache-and-refresh]]、[[coop-no-rogue-kill-enhance]]。
