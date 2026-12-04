---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：PlayerListManager（局内玩家列表）
---

# GamePart：PlayerListManager（局内玩家列表管理）

> 注册：`RegisterGamePart("PlayerListManager", "局内玩家列表管理", "GP_PlayerListManager_C", "PlayerListManager", {})`——GlobalActor ✔ / PlayerComponent 无。
> 需求词：局内玩家列表 / 玩家信息面板。

## 1. 定性（源码 GlobalActor 全读升级：占位→有真用法）

**配置驱动的局内实时榜**：指定 PlayerState 上的属性名（SortPropertyName），引擎周期收集全员该属性、排序、Rep 推送——**做击杀榜/得分榜的极简方案**（不用自己写收集+排序+同步）。与平台榜 RankingListManager 互补（局内单局 vs 跨局持久）。

## 2. 配置（GamePart Config，`FPlayerListConfig`）

| 字段 | 说明 |
|------|------|
| bEnablePlayerList | 总开关 |
| SortPropertyName | **排序属性名**（PS 上的字段，如 "KillNum"）——核心配置 |
| SortType | `EPlayerListSortType`：LargeValuePrefer(0) 大值优先 / SmallValuePrefer(1) |
| DisplayPropertyName | 展示属性名（可与排序属性不同） |
| SyncInterval | 同步间隔秒（最低 0.5 钳制） |

条目结构 `FPlayerListEntry = {UID, PlayerName, SortValue, DisplayValue}`。

## 3. 委托与内部时序

```lua
PlayerListManager.PlayerListUpdateDelegate  -- 客户端：排序后列表推送（UI 只订这个）
```

- DS 侧：`Timer.InsertTimer(SyncInterval)` 周期收集全员属性 → dirty 标记 → 同步；监听 `GamePartLoadedForPlayer`（玩家进）/`UGC.Player.PlayerExit`（玩家出）自动增删；
- 客户端侧：监听 `GamePartLoaded` 初始化配置（Config 从 GetGamePartConfig 读）。

## 4. 使用配方（击杀榜示例）

1. PS 上建 `KillNum` 字段（Rep）；
2. 击杀时 `PS.KillNum = PS.KillNum + 1` + RepLazyProperty；
3. GamePart Config 填 `SortPropertyName="KillNum"`、`SortType=LargeValuePrefer`、`SyncInterval=1`；
4. UI 订阅 `PlayerListUpdateDelegate` 收 `FPlayerListEntry[]` 直接渲染。

## 关联

- `team-camp.md`：队伍维度取人；`economy.md`：三层排行辨析（本 GamePart=局内实时榜层）

## 关联

- `team-camp.md`：队伍维度取人
- `gamepart-access.md`：主文档
