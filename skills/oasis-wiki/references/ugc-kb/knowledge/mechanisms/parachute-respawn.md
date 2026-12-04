---
source_type: methodology
module: ugc-gameplay/mechanism
title: 跳伞与空投入场（空中选落点 / 落地入场 / 复活方式）
---

# 跳伞 / 空投式入场

> 检索关键词：跳伞 · 降落伞 · 空降 · 空投落地 · 空中选点 · 出生岛 · 落地入场 · Parachute · SkyDive
> 定性：吃鸡本体原生管线在 UGC 的暴露面——**不是缺口**。曾被外部评估误判为"无能力"， 三重证据修正：wiki 1.28 Release Notes 官方新增接口 + 角色组件族标配 + PIE 出生岛流实测。

## 运作规则

- **航线启动**（流程第一步）：`UGCMiscFunctionSystem.StartAirRoute(WorldContext)`——出生岛倒计时结束后飞机起飞进入航线（服务器）；
- 引擎侧状态机：`UStatePC_ParachuteJump::Enter → ASTExtraPlayerCharacter::SetParachuteState → UCharacterParachuteComponent::StartParachute`，PawnState 为 InParachute；空中控向、拉杆俯冲、开收伞全部是**原生操控手感**；
- 角色**标配组件**：`PerachuteComponent`（官方拼写如此）跳伞行为 / `ParachuteFollowComp` 跟随 / `CharacterAnimList_Parachute` 动画——见 wiki《UGC角色设置》组件表；
- 默认开局流：`DA_GameModeGeneral.UGCPlayerSpawnPointSelectionMethod = 0` → 出生岛 → 上飞机 → 空中选落点 → 落地；`= 1` 时走指定坐标 RestartPlayerAtTransform（PIE 实证陷阱：DesignatedSpawnLocation 配全零会出生在原点坠亡）。

## 能力入口（完整签名以 RAG `ugclua_search("parachute / parachute state")` 为准）

| 入口 | 用途 |
|------|------|
| `UGCPlayerPawnSystem.TryEnterParachuteState(Pawn, CheckPawnStates[], CanOpenH, ForceOpenH, CloseH, bHideAvatar)` | 让角色进跳伞态；允许/强制开伞、收伞三档高度阈值 + 伞包显隐（wiki 1.28 Release Notes 新增公开接口，服务器生效） |
| `UGCPlayerPawnSystem.ExitParachuteState(Pawn)` | 强制退出跳伞 |
| `UGCPlayerPawnSystem.SetDefaultPlayerRespawnPointSelectionMethod(Method, FVector)` | 运行时切默认复活方式，写 `GameState.UGCRunTimeGeneralCampConfig.UGCPlayerRespawnPointSelectionMethod` |
| `UGCGameSystem.RespawnPlayer(key)` / `UGCPlayerPawnSystem.RespawnPlayer(key, delay, ...)` | 复活主链（经济化排队定价见 gamemode `snippets/progression/respawn-economy.md`） |

## 选型决策

| 场景 | 用法 |
|------|------|
| 入场即跳伞（BR / 吃鸡复刻 / 大世界） | 保持 SpawnPointSelectionMethod 默认 0，零代码 |
| 死亡后空降重生（沸涌海岸式） | `RespawnPlayer` → 复活完成回调里 `TryEnterParachuteState` 组合（配方见下方） |
| 固定点免跳伞复活 | Method 切 DesignatedRespawnLocation + 给坐标 |
| **按阵营出生点**（双方各有家） | `UGCCampSystem.SetCampDefaultSpawnMethod(CampID, DesignatedCampPlayerStartID, ...)`——阵营级配置（team-camp.md §5），与玩家级本 API 是两级 |
| 半空紧急回收（防飘出图外） | ForceOpenHeight 抬高 + 必要时 ExitParachuteState 兜底 |

## 空降复活配方（完整版，本文档为 SSOT）

```lua
-- 复活入口（正常通道，经济化排队/定价见 gamemode respawn-economy 片段）
UGCPlayerPawnSystem.RespawnPlayer(PlayerKey, DelaySec)   -- 或 UGCGameSystem.RespawnPlayer(key)

-- 默认复活方式可运行时切换（枚举全集待二次确权，未确权前别赌"原生跳伞返回"值）
-- UGCPlayerPawnSystem.SetDefaultPlayerRespawnPointSelectionMethod(Method, FVector)
--  写 GameState.UGCRunTimeGeneralCampConfig.UGCPlayerRespawnPointSelectionMethod

-- 复活完成回调里让角色从空中落场：
local DyingTag = UGCGameplayTagSystem.RequestGameplayTag("PawnState.Dying") -- 禁入态示例照 DefendOasis
UGCPlayerPawnSystem.TryEnterParachuteState(Pawn,
  { /* 不允许进入跳伞的角色状态 */ },
  CanOpenHeight,   -- 允许开伞高度
  ForceOpenHeight,  -- 强制开伞高度（防玩家飘出图）
  CloseHeight,    -- 收伞高度（落地判定跟随引擎）
  false)       -- 是否隐藏伞包外观

-- 中途强制收场：ExitParachuteState(Pawn)
```

- 玩家空中控向选落点是**原生操控**；跳伞网络裁剪/空中地图标点（CampToolAirQuickPoint）引擎均有完整配套；
- 残余差异仅一处：复刻"沸涌海岸"式**跳伞中双击小地图标记精确落点 UI** 属 UI 自绘工作量（输入+射线），非机制缺失；
- 拼写陷阱：wiki 组件表写作 `PerachuteComponent`（官方拼写如此），Lua 访问组件时以对象实际属性名为准勿手改。

## 已知边界（诚实声明）

1. "跳伞中双击小地图标记精确落点"的 UI 属于**自绘工作量**（输入事件 + 射线命中地图）：引擎内有 `CampToolAirQuickPoint` 等参照实现（cjbattle 文档），但未包装成 UGC 公开 API；
2. `EUGCPlayerRespawnPointSelectionMethod` 枚举全集待二次确权（RAG 卡片仅实证 DesignatedRespawnLocation 一个值）——存在"原生跳伞返回"枚举值的可能性未排除，确权前组合方案为准；
3. 引擎侧深度资料（跳伞网络裁剪 CharacterParachuteNetCullDistanceSquared、航线表演等）在 wiki/cjbattle 目录，属主干开发参考；UGC 运行时一律以上表 UGCxxSystem 接口为准。

## 谁引用

大逃杀 / 撤离玩法 / 战场重生体系 / 吃鸡复刻 / 任何"落地即开局"形态的玩法模式。
