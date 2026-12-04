---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：BackpackV2（新背包）
---

# GamePart：BackpackV2（新背包）

> 注册：`RegisterGamePart("BackpackV2", "新背包", "GP_BackpackV2_C", "", {BackpackV2_Core=BP_BackpackComponentV2_C, BackpackV2_UI=BP_BackpackUIComponentV2_C})`——PlayerComponent 双组件。
> 需求词：背包 / 物品进出。

## 1. 用法

```lua
-- 组件获取（背包功能全在 Core 组件上；UI 组件管背包界面）
local Core = UGCGamePartSystem.GetGamePartPlayerComponent("BackpackV2", PC, "BackpackV2_Core")
local UIComp = UGCGamePartSystem.GetGamePartPlayerComponent("BackpackV2", PC, "BackpackV2_UI")
```

- **日常操作不走本 GamePart 组件直调**——物品增删/装备走 `UGCBackpackSystemV2` 门面（backpack.md 全套：AddItemV2/RemoveItemV2/DropItemV2/EquipItemToAnySlotV2/八步发枪守则），门面内部操作本组件；
- 加载守卫：等 `UGC.GamePart.GamePartLoadedForPlayer`（名字 == BackpackV2）再发物（weapon/grant 八步守则第 4 条）；
- 打开背包面板：`OpenBackpackPanelStyle`（economy.md/交互物域实证）。

## 2. 实例（✅ 有， 复核——门面+开面板双形态）

| 实例 | 位置 | 调用 |
|------|------|------|
| 背包 UI 一键开面板 | `Template_TopDownSurvivor/Script/ArtsUI/UIBP/TopDown_Backpack_UIBP.lua:28` | `UGCBackpackSystemV2.OpenBackpackPanelStyle()` |
| 交互物开背包面板 | `Template_PlaygroundHub/Script/Blueprint/TriggerBox/BP_OpenBackpackPanel.lua:13` | `UGCBackpackSystemV2.OpenBackpackPanelStyle(nil, 2)` |
| 门面操作族 | weapon/grant 八步守则 + DFW `ServerRPC_AddItem`（RAG 样本） | 一切 `UGCBackpackSystemV2.*`（AddItemV2/RemoveItemV2/EquipItemToAnySlotV2...）都操作本 GamePart 数据 |
| Custom 变体 | Template_PlaygroundHub 资产 `BP_BackpackComponentV2_Custom` + `BackpackUIComponentV2_Custom` | GamePartCustom 自定义配置形态（资产级，Lua 侧经门面访问） |

> 教训修正：此前判"零直接调用"是把实例形态窄化成了 `GetGamePartPlayerComponent` 直调——**门面调用（UGCBackpackSystemV2.*）与开面板 API 同样是实例**，且是更普遍的形态。直接调组件的公开样本确实未见。
- ⚠️ BP_BackpackComponentV2_C 源码方法面（ObjectLibrary 123KB 族）仍未蒸馏。

## 关联

- `backpack.md`（门面 API 主文档）/ `economy.md` / `weapon` 域 grant.md
