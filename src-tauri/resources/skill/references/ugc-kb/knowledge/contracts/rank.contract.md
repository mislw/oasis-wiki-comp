---
name: contract-rank
description: 排行榜数据的对外契约（公开字段窗口）。UI/结算等场景可引用其 public 字段与 API，不碰排行榜内部数据表行。owner=ugc-workflow-system。
metadata:
 layer: knowledge-contract
 kind: contract
 entity: rank
 owner: ugc-workflow-system
verified: （RAG api_index 实证，来源 UGCGame/GamePart/RankingListManager/BP_RankingListManager_GlobalActor.lua）
---

# 排行榜对外契约 · rank.contract.md

> 读法列只给检索词，真实签名以 RAG（`RankingListManager`）为准。UI-05 排行榜界面类需求：**system 域先写分数/读榜单，ui 域只订阅渲染**（BP-F1 定序红线）。

## 公开运行时接口（RankingListManager GamePart）

### 写路径（S 端执行）
| 接口 | 签名要点 | 关键坑 |
|---|---|---|
| UpdateScore | `(PlayerController, UID, RankID, Score, IsIncremental)` → 无返回，S 端 | 分数更新走后台；增量/绝对值由 IsIncremental 区分 |
| Server_GetFriendRankData | `(PlayerKey, FriendUIDList, RankID)` | 好友榜：DS 分批向后台发包 |

### 读路径（双端，注意缓存时滞）
| 接口 | 签名要点 | 关键坑 |
|---|---|---|
| GetShowRankData | `()` → table | 全部榜单展示数据 |
| GetPlayerRankData | `(UID, RankID, RankingCycles)` → PlayerRankData | **返回旧缓存**：超过 RequestInterval 或跨结算周期才向后台重刷，当次调用拿旧值 |
| RequestFriendRankDataResponse | 回调 `(Res, UIDList, RankID, RankScores)` | FriendScoreData DOREPONCE 同步 |

## 公开字段（public）
| 字段 | 类型 | 语义 |
|---|---|---|
| RankID | number | 榜 ID（配表） |
| Score | number | 榜分数（UpdateScore 写入） |
| RankingCycles | number | 周期：0=当期 1=上期 |
| FriendScoreData | table (uid→score) | 好友榜同步容器（DOREPONCE） |

## 边界
- 榜单数据源=后台（GamePart RankingListManager），**不是 GameState 字段**——禁止 ui/system 自建中转广播（BP-F1 红线）
- 排行榜 UI 只订阅 GetShowRankData/GetPlayerRankData 渲染，禁止自算排名
