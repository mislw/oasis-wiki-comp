---
source_type: methodology
module: ugc-gameplay/mechanism
title: 观战 OB 系统（UGC 三 API + STExtraOBState 坑 + 能力边界）
meta:
 source_repo: 内部机制知识库（内容已内置于本包 knowledge/）
 source_path: 源仓库溯源（原始文档未随包提供，结论已内联于本文）
 generated_at: 
 evidence_mode: local-readonly-mainline + ugc-wiki-experience
---

# 机制：观战 OB（UGC 能力面 + OB PlayerState 差异坑）

> 观战/OB 能力的 UGC 可用面、数据面差异与踩坑。适用：淘汰后观战队友、裁判视角、躲猫猫/狼人杀类"隐形观察者"玩法。
> 分工：本篇管 **OB 生命周期与数据面**；死亡观战的**镜头姿势**（`SetUpSubViewTargetServer` 等）在 `camera-view.md`。

## UGC 可用 API（六件套，RAG 全量确权 ）

```lua
-- 依据 wiki/cjugcwiki/【玩法】UGC玩法工程/玩法开发入门/UGC Lua 开发技巧指南.md:313-324 + UGCGameSystem.lua（RAG high 样例）
UGCGameSystem.ChangeAllowOBPlayerKeys(PC, PlayerKeyList) -- 设置允许被观战的目标名单（int32[]）
UGCGameSystem.EnterSpectating(PC)             -- 进入观战态；**返回 number = 被观战玩家的 PlayerKey**
UGCGameSystem.LeaveSpectating(PC)             -- 退出观战态
UGCGameSystem.ChangeOBPlayer(PC, PlayerKey)        -- ⭐ 改变当前观战目标（仅限观战中使用）
UGCGameSystem.MyObserversChangeTarget(PC)         -- 让观战"我"的人切换别的观战目标（被观战者 Pawn 死亡时生效）
local list = PC:GetMyObserverList()            -- 获取观战"我"的玩家列表（官方样例实证）
```

- `ChangeAllowOBPlayerKeys` 先行配置"能看谁"，再 `EnterSpectating`；观战中切目标用 `ChangeOBPlayer`。⭐ 六件套全部经 PIE 运行时确证存在（doluastring：`ChangeOBPlayer=true`、`AddGameAttributeChangedDelegate=true` 等逐项验证；`GetMyObserverList` 为 PC 方法，官方样例实证）。
- 典型流程（淘汰 → 观战）：玩家死亡 → `ChangeAllowOBPlayerKeys(PC, {队友 PlayerKey...})` → `EnterSpectating(PC)` → 复活/下一局 `LeaveSpectating(PC)`；观战者侧轮换目标 `ChangeOBPlayer`。
- "被围观者管理围观者"：被观战者死亡时调 `MyObserversChangeTarget` 让粉丝换目标；做"围观人数统计"用 `GetMyObserverList()`。
- 隐身观察者玩法（裁判/GM 视角）：直接对裁判 PC `EnterSpectating`，配合名单控制可见目标；角色隐身侧用 `PawnState.Buff.UnDetectable / UnPerceptionable`（→ `pawn-state.md` 预埋状态表），参考实现见 `{AGENT_ROOT}/skills/ugc-workflow-gamemode/knowledge/snippets/social/role-concealment-spectate.md`。

## 🔴 核心坑：OB 的 PlayerState 不是 UGCPlayerState

主干观战使用**独立的 `STExtraOBState`**（继承 `APlayerState` 而非 `AUAEPlayerState`）→ 观战者的 PlayerState 上**没有 `UGCPlayerInfo` 等扩展属性**。

**真实事故**（TAPD-10 160178907，`源仓库踩坑记录（未随包提供，结论已内联于本文）`）：
结算/统计逻辑对"所有玩家"遍历读 `UGCPlayerInfo` → 观战者 PS 上取到 nil → 连锁 Lua 报错 → **结算失败 → DS 异常退出**。

**铁律**：
1. 任何遍历玩家并读 `UGCPlayerInfo` / 自定义 PS 属性的逻辑（结算/排名/发奖），必须**判空跳过观战者**（`PC:GetPlayerStateSafety()` 后先验 `UGCPlayerInfo` 非 nil）。
2. 不要给观战者恢复/发送依赖 UGCPlayerState 的数据——`LeaveSpectating` 回到正常态后才有完整 PS。

## 生命周期与会话的交叉

- 玩家退出时 `bUGCClearPlayerOnExit` 控制是否清理其 PlayerState（同 experience 文件）——长局玩法给"断线重连保留数据"要确认此开关；重连主题详见 `messaging.md` 的 `UGC.Player.PlayerReconnect` 与 codewiki runtime-core 的 `OnPlayerPostLogin/OnPlayerRealExit` 桥接。
- 观战者自身也是"PC 在、Pawn 无/被销毁"的状态——遍历玩家做业务时按 **PC 列表**而非 Pawn 列表（`gamepart-access.md` 的 PlayerListManager）。

## 能力边界（UGC 暂无官方口径，勿自造）

| 主题 | 现状 |
|---|---|
| 观战者手动切换观战目标 | ✅ `ChangeOBPlayer(PC, PlayerKey)`（确权，原"无 API"判断作废） |
| 自由视角（FreeCamera） | 主干有独立自由视角体系（`UPlayerCameraPossessManager`/`UOBTransformCtrlComponent`/`ChangeSpectatorStateToFreeView`，主干 C++ 层），UGC 未暴露 |
| 拿观战者的 PlayerState 扩展数据 | 见上核心坑——没有，别读 |
| 赛事级 OB 数据面（枪线/Logo/回放进度/队距预警） | 主干专属（ASyncOBDataActor/UOBTypeUISource 管线），UGC 无对应 |

## [待验证]

| 项 | 查证方式 |
|---|---|
| `ChangeAllowOBPlayerKeys` 多次调用语义（覆盖 or 追加名单） | PIE 实测 |
| 观战态下能否用相机 API 自由移动镜头（`camera-view.md` 的 SetViewTargetWithBlend 组合） | PIE 实测 EnterSpectating 后调相机 API |
| `ChangeOBPlayer` 传不在名单内的 PlayerKey 的行为 | PIE 实测 |
