---
name: careat-turret-gacha-loop
description: 材料→官方抽奖→VirtualItemManager 库存→装车校验；装备制、空车开局；六品质 1002/1007/1008/1017/1014/1018、4 个合成随机种类产物；奖池以 UGCLottery 实表为准
metadata:
  node_type: memory
  type: project
  originSessionId: 0958b506-e6b6-49fa-a404-08b94a6b8979
  modified: 2026-12-21T09:00:42.855Z
---

## 2026-12-21 更新：物品 ID 映射进表

- `Struct_CarTurret` 追加 int 列 `ItemID`（Lua 字段 `Row.ItemID`，0=未配），`Car_Turret` 11 行已回填：ID1 炮塔 T1Q1=1002、ID2 哨兵 1003、ID3 喷火 1004、ID4 火箭 1005、ID5 炮塔2 T1Q3=1008、ID6 炮塔(蓝) T1Q2=1007、ID7 炮塔3 T1Q5=1014、ID8 炮塔2(橙) T1Q4=1017、ID9 炮塔3(粉) T1Q6=1018、ID10 闪电 1019、ID11 冰能 1021。
- `TurretConfig.Load()` 读 `Row.ItemID` 自动生成 `ItemIDByQuality[Type][Quality]`、`ItemIDByType`（每类最低品质行）、反向索引 `ByItemID`（重复 ID 打 `duplicate ItemID` 警告）；整表全 0 才回落 `LEGACY_ITEM_ID_BY_QUALITY`。`GetItemID` 会先确保 `Load()`；新增 `GetByItemID(id)`，`TurretDraw` 兜底改查它。
- 改 `Car_Turret.ItemID` 即可换物品，不用改 Lua；UGCObject/ItemQuality 仍要单独配（ObjectID→Quality）。2026-12-21 PIE 客户端+DS 实测 11 行映射与反向查（1001/1006/1020 返回 nil）均正确。
- 坑：`ue_pie doluastring` 里 `require("Script.GameConfigs.TurretConfig")` 重载模块曾让客户端断言崩（UObjectGlobals.cpp:796）；直接调全局 `TurretConfig.*` 正常。

以下为 12-20 口径（物品 ID 现以 Car_Turret.ItemID 为准，Lua 表名保留但不再硬编码）：

- 六品质：绿 1002 / 蓝 1007 / 紫 1008 / 橙 1017 / 红 1014 / 粉 1018（`TurretConfig.ItemIDByQuality`；Type 1~6 见 [[careat-turret-add-type-sop]]）。
- **合成规则改为随机种类**：4 个同种同品质未装车库存 → 1 个品质+1 的随机种类（`GetTypesAtQuality` 池），产物可继续合成；旧的「4 合 1 同种下一品质」为历史。`TurretPanel:CanMergeAny` 同步改。
- 奖池实际内容以 `UGCLottery.uasset` 实表为准；旧段「1008/1014 未进奖池」是 12-17 历史状态，不是现状。
- 面板 6 格品质框重叠已修（`TurretPanel:PutFrameBehindIcon` 设 ZOrder -1）。
- 十连演出 `Script/UI/TurretDraw.lua` 见 [[careat-turret-draw-2026-12]]。

以下为 12-08 ~ 12-16 历史内容。

2026-12-08 把「击杀掉材料 → 抽奖 → 炮塔库存 → 装车」接成了闭环，抽奖用官方 LotteryComponent，库存用 VirtualItemManager。

