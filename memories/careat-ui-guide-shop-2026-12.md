---
name: careat-ui-guide-shop-2026-12
description: GameplayGuide 新手引导、官方 UGCStoreAssets ShopV2 接回（打开首个有商品 tab）、相机切换图标、掉落倍率特权/新手礼包 UI 并入 GlobalConfig
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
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

**其它**
- 临时战车界面 CarPanel 等属临时 UI；编辑器中陈旧表内存处理见 [[ugc-editor-cache-and-refresh]] 与 rollout 记录。

相关 [[codex-rollout-2026-12-17T01-02-06-mpvb-careat_global_config_and_drop_rate_ui]]、[[codex-rollout-2026-12-17T01-13-33-DwTh-careat_gameplay_guide_mcp_umg]]、[[codex-rollout-2026-12-18T10-26-23-c9zZ-careat_shopv2_official_reconnect_pie]]、[[codex-rollout-2026-12-18T08-12-58-6QFs-careat_camera_mode_icon_umg_layout]]。
