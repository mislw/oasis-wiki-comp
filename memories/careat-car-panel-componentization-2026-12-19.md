---
name: careat-car-panel-componentization-2026-12-19
description: CarEat 战车面板 CarPanel 组件化（CarPanel/CarModelItem/CarStatRow）与已有车型后端接入：ReuseList2 模式、资源登记、验证边界
metadata:
  node_type: memory
  type: project
  modified: 2026-12-20T15:10:00.000Z
---

2026-12-19 会话（Codex rollout `01a28eb3-76df-7881-8c84-467345f71666`）按策划案对齐战车面板并组件化；车型后端原本已有，未重写。

## 落地内容
- 图层级：主蓝图 `Asset/UI/CarPanel/CarPanel.uasset`，子组件同目录 `CarModelItem.uasset`（车型卡片）、`CarStatRow.uasset`（属性行）。
- 脚本 `Script/UI/CarPanel/CarPanel.lua`；入口 `Script/UI/MainUI.lua`（`UGCUIManager:OpenUI("CarPanel")`，原先仅提示开发中）；注册 `Script/Common/UGCUIManager.lua`；Lua 进了 `UGCLuaBindFiles.txt`，资源进了 `ReferenceAssetList.txt`。
- 复用列表 `ReuseList2`：`List_Models` / `List_Base` / `List_Special`，照 `Script/UI/TurretPanel/TurretPanel.lua:949` 的 `ReuseList2_OnAfterNewItem` 模式：绑 `OnAfterNewItem` 回调，再 `Reload(count)`；回调索引从 0 开始。
- 四张透明预览图 `Asset/UIresources/CarPanel/T_CarPreview_01..04` 循环用于 12 个车型阶位。

## 已有后端（直接复用）
- `Script/Blueprint/UGCPlayerController.lua`：`GrantCarModelsByLevel`、`ServerRPC_EquipCarModel`、`EquipCarModel`、`SyncCarModelsByLevel`；服务端校验就绪/熔铸状态/拥有权并存档；`tbCarModelOwned` 走 `RepLazyProperty` 复制。
- 配置 `Script/GameConfigs/CarModelConfig.lua`（车型/挂点/解锁，见 [[careat-car-model-config]]）。
- 独立 Lua 模拟覆盖装备成功、复制和保存调用（不是真实联网装备）。

## 坑与约定
- MCP `widget_add` 不能传短类名 `ReuseList2_C`（unknown widget type），要用完整路径 `/Game/UMG/UI_BP/Rank/ReuseList2.ReuseList2_C`。
- 需要默认隐藏的资产直接赋 `bHiddenInDesigner`，`ObjectToolset.SetProperties` 不支持。
- 在线文档 MCP 当时返回 `invalid_token`/`Bearer token required`；只读缓存只是历史摘要，不能当在线策划全文已核实。

## 验证状态（2026-12-19）
- 单人 PIE 已验证：12 张卡片、3×4 排布、基础 5 + 特殊 6 行属性、卡片选择、锁定态、关闭重开、空白关闭；MCP 回读 55 项控件配置无差异。
- 未完成：没有真实 Designer 截图（`validate_ui_delivery_contract.py` 仍报 `designer_visual`/`designer_screenshot` 缺失）；测试账号只有一个车型解锁，真实第二车型装备成功未在 PIE 联网验证；不能称为完整视觉/联网验收。
- 证据：`C:\Users\Administrator\.codex\visualizations\2026\12\19\01a28eb3-76df-7881-8c84-467345f71666\`（`PIE-CarPanel.log`、`test-equip.py`、`ui_delivery_contract.json`、`umg-snapshot.json`、`layout-review.json` 等）；Codex rollout 摘要 `2026-12-19T14-27-35-retg-careat_car_panel_componentization.md`。

相关：[[careat-car-model-config]]、[[careat-progress-2026-12-20]]、[[careat-main-hud-reference-spec]]。