**链路**
- 精英/BOSS 掉炮塔材料 1001（`GachaMaterialPerElite=5`、`PerBoss=10`），走地面掉落，拾取时 `ServerRPC_CollectWreck` 分流：1001 进 VirtualItemManager，其它进背包。
- 抽奖依赖：`UGCObject` 1001 材料 + 1002~1005 四种炮塔 + 1006 紫色炮塔2 / 1007 蓝色炮塔（2026-12-16 加，暂未进奖池）；`UGCShop` 9000001（NotForSale，只做扣费）；`UGCLottery` ID 1「炮塔补给」单抽 10/十连 90；`UGCDrop` ID 1 权重 40/35/18/7（仍只发 1002~1005）。
- `LotteryComponent` 挂在 `UGCPlayerController` 蓝图（非继承），GamePart 里 `GP_VirtualItemManager`、`GP_CommodityOperationManager` 已启用。
- 入口：官方模板自带的 `WBP_OpenLotteryButton`（`UGCPlayerController:CreateLotteryEntry` 挂视口 zorder 100），屏幕右中炮塔券图标 + 「抽奖」，设计坐标中心 1213,702（`GachaLotteryButtonCenterX/Y`）。**这个按钮不是调试按钮，别删**——2026-12-08 删过一次，用户立刻发现入口消失。左上角 `Button_Activity_1_3` 已换回 HUD_Gift 礼包占位，只弹提示。

**口径（重要）**
- 装备制：炮塔物品数 = 拥有总数，装上只占名额、卸下释放，不扣物品。`TurretPanel:GetRemainCount = GetOwnedCount - GetInstalledCount`。
- 服务端 `PlatformTurret.ServerInstall` 校验「其它炮位同种同品质数 + 1 <= 拥有数」；品质显式存在 `tbPlatformTurretQuality`，RPC 4 参、同步串 `tier:type:quality`。
- **空车开局**：`PlatformTurretDefaultTier = 0`，出生不装塔。
- 物品映射在 `TurretConfig.ItemIDByQuality`（[1][1]=1002、[1][2]=1007 蓝炮塔、[1][3]=1008 紫炮塔2、[1][4]=1014 橙炮塔3、[2][1]=1003、[3][1]=1004、[4][1]=1005）；`ItemIDByType` 仅旧接口兼容。2026-12-17：1008/1014 未进奖池，只能 GM/脚本发货。
- 面板卡片只显示已获得（拥有数>0）的 Car_Turret 配置行，上限 `TurretMaxCard=12`（ReuseList2 可滚动）；品质框按 Quality 换绿/蓝/紫/金/红贴图，详情显示「品质N」；两个底部按钮红点已接。图标：Type=1 的 Q1/Q2 都配 PT_A，Q3 炮塔2 配 `/Game/UGC/Arts/Turret/Icon/Icon_UGC_PT_B`，Q4 炮塔3 配 `Icon_UGC_PT_C`；UGCObject 1008/1014 物品图标已同步 PT_B/PT_C，`ReferenceAssetList.txt` 已登记；模型/特效统一从 `TurretAssetConfig.lua` 取。

**PIE 实测（2026-12-08）**
材料 100→80 两次单抽，每次抽到喷火塔 1004；装 2 个成功、第 3 个被 `NotEnoughTurret` 拒；槽位同步 `1/3`；空车开局 Tier=0。
抽奖面板货币图标改到 `LotteryComponent.OasisCoinIconPath = /CarEat/Asset/UIresources/Item/Icon_Item_TurretPart_A`（改蓝图 SCS 模板要用 `ue.get_blueprint_editable_component_template` + `p.set_field("AssetPathName", ...)`，`set_property` 直接传字符串会失败）。
MainUI 里 `TextBlock_GachaCount`（材料数）和 `Image_GachaFly`（零件飞行图标）按 1213,702 摆到入口按钮右上/飞向它；左上角 1_3 的 `Image_Button_Activity_1_3` 已从 HUD_Lottery 换成 HUD_Gift（换 Brush 用 `w.get_property('Brush').ref().set_field('ResourceObject', tex)`，之后用 ObjectToolset `SetProperties` 写 RenderOpacity 0.99→1.0 标脏再 `SaveAssets`）。

