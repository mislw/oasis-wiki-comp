---
source_type: methodology
module: ugc-gameplay/mechanism
title: 非战斗区域范式（安全区/禁用区/空气墙/区域氛围，成对回调去重）
meta:
 source_repo: 内部机制知识库（内容已内置于本包 knowledge/）
 source_path: 源仓库溯源（原始文档未随包提供，结论已内联于本文）
 generated_at: 
 evidence_mode: local-readonly-mainline + ugc-collision-overlap
---

# 机制：zone-actor（非战斗区域）

> "某区域内规则不同"类需求（安全区/禁用区/氛围区）的拼装范式。区域检测组件的配置语义 → `area-detection-component.md`；本篇管**区域玩法编排**。

## 主干三参照系（语义参照，UGC 用拼装复刻）

| 主干 | 语义 | UGC 复刻 |
|---|---|---|
| `UCampToolComponent`（营地/禁入） | 按阵营划分"可进/禁入"区域，禁入有提示与推离 | 阵营判定（`team-camp.md`）+ OverlapCheckArea In/Out + 推离（传送/击退） |
| `AConcertPlayerActor`（演出阶段） | 区域内按阶段切氛围（BGM/灯光/特效） | 区域 + 阶段状态机（GameState 变量）+ `audio.md` 区域 BGM 切换 |
| CP 单向可见 | 区域内 A 见 B、B 见不到 A | 可见性 UGC 无直接 API，用隐身 Tag（`PawnState.Buff.UnDetectable`）近似 |

## 拼装配方表

| 区域类型 | 组合 | 关键点 |
|---|---|---|
| 静态禁区（出生岛保护/安全屋） | 空气墙柱（拦物理）+ OverlapCheckArea（In/Out 对） | 进区关伤害（`attribute`/`pawn-state` 无敌 Tag）、出区恢复；**成对回调去重** |
| 动态禁区（缩圈/阶段开放） | 同上 + 区域位置/尺寸运行时改 + GameState 广播 | 圈缩完要及时 `StopCheck`/移组件，防幽灵判定 |
| 区域 BGM/氛围 | OverlapCheckArea（CheckSide=OnlyClient）+ 本地切 BGM/RTPC | 纯表现用 OnlyClient（省服务器）；出区要切回（成对） |
| 交互规则区（区内禁开火） | OverlapCheckArea（服务器）+ 计入 GameState 的"区内名单" + `player-controller.md` 钩子读名单 | 钩子在客户端，名单需 Replicated |
| 单向玻璃/只能出不能进 | 空气墙单向碰撞 + 出口侧不设墙 | 物理层不做"状态化"墙体 |

## 成对回调去重（🔴 最高频事故）

进区/出区回调**不成对**的三个来源（详见 `area-detection-component.md`）：

1. 首次检测抖动：组件启动帧 Out→In 各一条 → 逻辑里对"同 Actor 重复 In"去重
2. 休眠冻结：区域 Actor 休眠后移出不发 Out → 固定区域关休眠
3. 载具/投掷物不触发 → 那些目标用 Tick 轮询另算

**范式**：以 `Map<Actor, inZone>` 自管状态，回调只翻状态位，业务逻辑读状态位——**回调 ≠ 状态**。

## 关联

- `area-detection-component.md`（检测组件配置语义/陷阱）
- `collision-overlap.md`（选型决策树 + 载具 TICK 铁律）
- `team-camp.md`（阵营判定）、`audio.md`（区域 BGM）、`player-controller.md`（区内规则钩子）
