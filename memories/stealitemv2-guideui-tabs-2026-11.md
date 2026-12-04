---
name: stealitemv2-guideui-tabs-2026-11
description: 游戏说明三页签（属性说明/共护玩法/下次不弹出复选框）实现状态、PIE 验证结论与待决策项
metadata:
  node_type: memory
  type: project
  originSessionId: ee1b53bf-5878-4cdb-8b1d-a2aee34c879f
  modified: 2026-11-17T09:08:31.667Z
---

StealItemV2「游戏说明」按启灵玩法优化对表（`~/.codex/oasis-project-cache/StealItemV2-cde98a3b2ab9/docs/20261027-启灵玩法优化对表/qiling.md` 第 19-35 行）新增 属性说明 / 共护玩法 两个页签 + 新手弹窗「下次不弹出」。

实现（2026-11-03，已随 `f4a3d370f` 提交）：
- `Asset/UI/Guide/GuideUI.uasset`：WidgetSwitcher_Detail 末尾追加 GuideAttributesPage / GuideCoopPage（整页贴图 `Asset/UIresources/GuideUI/GuideAttributes|GuideCoop`），两页都包了 `X_Wrapper`(SizeBox 1440x810/900) + `X_Wrapper_Wrapper`(ScaleBox ScaleToFit) 撑满内容区，修复了原图 Pos(45,20) 770x433 溢出弹窗右/下边的问题。页签名已改为 属性说明/共护玩法，原彩虹规则/更新说明两个 Tab（index 1、2）变成死页。
- Lua 映射 `DetailIndex = nType == 1 and 0 or nType + 1`（0/3/4）。
- 不弹出：WBP 有 CheckBox_SkipGuidePopup + Label_SkipGuidePopup；`Server_SetGuidePopupPreference(bSkip, Operation)` 支持 "read"（回读存档打勾）/"save"（关闭时保存），旧的无参调用仍用于「是否自动弹」。`Client_NewAddGame` 不再直接 CreateGuideUI，改为请求该 RPC，跳过标记才真正生效（原先每次登录都会硬弹）。
- 更新奖励红点不再显示（旧页失联后红点会错误挂在共护玩法页签上）。

PIE 验证过（2026-11-03）：两页布局收进弹窗、红点消失、标记为 true 时自动弹窗被拦截、保存 true 后重开复选框回读勾选、恢复 false。

2026-11-03 已提交 f4a3d370f（教程 7 文件：WBP+3 贴图+3 Lua，未推送）。Codex 的同日换肤（轮回底板/金色标题/页签皮肤/四瓣关闭钮）已包含在该提交里；换肤后布局适配（标题比例、关闭钮归位、内容区避装饰带、底板比例）仍待 Codex 调整，注意切图标题贴图原生 239x76、页签底图 Common_Btn_1 原生 338x89 塞 223x91 会压扁。

待决策：
1. 更新奖励领取 UI（WidgetSwitcher_Award/Button_GetAward）现在在不可达的 Tab3 里，玩家无法领取，需确认是废弃还是要恢复入口。
2. 协作文案「凡品5只」2026-11-17 全仓复核（所有 .uasset UTF-16/UTF-8 + Lua）：游戏内**不存在**这句，`凡品` 只命中 UGCObject/UGCShop/Crafting 的合成品质和 GlobalConfig 的 BrainCombain 注释；`协作奖励:低一品质随机` 只在 `CentralSpiritManager.lua:367` 的播报里。这句只在数值文档V1「异变来源表·协助者凡品奖励/凡品5只常规灵兽」和优化案 docx 里，属策划口径。另外 GuideCoop 贴图（1440×900，BGRA 无压缩可直读）实际只有 ①灵兽现身 ②购买灵兽 两步，文档要求的 ③④（低一品质随机）根本没上页面。
3. 是否保留彩虹异变规则页。

相关 [[qiling-coop-guard-tuning-2026-10]]、[[ugc-wbp-edit-via-mcp-widget-api]]。