**炮塔合成（2026-12-16 接通）**
- 规则：同种同品质 4 个合成 1 个同种下一品质（`GlobalConfig.TurretMergeNeedCount=4`），按表配置逐级往上，产物可继续合。
- 服务端 `PlatformTurret.ServerMergeTurrets` 只消耗未装车库存（拥有数 - 已装数），`VirtualItemManager:RemoveVirtualItem/AddVirtualItem`；客户端 `Pawn:MergePlatformTurrets()` → `ServerRPC_MergePlatformTurrets`，结果走 `ClientRPC_TurretMergeResult` 弹 tips。PIE 验证：16 绿→4 蓝→1 紫；装车 1 绿 + 库存 4 绿→1 蓝（已装保留）；无材料提示。
- 面板 `Button_Merge_OnClicked` 已接。面板卡片只显示已获得（拥有数>0）的配置，上限改 6（可滚动，补了 `Button_Turret_6_OnClicked`）；`Turret_Item.Image_Frame_BG` 按品质换 `Quality_Frame_Green/Blue/Purple/Gold/Red`（卡片+炮位都换），详情文字改「品质N」；底部 `InstallAll_RedDot`（选中塔有余量+有空位）和 `Merge_RedDot`（任一塔可合）已绑定，空库存隐藏。PIE 验证绿/紫/蓝三卡对应框色、合成前后红点显隐。炮塔图标：Type=1 Q1/Q2 共用 PT_A，Q3 炮塔2 改用 PT_B（`Car_Turret` 行5 Icon、`UGCObject` 1006 ItemSmallIcon_n 已改，1007/1002 保持 PT_A），`ReferenceAssetList.txt` 已登记 PT_B；改表重开 PIE 后详情回读 PT_A/PT_B/PT_A，VIM ItemIcon 1006=PT_B、1007=PT_A。

**未做**
- 品质分级已接通（2026-12-16）：Type=1 绿(1002)/蓝(1007)/紫(1006) 三行；品质显式存储+同步；PIE 实测三品质同车（1+1+1）配置/模型（绿蓝 PT_A、紫 PT_B）/库存互不混用。面板卡片仅显示已获得项、按品质换品质框（蓝框已截图验收）、详情显示品质N、底部按钮红点已绑定；炮塔图标已分：Q1/Q2 PT_A、Q3 炮塔2 PT_B（Car_Turret.Icon 与 UGCObject.ItemSmallIcon_n 均已配，PIE 回读详情图标 PT_A/PT_B/PT_A、VIM 1006=PT_B、1007=PT_A）。遗留：1006/1007 未进奖池、蓝色数值/名字仍暂复制绿；详见 [[careat-turret-add-type-sop]]。
- 保底/每日限次：UGCLottery 里都是 0。
- 跨局存档：没接 UGCModeArchiveSystem，库存只在当局。

相关：[[careat-turret-add-type-sop]]、[[careat-main-flow-status]]

## 2026-12-21 大改：抽奖配置、成长与免费券（Codex）
- `ItemQuality` 42 行；免费抽奖券 9000023 标 `NotForSale`；9 个池各自 `DrawCostID`；`GachaPoolUnlockDrawCounts` 每 100 抽一档解锁、首档 0、九档 800。
- `Car_Turret` 42 行（物品 ID 3001–3042），`Type` 1–7；六品质对应三档成对 `{1,1,2,2,3,3}`，二三档暂复用一档资源（见 [[careat-turret-add-type-sop]]）；六品质伤害倍率 100/120/150/180/200/240%。
- 奖励/安装时序（12-22）：`Server_DrawTenth` 动画锁 + `QueueTurretInstall`/`ReleaseTurretDrawInstall` + 20 秒兜底，见 [[careat-archive-reset-and-save-2026-12]]。
- 抽塔自动装车：`TurretInventory.InstallAll`，有空位才装（12-22）。
- 面板空态文案改「选中炮塔以查看详情」（12-23）；红点联动见 [[careat-ui-input-and-responsive-2026-12]]。
- 抽奖面板入口按钮坐标 12-28 改 1402/728（`GlobalConfig.GachaLotteryButtonCenterX/Y`）。
