---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：RankingListManager（平台级排行榜）
---

# GamePart：RankingListManager（排行榜管理）

> 注册：`RegisterGamePart("RankingListManager", "排行榜管理", "GP_RankingListManager_C", "RankingListManager", {RankingList=RankingListPlayerComponent})`——GlobalActor ✔ / PlayerComponent ✔。
> 需求词：排行榜 / 榜单 / 冲榜 / 领排行奖励。

## 1. 定性（⚠️ 平台级，非局内计分）

**平台级官方排行榜系统**（源码 61+ 方法，GlobalActor 1530+ 行）：跨局持久、榜单周期（RankingCycles）、好友榜、隐私设置（PrivacySetting）、领奖链。**局内单局计分榜**（GS 自管字段刷 UI）不用它——三层辨析见 economy.md。

## 2. 方法面（源码 61+ 方法 + wiki《排行榜管理》增量）

| 类别 | 方法 |
|------|------|
| 加分（服务器） | `UpdateScore(PlayerController, UID, RankID, Score, IsIncremental)` / `Server_UpdateScore` / `PIEUpdateScore`（PIE 专用通道）/ wiki 版 `UpdateRankingListScore(UID, RankID, Score)` |
| 查榜 | `GetRankListData(RankID, RankingCycles)` / `GetPlayerRankData(UID, RankID, RankingCycles)` / `GetProfileData(RankID, UID)` |
| **分页请求**（wiki 独有） | `RequestRankingListData(RankID, StartIdx, Count, RankingCycles)`（服务端，结果走 `RequestRankListDelegate`：{bSuccess, ErrMsg, RankList=[{UID,Rank,Score}]}） |
| **批量玩家信息**（wiki 独有） | `GetProfileDataList(UIDList, RankID, CallBack)`（客户端） |
| **举报**（wiki 独有） | `OpenReportUI(UID, PlayerName, RankID, ShowUID)`（客户端，打开官方举报界面） |
| 领奖 | `ClaimRankListAward(PC, RankID)` / `CanClaimRankListAward(PC, RankID)` / `RecordRankListAwardState(PC, RankID)` |
| 配置 | `ReadRankListTable()` / `GetRankConfigData(RankID)` / `GetRankTypeID(RankID)` / `ComputeRankResetTime(RankID)`（重置时间） |
| 生命周期 | ReceiveBeginPlay（Init+ReadRankListTable）/ GetAvailableServerRPCs / GetReplicatedProperties |

## 2.5 数据流机制（wiki 五条原话，决定怎么用不出错）

1. DS 在**第一个玩家登录**时向后台请求**全部榜单**数据并同步给所有客户端；
2. 客户端 PC 初始化完成后向 DS 发请求，DS 同步**缓存**数据（不回源后台）；
3. `GetRankListData/GetPlayerRankData` 有刷新判断：**上期榜单只在结算时刷新；当期榜单在结算时或距上次拉取超过 GamePart 配置的 `RequestInterval` 才刷新**（刷新时 DS 只向后台拉单榜单对应期数）；
4. `GetRankListData` 本地未缓存详情数据时才向后台拉该玩家详情；
5. ⭐ **`UpdateScore` 缓存聚合节流**：先缓存更新分数，等 GamePart 配置的 **`UpdateInterval`** 间隔后统一向后台发协议——**高频加分不会打爆后台，但意味着分数上报有延迟**（结算前要 flush 的场景注意）。

## 2.6 PlayerComponent

```lua
local RankingListPlayerComponent = UGCGamePartSystem.RankingListManager.GetPlayerComponent_RankingList()
```

## 3. 委托（6 个，客户端）

ShowRankDataChangeDelegate / ShowPlayerRankDataChangeDelegate / PlayerRankDataChangeDelegate / ProfileDataChangeDelegate / **ClaimRankListAwardDelegate**（领奖结果）/ FriendRankDataChangeDelegate（好友榜）。

## 4. 实例

- 🔶 **RAG 样本实例**：DFW 的 `RankingListManager:UpdatePlayerRankingScore(self, Uid, RankId, Score)` 七榜批量上报（项目内封装，大数值先 `tonumber(tostring(bn(...)))`）——见 economy.md；
- ❌ 本地模板工程（UGCProjects）**零调用**（grep 验证）——无本地实例。

## 关联

- `economy.md`：三层排行辨析（平台榜/局内计分榜/段位）
- `ugc-workflow-gamemode/knowledge/snippets/ops/achievement-rank.md`：段位/徽章分层
