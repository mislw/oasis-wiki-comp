---
source_type: methodology
module: ugc-gameplay/mechanism
title: 队伍与阵营
---

# 队伍与阵营

## 目录

- [按队伍取对象](#按队伍取对象)
- [DS 连接时序](#ds-连接时序)
- [队长判定](#队长判定)
- [Camp 与 Team 的分工](#camp-与-team-的分工)
- [UGCCampSystem API](#ugccampsystem-api)
- [ECampRelation 枚举](#ecamprelation-枚举)
- [阵营策略](#阵营策略)
- [关联机制](#关联机制)

> 需求词：组队 / 队伍 / 队友 / 队长 / 阵营 / 敌我 / 帮打

> 引用方：gamemode 全域（占点分桶/判负结算/组队大厅/假人陪玩）。解决「按队伍取对象、判队长、队伍时序」的问题。

---

## 按队伍取对象

以下六组 API 均用于按队伍取对象。除表中注明的双端接口外，其余接口在服务器调用。

| API | 返回 | 备注 |
|-----|------|------|
| `GetPlayerKeysByTeamID(TeamID, bReturnAsLuaTable)` | PlayerKey[] | 基础族（其余五族内部都从它拼装） |
| `GetAIPlayerKeysByTeamID(TeamID, bLuaTable)` | 假人 PlayerKey[] | 与真人分列 |
| `GetPlayerControllersByTeamID(TeamID)` | PC[] | |
| `GetPlayerPawnsByTeamID(TeamID)` | Pawn[] | **双端可用**（其余族服务器） |
| `GetPlayerStatesByTeamID(TeamID)` | PS[] | **双端可用** |
| `GetUIDsByTeamID(TeamID)` | UID[] | 邮件/存档用 UID 域 |

底层：`UGCTeamSystem.GetTeamComponent():GetTeamPlayerKeys(TeamID)`（TeamModeComponent）；假人入队 `SetAITeamIDCache(AIPlayerKey, TeamID)`（SpawnFakePlayer 内部自动做）。

---

## DS 连接时序

官方卡片原文：

> 「PlayerKey 需要客户端连上 DS 后才会被初始化，若在客户端连上 DS 前调用该接口，返回的 PlayerKey 列表**不准确**」

开局阶段（等待厅或出生岛前段）不要信任队伍列表。把分桶和平衡逻辑放在全部客户端就绪之后，也就是 GamePart 加载完成事件之后。

---

## 队长判定

- 官方查询：`UGCTeamSystem.GetIsLeaderOrNotByPlayerKey(PlayerKey)`；
- PIE 下该 API 不可靠。DefendOasis 提供两种实现：线上使用 SystemAPI，备用方案使用 minKey 和 10001 特判，并带 Rep 收尾三连。完整配方见 gamemode `snippets/camp-team/team-leader.md`。

---

## Camp 与 Team 的分工

| | Team（队伍） | Camp（阵营） |
|---|---|---|
| 粒度 | 小队（1-8 人，动态组队） | 对立双方（红/蓝，对局期固定） |
| API | `UGCTeamSystem`（本机制） | `UGCCampSystem`（下表）+ `DA_GameModeGeneral.CampRelationConfigs`（关系表）+ `Pawn.GeneralCampID` |
| 谁用 | 组队大厅/匹配 | 伤害过滤/AI 选敌/capture-point 分桶/guard 判负 |

判断"敌我"走 Camp（运行时 `GeneralCampID` 对照关系表）；判断"同队成员"走 Team。两者 ID 空间独立，勿混用。

## UGCCampSystem API

以下接口来自 核对过的 12 张源码卡。

| API | 签名 | 端 | 说明 |
|-----|------|-----|------|
| 动态建阵营 | `AddCamp(InCampName)` → CampID | S | 战局内新建阵营（不止红蓝两个！） |
| Actor 挂阵营 | `SetCampForActor(Actor, CampID)` → bool | S | **怪物/非玩家 Actor 挂阵营的标准方式**（内部调 Actor:SetGeneralCampID）——monster 域"运行时改 camp 不生效"的正解是开局用本 API |
| 整队挂阵营 | `SetCampForTeam(TeamID, CampID)` → bool | S | 整个 Team 归入 Camp |
| 查 Actor 阵营 | `GetCampIDByActor(Actor)` / `GetCampNameByActor(Actor)` | S/C | |
| 查 Team 阵营 | `GetCampIDByTeamID(TeamID)` / `GetCampNameByTeamID(TeamID)` | S/C | |
| 设默认关系 | `SetDefaultCampRelation(InCampRelation)` | S | 对未在关系表里的阵营生效 |
| 设两营关系 | `SetCampRelation(CampA_ID, CampB_ID, Relation)` | S | 显式指定 AB 关系 |
| 查关系 | `GetCampRelation(CampA, CampB)` | S | 无关系时返回默认值 |
| 查 Actor 间关系 | `GetCampRelationWithActor(ActorA, ActorB)` | **S/C 双端** | 客户端可直接判敌我（表现层过滤用它） |
| **阵营出生方式** | `SetCampDefaultSpawnMethod(CampID, EUGCCampSpawnPointSelectionMethod, SpawnMethodInfo, PlayerStartInfo)` | S | 按阵营设出生：`DesignatedCampSpawnLocation`（坐标）或 `DesignatedCampPlayerStartID`（出生点 ID，多个则随机选）；写入 `GameState.UGCRunTimeGeneralCampConfig.CampPlayerStartInfos`（TMap）——与玩家级 `SetDefaultPlayerRespawnPointSelectionMethod`（parachute-respawn.md）是两级配置 |

## ECampRelation 枚举

源码注释打架：`SetDefaultCampRelation` 注释写「1:友好, 2:中立, 3:敌对」，`SetCampRelation` 注释写「0:友好, 1:中立, 2:敌对」，`GetCampRelation` 无关系 fallback 又返回 2。**PIE 实测口径（CampRelationConfigs 全量写入实证）：Same=0 / Neutral=1 / Enemy=2**——写关系表按 0/1/2，不要信另一套注释；改动前用 `GetCampRelationWithActor` 双端读回验证。

---

## 阵营策略

只要需求涉及伤害、治疗、Buff、命中、爆炸、范围效果、击杀后效果、敌伤、友疗或禁友伤，先声明三种关系各自的行为：

| 关系 | 可选动作 | 典型策略 |
|---|---|---|
| `Same` | `block` / `damage` / `heal` / `buff` | 队友不受伤；友军治疗或挂增益 |
| `Neutral` | `block` / `damage` / `heal` / `buff` | 默认明确忽略，或作为第三方可受伤目标 |
| `Enemy` | `block` / `damage` / `heal` / `buff` | 敌方受伤、减益或控制 |

- 用户未指定时，不得把“命中造成伤害”擅自解释为“仅伤敌方”；应确认 Same、Neutral、Enemy 的策略。
- `bNeedIgnoreOwner` 只忽略释放者，不等于排除同阵营目标；范围效果仍须单独配置阵营过滤。
- “敌伤友疗”必须拆成两条目标链：Enemy 筛选后结算伤害，Same 筛选后结算治疗；不可把无过滤的范围伤害和范围治疗并列执行。
- 关系查询失败会落入 `Neutral`；因此 Neutral 的策略必须显式定义，不能留给隐式默认值。

### 原生技能接线

| 场景 | 正确接线 | 说明 |
|---|---|---|
| 近战攻击 | `PESkillTask_MeleeAttack.CampFilter` | `int32` 位掩码，使用 `1 << ECampRelation.<关系>` 推导。editor 回读默认值 `6`，即 `Neutral | Enemy`，排除 `Same`。 |
| 范围伤害、范围治疗、目标 Buff | `PESkillTask_SelectTargets.Picker` 的 `PESkillFilter_Camp` 子过滤器 | 先筛目标，再让 `PESkillTask_TakeDamage` 或治疗/Buff Task 消费目标列表。 |
| 法术场、抛体落场 | `CampFilter` + `FilterContainer` | 类与字段真值仍以 combat-skill 的法术场目录为准；`CampFilter` 是位掩码，不能用 Owner 忽略开关替代。 |

近战和技能目标选择的 editor 操作必须先读当前实例字段，不凭路径猜测：打开技能资产后用 `pskill_get_states` 定位 Task，再用 `pskill_get_task_properties` 回读。修改 Task 标量可使用 `pskill_set_task_property`；创建目标选择器或其子过滤器使用 `pskill_new_subobject`，它支持如 `Picker.SubFilter` 的嵌套路径。写入后重开技能并回读。

### Lua 伤害和治疗守卫

原生 CDO 没有可确认的通用“单武器阵营开关”时，Lua 补伤、补治疗或命中回调必须由服务端先判目标关系。标准判定入口：

```lua
local relation = UGCCampSystem.GetCampRelationWithActor(Causer, Target)
if relation ~= ECampRelation.Enemy then
  return -- 仅伤敌方
end
UGCGameSystem.ApplyDamage(Target, Damage, Instigator, Causer, Tags)
```

- 友军治疗同理，只放行 `ECampRelation.Same`；中立目标按已声明策略处理。
- `GetCampRelationWithActor` 可双端用于表现，但改变血量、Buff 或伤害必须在服务端执行。
- 不要把 `Damage.Gun`、`DamageTypeTags` 或实体类型 Tag 当成阵营关系。
- 全局伤害事件不含“指定近战武器”来源时，不能替代绑定近战技能的原生 `CampFilter`。

### PIE 验收矩阵

任何阵营相关效果都要在服务端 PIE 回读关系和目标实际状态。每条效果至少覆盖：

1. `Same`：按策略验证伤害、治疗或 Buff 是否生效。
2. `Neutral`：按策略验证，不把“查询失败默认 Neutral”误判为敌方。
3. `Enemy`：按策略验证。
4. Owner 自身：单独验证；`bNeedIgnoreOwner` 不替代 Same 策略。
5. 范围效果：Same、Neutral、Enemy 同时处于半径内时分别断言。
6. 修改阵营关系后，使用 `GetCampRelationWithActor` 在需要的端侧读回，再结算效果。

现成的“刷怪 → 设置敌对 Camp → `ApplyDamage` → 读 HP”调试链见 `knowledge/contracts/debug.contract.md` 的枪械/怪物伤害验证；它只证明敌对可受伤，不能替代完整三关系矩阵。

---

## 关联机制

- `damage`：目标筛选必须发生在伤害/治疗结算前
- `magic-field`：持续区域的 `CampFilter` 和 `FilterContainer`
- `economy`：UID 族（GetUIDsByTeamID）对接邮件/存档
- `snippets/progression/capture-point.md`（gamemode）：分桶扫描按 CampID
- `gamepart-access`：TeamModeComponent 亦属 GamePart 组件访问范式
