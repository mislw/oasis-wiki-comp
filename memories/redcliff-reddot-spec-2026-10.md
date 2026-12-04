---
name: redcliff-reddot-spec-2026-10
description: 赤壁红点功能梳理表（2026-10）16 条与代码对照结论：我们负责 8-16 共 9 条（主公/城防归睿哥），主城/粮仓已实现，其余未做
metadata:
  node_type: memory
  type: project
  originSessionId: 1239095b-7849-4b3a-85ff-833f29cba98d
  modified: 2026-10-30T06:09:31.692Z
---

《赤壁系统红点功能梳理(1).xlsx》（2026-10-29 微信接收）共 16 条红点，红点显示1/2/3 三列是嵌图截图（红框标位置）。

归属（2026-10-30 罗确认最新分工）：
- 1 英雄 → FuDeJian；2-4 主公（装备/武器/武器技能）+ 5-7 城防（塔上阵/塔升级/城墙升级）→ 睿哥（HeQirui）
- 8-16 → 我们：主城升级、粮仓体力、作坊挂机上限、抽奖 3 奖池×单抽/十连，共 9 条

代码现状（2026-10-30 更新）：
- 2026-10-30 已实现 8 主城 + 9 粮仓并提交 d1e40534e：MainUI.Image_RedDot_4/5（主界面建筑入口，槽位 H=3/V=3=padding 0，注意此引擎 VerticalAlignment 3=顶、1=底）由 MainUI.lua RefreshRedDots/CanUpgradeMainCity 驱动；粮仓界面领取按钮红点 Image_RedDot_GainEnergy（Granary_MainUI WBP 新增，Lua 在 OnUpdateBarnStorage 里按 nBarnStorageCount>0 显隐）。PIE 已验证显隐与位置。
- 主界面红点槽位：我们是 Image_RedDot_4/5，H=Right、VerticalAlignment=3（此引擎 3=顶部、1=底部，与标准 UE 相反，见 [[ugc-wbp-edit-via-mcp-widget-api]]），padding 全 0；模板默认 Collapsed 由 Lua 控制。
- 2026-10-30 已实现 11-16 抽奖红点（已提交 0ba55ff5a）：新增 `Script/Common/LotteryRedDotUtil.lua`（`GetPoolDrawState` 用 `LotteryManager:GetItemIDByProduct(DrawCostID)` 取券 + `LotteryComponent:GetDrawCostNum` 取单抽/十连带折扣消耗；`CanAnyPoolDraw` 遍历 `GetUnlockedLotteryData`）。主界面 `Image_RedDot_Lottery`（Button_Lottery 下）；官方包 `Lottery_Turntable_TabBut_UIBP`（三个页签都亮，含英雄招募）、`Lottery_Button_One/Ten_UIBP`（单抽/十连按钮）各加 `Image_RedDot`。刷新：抽券变化走 `LotteryComponent:OnVirtualItemNumUpdate → LotteryManager.OnItemNumChangeDelegate`（主面板监听后刷新页签+当前页按钮），主界面走 OnVirtualItemNumUpdated；解锁走星级事件。券 itemID：英雄招募 1003、宝石 1004、高级宝石 1005；表内单抽 1/十连 10。PIE 验证：解锁后入口/三页签/单抽/十连全亮，切换页签正常，清券后全部自动熄灭。
- 2026-10-30 补券购买修复（LotteryComponent.lua，已提交 319ee2d92）：缺券补足确认框换成项目自己的 Common_Tip（`UGCUIManager.OpenUI("MessageBox", 20000)` + `UpdateInfo`，原来用官方 HeroRecruitMessageBox）；文案按"缺张数×商品实际单价"显示（招募券商品 9000017 = **30 龙玉/张**，罗确认此价格正确；货币 item 1001）；`CanAfford` 失败时额外加 `UGCWidgetManagerSystem.ShowTipsUI` 飘字。Common_Tip 无勾选框，原"今日不再提示"选项随之去掉。PIE 验证：弹窗层级在抽奖面板之上、文案显示 300、150 币→飘字提示、1000 币→扣 300 补 10 张并自动补抽十连。
- 2026-10-30 未解锁奖池改为"显示页签+锁图标"（已提交 0ba55ff5a）：`GetVisibleLotteryData` 返回全部可见奖池供页签展示；页签新增 `Image_Lock`（UIresources/Common/Icon/Icon_Locked，40x40 居中），未解锁时锁显示、图标灰显(0.4)、红点不亮，点击飘"通关第N关后解锁X"且不切换；解锁关卡抽成 `GetLotteryUnlockStageID`（宝石=4、英雄=2）。抽奖主面板监听 `UpdateStageStarRecord` 实时刷新锁与红点。PIE 验证：仅通第2关时三个页签都显示、宝石/高级宝石带锁且点击只提示；满星第4关后锁自动消失、可正常切换。
- 2026-10-30 宝石抽奖页奖池预览空白修复（已提交 319ee2d92）：`GemLotteryAdapter` 里 PreviewDropIDs 仍指旧掉落 ID 11/12/13，UGCDrop 现为 2001~2004（按品质：2001绿/2002紫/2003橙/2004红）；改为 [4]={2001,2002}、[5]={2001,2002,2003}，并在 `GetLotteryData` 加"预览为空回退掉落组"兜底。PIE 验证奖池数据 168/258 条、页面正常显示 6 个奖励预览。
- 注意：官方包 `LotteryComponent:GetDrawCostNum` 每次调用会 print 日志（"存在首抽折扣/不存在…"），刷新频繁时日志会多，不是异常。
- 剩余 10 作坊挂机上限未实现；抽奖入口 Button_Lottery 无红点控件已补（Image_RedDot_Lottery）。
- 2026-10-30 合并 origin/master（merge e3d159091，冲突仅在 MainUI.lua）：睿哥的主公/城防红点已并入 MainUI.lua——`RefreshKingBtnRedDot`（Image_RedDot_1，监听装备/武器/技能事件）和 `RefreshCityDefenseBtnRedDot`（Image_RedDot_3，监听塔等级/建造方案/城墙事件），与我们的 `RefreshRedDots`（Image_RedDot_4/5）共存，OnButtonUnlockSourceUpdated/OnVirtualItemNumUpdated 里三套刷新都保留。
- 测试 GM 曾临时加过（设置粮仓库存/满足主城升级条件/按钮全解锁/加体力），均按罗要求移除，方法见 [[redcliff-gm-system]]。
- 红点贴图在 UIresources/Common/Img（RedDot、RedDot_Max=满、RedDot_Reward）。MainUI 6 个入口里我们只接线主城/粮仓/作坊 3 个，主公/英雄/城防由付德健/睿哥接，改 MainUI WBP 前注意协调。
- 城防/管理建造/主城/粮仓/作坊/抽奖各子界面 WBP 均无红点控件，文档"显示2/3"位置要新增控件。
- TowerFeatureItem.Image_reddot 现用于"未解锁"角标（TowerFeatureItem.lua:32），语义冲突别复用。
- 条件数据均齐全：塔可升级规则见 UGCPlayerController.lua:2617（unlocked+下一级+当前级特性+金币/专用/通用材料）；城墙 CityDefence.lua:1141 已算 bEnoughObject/bEnoughCoin；主城 Maincity_MainUI.lua:379-411 已算 bCanUpgrade；粮仓 nBarnStorageCount；作坊 nWorkShopIdleTime >= MaxWorkShopIdleTime(1000s, GlobalConfig.lua:351)；抽奖券数 vs OneDrawCostNum/TenDrawCostNum（英雄招募ID1券9000017、宝石ID4券9000024、高级宝石ID5券9000003，首抽折扣走 GetDrawCostNum）。
- 相关事件都在 EventDefine：UpdateTowerLevel/UpdateWallLevel/UpdateMainCityLevel/UpdateBarnStorage/UpdateWorkShopIdleTime + 虚拟物品变化。

参考：既有但不在表内的红点有每日特惠 Image_GetAll_RedPoint、合作挑战、活动/签到官方包；英雄已有两个红点（上阵空位、词条解锁）语义与"可合成/升级"不同。见 [[responsibility-boundary-own-only]]。
