---
name: redcliff-progression-and-attributes
description: 装备升阶 20 阶；红点 8-16；主城等级字段；属性乘区 42 条四层草稿（未实施）
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：redcliff-equip-ascension-design-2026-11

**规则（策划案 2026-11-03）**：主公-装备界面新增【升阶】二级页签（原有强化/宝石之外第三个）。品质四档绿凡品/紫良品/橙史诗/红传奇，每品质 5 星，共 20 阶，所有部位默认凡品 1 星。升阶消耗 凡/良/玄/奇砺石，每次 +1 星，5 星后进下一品质 1 星；合作挑战产出。砺石超出当前品质时（`IsWhetstoneUseless`）合作结算自动按 `GlobalConfig.EquipmentAscendConvertGold` 转元宝（占位 1040=100/1041=200/1042=400/1043=800），奖励格显示【转化】标签并做缩放动画。解锁：主线第 4 关。

**已落地（提交 73cad859a / 73991848a / 935f17097，用户提交 00f62e9ba）**：King 三级页签 + 升阶页 + 装备格星级；存档字段/RPC/战力增量；砺石物品 1040-1043 与按品质区分图标/牌匾；物品详情获取途径「合作挑战」；合作三路（波次/宝箱/首通）砺石发放与转元宝；合作宝箱池走 `UGCDrop` 204（12 层共用，按层分档要策划给不同 ChestDropID，波次池 201-203 不动）。

**遗留**：二级【升阶】分页没有红点控件（用户决定后续再做）；升阶页被右侧 `ScaleBox_0` 整页缩放约 0.8 未根治；数值全占位；11-09 恢复的页签红点未重启 PIE 验证。

**三条会复发的坑**：
1. **`W(src).Font` 是活引用**，对它 `set_field('Size', N)` 会改掉源控件自己的字号（两天改坏前辈 3 处）。要用 `f = W(src).Font.clone()` 或克隆自己的再改；禁止 `B.set_property('Font', B.Font)`（会把 FontObject 清成 None，文字消失）。
2. **PNG 被按法线贴图导入**（SRGB=False/Compression=1/LODGroup=1）会渲染成怪色；UI 图异常先查这组属性，改成 SRGB=True/Compression=0/LODGroup=0。
3. **别动前辈的页签控件**：曾改页签字体把前辈页签文字搞没，用 `Text_Button_Upgrade` 的 ZZGF26 恢复。调尺寸只动本功能自己的控件。设计空间是 714×964。

完整实现流水账（含每次尺寸迭代/绑定结构变更）见 `RedCliff-315ec4dafe7f/features/20261109-075811-装备升阶功能（数据表+存档RPC+King升阶页，补录）.md`。

相关 [[ugc-wbp-edit-via-mcp-widget-api]]、[[redcliff-reddot-spec-2026-10]]。

---

## 附录：redcliff-reddot-spec-2026-10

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

---

## 附录：redcliff-maincity-level-fields

RedCliff `MainCityLevel` 表（`Asset/Data/Table/Building/StructuresUpgrate/MainCityLevel`）：

- 新增 `ConditionKingLevel`、`ConditionBuildingLevel`、`UnlockDesc`。第 N 行描述 N 级本身；`LevelUpItem` 是例外（第 N 行 = N→N+1 消耗）。界面在当前 L 级读第 L+1 行显示升级条件/下一级解锁；当前侧汇总 1..L。
- 条件填 0 表示无要求，UI 隐藏该行。
- 塔解锁等级唯一来源是 `Tower.UnlockMainCityLevel`；`MainCityLevel.UnlockTowerIDs` 已于 2026-10-27 从 `Struct_MainCityLevel` 删除（删除前全项目无消费者，旧值与 Tower 表实际配置不一致）。
- `UGCGameState` 启动时缓存 `tbMainCityLevelConfig`；改表后必须重开 PIE 才能看到新值。

相关：[[oasis-context-locations]]、[[ugc-editor-cache-and-refresh]]

---

## 附录：redcliff-attribute-system-plan-pending

2026-10-22～23 会话（`c1d0c2b2`）结合策划给的 42 条英雄属性命名、官方 wiki 三套机制（属性管理器 / 属性修改器 / 装备随机词条）和现有宝石/装备体系，给出"三本字典 + 四层流水线"方案：`AttributeDefine`（42 条唯一真相）→ 投放字典（Gem / EquipmentLevel / HeroEntryConfig / Monster）→ 来源缓存（现有 `tbGemAttributeBonus` 等）→ 统一属性池 `tbHeroDamageAttributeBonus`（整表重建，不逐次累加）→ 消费端（`HeroDamageCalculator` 只修职业映射两行，英雄生命/暴击、主公伤害/冷却、治疗各读取）。结论是伤害公式继续走 Lua，不注册成引擎自定义属性，也不改 20 个英雄脚本。

**状态：草稿，用户未拍板，当时明确"没有改任何文件"。** 完整方案（42 条清单、文件放置、口径规范、P0–P4 顺序、明确不做、待确认项）在项目缓存 `RedCliff-315ec4dafe7f/planning/attribute-system-plan-2026-10-23.md`。

**Why:** 这是唯一一次把 42 条属性怎么落地的完整梳理，只存在于对话里；不沉淀会重复调研，也容易被误当成已实施方案。

**How to apply:** 用户再提属性/乘区/词条需求时，先读缓存里的规划文件并确认是否采纳；涉及 `HeroDamageCalculator` 的 `tbJobAttributePrefix` 0/1 疑似对调，需先与 HeQirui 确认。相关 [[oasis-context-locations]]、[[user-profile]]。
