---
name: ugc-openui-null-class-crash
description: UGCUIManager:OpenUI 在 LoadClass 失败后无判空，注册了却没有资产文件的 UI 会触发引擎断言并冻结 PIE
metadata:
  node_type: memory
  type: project
  originSessionId: c0a7505a-72fd-4134-9b4a-a24486280bb8
  modified: 2026-10-26T00:49:54.854Z
---

2026-10-21 排查赤壁"点击特权商店就卡死"确认：`UGCUIManager:OpenUI`（`Script/Common/UGCUIManager.lua`）在 `UE.LoadClass` 返回 nil 后没有判空，继续调 `NewWidgetObjectBP(playerController, nil)` → 引擎 `UObjectGlobals.cpp:4374` 断言失败，PIE 冻结（不是普通 Lua 报错）。

- 触发条件：UI 已注册进 `UGCUIManager.UIList`，但对应 WBP 资产缺失/路径错误。赤壁的 `PrivilegeShopUI` 就是这样：`FuDeJian` 的 `5f216c57c` 注册了界面并加了入口按钮，但 `Asset/UI/PrivilegeShop/` 从未提交（全仓库无此资产历史，实际在 Godbeast/御剑夺宝项目）。
- 当前状态（2026-10-26 核对）：赤壁已移除 `PrivilegeShopUI` 注册，OpenUI 会停在 "UI not exist"；但 `MainUI.lua` 仍绑定并显示 `Button_PrivilegeShop`，点击只打日志。`OpenUI` 的判空仍未加，任何同类情况都会再次触发断言。
- StealItemV2 / Godbeast 等同样复用 `UGCUIManager` 的项目风险相同。

**Why:** 崩溃发生在引擎层，Lua 日志不会给出"缺资产"的直观原因，容易误判为 UI 或蓝图损坏。

**How to apply:** 遇到点击 UI 立即卡死/冻结，先查 `OpenUI` 目标是否在 `UIList` 注册、WBP 资产是否存在；给 `OpenUI` 补 `uiClass == nil` 判空是低风险修复（改公共文件前先征得用户同意）。相关 [[ugc-pie-verification-pitfalls]]、[[ugc-wbp-edit-via-mcp-widget-api]]。
