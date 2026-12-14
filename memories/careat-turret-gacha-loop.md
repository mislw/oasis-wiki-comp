---
name: careat-turret-gacha-loop
description: CarEat 抽炮塔闭环（2026-12-08 接通）：抽奖表/材料/库存/装车校验/入口的完整链路与口径
metadata:
  node_type: memory
  type: project
  originSessionId: 0958b506-e6b6-49fa-a404-08b94a6b8979
  modified: 2026-12-08T07:47:21.868Z
---

2026-12-08 把「击杀掉材料 → 抽奖 → 炮塔库存 → 装车」接成了闭环，抽奖用官方 LotteryComponent，库存用 VirtualItemManager。

**链路**
- 精英/BOSS 掉炮塔材料 1001（`GachaMaterialPerElite=5`、`PerBoss=10`），走地面掉落，拾取时 `ServerRPC_CollectWreck` 分流：1001 进 VirtualItemManager，其它进背包。
- 抽奖依赖：`UGCObject` 1001 材料 + 1002~1005 四种炮塔；`UGCShop` 9000001（NotForSale，只做扣费）；`UGCLottery` ID 1「炮塔补给」单抽 10/十连 90；`UGCDrop` ID 1 权重 40/35/18/7。
- `LotteryComponent` 挂在 `UGCPlayerController` 蓝图（非继承），GamePart 里 `GP_VirtualItemManager`、`GP_CommodityOperationManager` 已启用。
- 入口：官方模板自带的 `WBP_OpenLotteryButton`（`UGCPlayerController:CreateLotteryEntry` 挂视口 zorder 100），屏幕右中炮塔券图标 + 「抽奖」，设计坐标中心 1213,702（`GachaLotteryButtonCenterX/Y`）。**这个按钮不是调试按钮，别删**——2026-12-08 删过一次，用户立刻发现入口消失。左上角 `Button_Activity_1_3` 已换回 HUD_Gift 礼包占位，只弹提示。

**口径（重要）**
- 装备制：炮塔物品数 = 拥有总数，装上只占名额、卸下释放，不扣物品。`TurretPanel:GetRemainCount = GetOwnedCount - GetInstalledCount`。
- 服务端 `PlatformTurret.ServerInstall` 校验「其它炮位同种数 + 1 <= 拥有数」，防客户端乱装。
- **空车开局**：`PlatformTurretDefaultTier = 0`，出生不装塔。
- 物品↔Type 映射在 `TurretConfig.ItemIDByType`（1002→1、1003→2、1004→3、1005→4）。没进 Car_Turret 表，是因为给 UserDefinedStruct 加列会重排表行，等扩塔时再统一搬。
- 第 5 张卡对应种类不存在时整张隐藏（TurretMaxCard=5 但表里只有 4 种）。

**PIE 实测（2026-12-08）**
材料 100→80 两次单抽，每次抽到喷火塔 1004；装 2 个成功、第 3 个被 `NotEnoughTurret` 拒；槽位同步 `1/3`；空车开局 Tier=0。
抽奖面板货币图标改到 `LotteryComponent.OasisCoinIconPath = /CarEat/Asset/UIresources/Item/Icon_Item_TurretPart_A`（改蓝图 SCS 模板要用 `ue.get_blueprint_editable_component_template` + `p.set_field("AssetPathName", ...)`，`set_property` 直接传字符串会失败）。
MainUI 里 `TextBlock_GachaCount`（材料数）和 `Image_GachaFly`（零件飞行图标）按 1213,702 摆到入口按钮右上/飞向它；左上角 1_3 的 `Image_Button_Activity_1_3` 已从 HUD_Lottery 换成 HUD_Gift（换 Brush 用 `w.get_property('Brush').ref().set_field('ResourceObject', tex)`，之后用 ObjectToolset `SetProperties` 写 RenderOpacity 0.99→1.0 标脏再 `SaveAssets`）。

**未做**
- 品质分级：Car_Turret.Quality 全是 1，界面按种类固定底图，`TurretTierColor` 只在图标加载失败时兜底；升品质要等策划对口径。
- 保底/每日限次：UGCLottery 里都是 0。
- 跨局存档：没接 UGCModeArchiveSystem，库存只在当局。

相关：[[careat-turret-add-type-sop]]、[[careat-main-flow-status]]
