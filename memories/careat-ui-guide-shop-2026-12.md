---
name: careat-ui-guide-shop-2026-12
description: GameplayGuide 新手引导、官方 UGCStoreAssets ShopV2 接回（打开首个有商品 tab）、相机切换图标、掉落倍率特权/新手礼包 UI 并入 GlobalConfig
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T08:19:58.737Z
---

**GameplayGuide 新手引导（12-17）**
- 新档/新玩家由服务端判定+复制打开面板；next-login marker 防止 GM 重置存档后误触发。
- `Guide_PosterWide` 1624×834 宽图替换。

**官方商城（12-18）**
- 先迁星穹 ShopV2 + LimitShop 到 CarEat（20 个 Lua、163 个资源），PIE 无法验收后清掉（文件移备份、移除 142 资源 + 20 Lua 条目、还原按钮占位）。
- 改接官方 `UGCStoreAssets` ShopV2：`ShopV2Component` 挂 `UGCPlayerController`，`MainUI:Button_Shop_OnClicked`（`MainUI.lua:769-785`）用 `ShopV2Manager.MainUI` 打开第一个有商品的 tab（tab0 空、tab1 有 9000002/9000003，日志 `CESHOP_VERIFIED`）。只验证了打开，未验证真实购买。
- `UGCObjectMapping` 映射表别删，空表不影响抽奖。

**相机切换图标（12-18）**
- 8 方案挑第 1 个（相机 + 橙色箭头）；`Button_CameraMode` 原来只含文字 → 加 CanvasPanel 包 Image（80×56，按钮保持 98×98）；贴图导入设 UI 设置（7/13/16/NeverStream），登记 `ReferenceAssetList.txt`。
- ABI 坑：`WidgetStyle` 不能直接赋值，要 `ObjectToolset GetProperties/SetProperties`；`bp.package_is_dirty()` 报 `uobject is not an UPackage` 用 `bp.get_outer().package_is_dirty()`；`FVector2D` / `FLinearColor` Python 字段小写；别对 `UGCWidgetBlueprint` 调 `ue.compile_blueprint`。

**配置整理（12-17）**
- 掉落倍率特权 / 新手礼包 / 炮塔十连展示三个小 Config 并入 `GlobalConfig` 分区（417 / 431 / 459 起），helpers 迁到 `DropRate` / `NewbieGiftRewards`，删原文件并更新 `UGCLuaBindFiles.txt`；DropRate WBP 用 `Oasis_Icon_Lvzhou` / `Text_Action`、6 个 135px 框。旧 PIE 不重载 WBP，要重开 PIE。
- 原则：小配置并 GlobalConfig、数值/进阶表走编辑器 DataTable，见 [[careat-globalconfig-naming]]。

**官方礼包模板 GiftPack（12-21）**
- 模板在 `ExtendResource/GiftPack/OfficialPackage`（13 个 Lua、100 个资产），绑定方式：13 个 Lua + AssetRoot 登记 `UGCLuaBindFiles.txt`；100 个资产全量登记 `ReferenceAssetList.txt`；`UGCPlayerController` 蓝图 SCS 挂 `GiftPackComponent`（默认软路径已指向模板 UI，LimitUseNum=99）；新建 `Asset/Data/Table/UGCGiftPack`（RowStruct=`GiftPackData`，目前 0 行）；`ue_enum_custom.lua` 补 `EGiftPackType`/`EGiftPackOpenType`。
- 模板依赖 `VirtualItemManager`、`UGCObject`/`UGCDrop`/`UGCDropGroup`；`WBP_GiftPackBtn` 只是模板测试按钮，还没接 MainUI 入口。未跑 PIE 验证。

**其它**
- 临时战车界面 CarPanel 等属临时 UI；编辑器中陈旧表内存处理见 [[ugc-editor-cache-and-refresh]] 与 rollout 记录。

相关 [[codex-rollout-2026-12-17T01-02-06-mpvb-careat_global_config_and_drop_rate_ui]]、[[codex-rollout-2026-12-17T01-13-33-DwTh-careat_gameplay_guide_mcp_umg]]、[[codex-rollout-2026-12-18T10-26-23-c9zZ-careat_shopv2_official_reconnect_pie]]、[[codex-rollout-2026-12-18T08-12-58-6QFs-careat_camera_mode_icon_umg_layout]]。

## 2026-12-21~22 补充：商城三页签、免费礼包、GiftPack
- **官方礼包模板 GiftPack**（12-21）：绑定完成；`UGCGiftPack` 表为空（没配数据）。后续礼包商品走官方模板。
- **商城三页签**（12-21）：礼包 / 金条 / 道具三个页签已加进 `ShopV2` 入口流程；具体商品与排版交策划改资产。抽奖面板货币图标与主界面入口（`Image_Button_Activity_1_3` → `HUD_Gift`）同批调整，见 [[careat-turret-gacha-loop]]。
- **免费礼包规则**（12-22）：ShopV2 只有 `SellingPrice == 0` 才算免费；免费商品的 `CurrencyType` 必须改回绿洲币；用 `OtherCoin` 且 `CostID=0` 会报错。配免费礼包按这条检查资产。
- 主界面其余入口隐藏/活动区调整见 [[careat-ui-input-and-responsive-2026-12]]。
