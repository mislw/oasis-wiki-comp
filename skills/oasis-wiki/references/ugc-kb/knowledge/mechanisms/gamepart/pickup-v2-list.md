---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：PickUpV2List（新拾取列表）
---

# GamePart：PickUpV2List（新拾取列表）

> 注册：`RegisterGamePart("PickUpV2List", "新拾取", "GP_PickUpV2List_C", "", {PickUpV2List=BP_UGCPickUpListComponent_C})`——PlayerComponent ✔（组件名 `PickUpV2List`，BP_UGCPickUpListComponent_C 123KB 大户）。
> 需求词：拾取列表 UI / 掉落物列表。

## 1. 定性（源码函数面 86+ 全列升级：占位→和平精英自动拾取完整引擎组件）

**自动拾取 + 拾取列表 + 智能装备推荐**三合一（BP_UGCPickUpListComponent，123KB），远超"列表 UI"：

| 能力族 | 方法（节选） |
|--------|-------------|
| **自动拾取** | `TryAutoPick / DoAutoPick(PickUpItem, UsefulCount) / CanAutoPickC / StartPick / StopPick / ResetAutoPick` |
| 单物品禁拾/暂停 | `AddForbitAutoPickItem(ItemID) / RemoveForbitAutoPickItem / IsItemForbitAutoPick / SetForbitAutoPickbyMode / PauseAutoPick(ItemDefineID) / GetPauseAutoPickupDelayLua` |
| **智能排序** | `GetOrCalcUseful / CalcItemUseful(PickUpItem)`（物品有用度计算）/ `SortItems(a,b)` |
| **最优装备槽推荐** | `IsWeaponItem(ItemID) / GetHeldWeaponSlotName() / FindBestEquipSlot(ItemID, bIsWeapon) / CheckEquipSlot(ItemID)` |
| 死亡盒 | `UpdateTomBoxList(BC) / SetDeathBoxPanelOpenedState(b) / GetTomBoxItemListCache()` |
| 列表面板 | `InitPanel / GetPanel / GetPanelAsync(cb) / ShowPickUpListPanel(bVisible) / UpDateListDataC（每帧刷新）` |
| 配置开关 | `SetRefreshInterval(Interval) / SetShowDeadBox(b) / SetHideForAim(b)（开镜隐藏）/ IsPickupEnabled() / ForceRefresh()` |

## 2. 获取

```lua
local Comp = UGCGamePartSystem.GetGamePartPlayerComponent("PickUpV2List", PC, "PickUpV2List")
```

## 3. 实例

- ❌ 本地模板零直接调用（组件由 BackpackV2/PickUp 管线自动挂用）；PlaygroundHub 的 `PickUpListComponent_Custom` 为自定义变体参照。
- ⚠️ 86 函数中 44 个尾部截断未列（同文件再挖）。

## 关联

- `pickup.md`：Wrapper 链（物品来源）
- `backpack-v2.md`：拾取进包的下游
