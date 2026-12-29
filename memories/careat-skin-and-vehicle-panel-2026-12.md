---
name: careat-skin-and-vehicle-panel-2026-12
description: CarEat 车型外观/皮肤/VehiclePanel：造型按级自动或手动固定、皮肤规则（1 星 1 级/与外观互斥/已激活属性永久生效/满星本体转高级货币）、静态预览图命名、三页签
metadata:
  node_type: memory
  type: project
  modified: 2026-12-29T01:34:31.285Z
  originSessionId: da78616e-f46d-42cc-a4ce-15bbc707ee40
---

# CarEat 车型外观、皮肤与 VehiclePanel（2026-12-21~28）

**车型造型解锁（12-22，Codex）**
- 外观跟成长分离（`nCarModelID` / `nCarGrowthModelID`，见 [[careat-car-model-upgrade-2026-12]]）；按等级解锁完整造型，可「自动跟随等级」或「手动固定某造型」，选择走 RPC + 存档，与成长分离。
- 图标收敛：统一斜前方朝左下（坦克等特殊造型单独处理）。
- 展示/预览静态图资源命名：`T_CarLook_%03d`（外观预览）、`T_CarPreview_0N`（车型预览）。

**皮肤规则（12-22，Codex；12-28 提交商业化皮肤/售卖）**
- 首次激活为 1 星 1 级；后续升星升级加属性。
- 皮肤与车型外观**互斥**（同一时间只显示一种外观来源）。
- 已激活的皮肤属性永久生效，不随换外观失效。
- 满星后本体转为高级货币返还/转化。
- 12-28 提交：`商业化皮肤售卖`、`添加商业化车型皮肤`、`添加新车型`（见 [[careat-progress-2026-12-29]]）。

**VehiclePanel（12-28）**
- `WrapGroupBox_0` 三页签顺序：战车详情 → 战车皮肤 → 车型。
- 车型/皮肤页做的是静态第三页实现（未走往期 ReuseList2 那套，[[careat-car-panel-componentization-2026-12-19]] 是车详情页的组件化）。
- 战斗 HUD 的大数显示见 [[careat-bignumber-2026-12]]。

相关：[[careat-car-model-config]]、[[careat-mainui-and-turretpanel-2026-12]]、[[careat-ui-input-and-responsive-2026-12]]
