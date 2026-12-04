---
name: contract-gamemode
description: 玩法模式实体对外契约（公开字段窗口）。UI/交互物等域可引用其 public 字段（阶段/积分/战绩/据点归属），不碰状态机防重入/BattleAreaList 内部特化。owner=ugc-workflow-gamemode。
metadata:
 layer: knowledge-contract
 kind: contract
 entity: gamemode
 owner: ugc-workflow-gamemode
---

# 玩法模式对外契约 · gamemode.contract.md

> 读法列只给检索词，真实签名由 codegen 查 RAG / `ugc-knowledge-api`（单一真源 M3）。
> 玩法模式 = 运行时骨架（GameMode/GameState Lua）。跨域消费 GameState 复制字段一律走 ui 域 D7-replicated-gamestate 链路（Replicated → OnRep → UGCEventSystem 广播），禁止 RPC 传状态。

## 公开字段（public）

| 字段 | 类型 | 可见性 | 语义 | 怎么读（检索词 → RAG） |
|------|------|--------|------|----------------------|
| CurrentPhaseInfo | struct/table | public | 当前阶段信息（含 bIsVictory），骨架契约 6 | `GameState SetCurrentPhase phase info` |
| TeamScore | table(int) | public | 队伍积分表 TeamID→Score | `team score update GameState TeamScore` |
| PlayerScore | table | public | 个人战绩 PlayerKey→{KillCount, DeathCount, TeamID} | `player score changed event kill count` |
| BattleRemainSec | int | public(可选) | 对局剩余秒（限时/countdown-gate 三件套产出） | `calculate countdown server time sec` |
| CaptureStates | table | public(占点玩法·M8 扩展) | 据点归属 PointID→Owner ∈ {0中立,1红,2蓝} | 占点归属自建（capture-point.md §4），新增方登记语义 |
| TeamIDByPlayerKey | int | public | 玩家所属队伍 | `UGCTeamSystem GetTeamIDByPlayerKey` |
| CampIDByTeamID | int | public | 队伍→阵营映射结果 | `UGCCampSystem GetCampIDByTeamID camp relation` |

## 公开动作（public apis）

| API | 语义 | 约束 |
|-----|------|------|
| `UGCLevelFlowSystem.GameSettle(IsFinish)` | **全局胜负结算唯一出口** | 仅服务器端；骨架契约 7 防重复 |
| `UGCLevelFlowSystem.LevelSettle(TeamID, IsFinish)` | 单队关卡结算 | 同上 |
| `UGCTeamSystem.ChangePlayerTeamID(PlayerKey, TeamID)` | 改队伍（阵营随之自动变） | 骨架契约 5：禁止单改玩家阵营 |
| `UGCCampSystem.SetCampRelation(A,B,Rel)` / DA CampRelationConfigs | 敌对关系配置 | ECampRelation 实测真值：Same(0)/Neutral(1)/Enemy(2)，MAX=3 |

## 内部特化（internal）

| 字段 | 说明 |
|------|------|
| 状态机 `bChangingPhase` 防重入锁 | 骨架 8 契约成员，别域不得触碰 |
| BattleAreaList / CDO `CFG_*` 配置变量 | GameMode 蓝图配置面，asset-creation 节点自管（editor-scripts.md §5） |
| 计分记账位置选择 | PVP 走 GameState 自管 / PVE 关卡得分走 GameAddScore——见 gamemode-schema.md §4.1 决策指引，消费方无需关心 |

## 引用机制（本实体依赖，不拥有）

- `mechanisms/messaging`（PawnDefeat / PlayerEnter / PlayerReconnect 全局消息源）
- `mechanisms/map-mark`（据点归属的小地图图例变色）
- `mechanisms/scene-spawn`、`mechanisms/datatable`（有怪玩法的波次供给）

## 已知消费方

- `ugc-workflow-ui`：读 TeamScore / PlayerScore / CurrentPhaseInfo / BattleRemainSec（/占点玩法再读 CaptureStates）→ 计分板 HUD / 排行 / 结算面板（snippets/logic/global/D7、D1-settlement-panel）。
