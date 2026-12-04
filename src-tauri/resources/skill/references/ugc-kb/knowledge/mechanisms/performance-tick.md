---
source_type: methodology
module: ugc-gameplay/mechanism
title: Tick 与定时器治理（降频/开关/端职责过滤）
meta:
 source_repo: 内部机制知识库（内容已内置于本包 knowledge/）
 source_path: 源仓库溯源（原始文档未随包提供，结论已内联于本文）
 generated_at: 
 evidence_mode: local-readonly-mainline + ugc-scattered-evidence
---

# 机制：performance-tick（Tick/定时器治理）

> 长局玩法卡顿的第一来源是"每帧都在跑的东西"。本篇把散落的 Tick/Timer 纪律集中成一份治理清单。
> 主干语义参照：`UTickControlComponent` 把 N 个组件 Tick 收归单点驱动 + `TickInterval` 降频 + 按网络角色位掩码过滤——UGC 无此组件，靠自律达到同等效果。

## 1. 可用开关（UGC 实证）

| API | 用途 | SOURCE |
|---|---|---|
| `Actor:SetActorTickEnabled(false)` | 关整 Actor Tick（交互物静止期关、用时再开） | class-manuals/AActivityBaseActor.md:223（`bForceAlwaysTick` 配套）、interactive-actor pickup_coin.lua:55,153 |
| `UGCTimerUtility.CreateLuaTimer(TimeOffset, Callback, bLoop, TimerName, InitDelay, bLog, bCoroutine)` | Lua 定时器全套（签名 RAG 实测） | monster-api-catalog.md:189-191 |
| `UGCGameSystem.SetTimer(actor, fn, t, bLoop)` | 轻量定时 | 交互物域实证 |
| `PSkill` 时间轴 | 技能期内的定时表现（不用 Lua Timer 硬等） | combat-skill 域 |

## 2. 治理清单（自查）

| 项 | 纪律 |
|---|---|
| 每 Tick 做的事 | Tick 内**禁止**：FindClass/LoadObject、GetAllActorsOfClass、字符串拼接日志、遍历大列表。缓存到 BeginPlay/初始化 |
| 高频 Timer | < 0.5s 的循环 Timer 要有存在理由；倒计时类降到 1s 或"秒变化时才跑" |
| 定时器销毁 | `CreateLuaTimer` 句柄必须保存并在 EndPlay/逻辑结束时销毁——**循环 Timer 不销毁 = 泄漏且对象销毁后回调崩** |
| 开-关生命周期 | "只在需要时 Tick"：交互物非激活态 `SetActorTickEnabled(false)`；波次间隙关刷怪轮询 |
| 端职责过滤 | DS 与 Client 各自只跑自己职责的逻辑（`IsServer`/`HasAuthority` 分流），双端各跑一份 = 双倍成本 + 状态污染。主干 RoleBits 过滤语义在 UGC 的等价 `[待验证]`（LuaHelper 查 `GetLocalRole`/ROLE_ 暴露） |
| UI 刷新节流 | UI 数据源变化才刷（→ `ugc-workflow-ui/knowledge/ui-data-binding.md`），不要 Timer 全量重画 |

## 3. 量化参照

- 主干用 TickInterval 降频 + 单点驱动的动机：N 个组件 × 每帧 × 双端 = O(2N) 帧成本；收归单点 + 位掩码后近 O(1)。
- UGC 经验口径：**每帧 Lua 函数里超过 ~10 次反射/遍历调用就该拆**；具体阈值随工程规模 `[待验证]`（用 `profile`/日志计帧实测）。

## 关联机制

- `network.md` §6：复制量预算（带宽侧治理，本篇是 CPU 侧治理）
- `movement.md` 运动物插值范式：降频下发 + 客户端插值 = Tick 与流量的联合解
- `ugc-workflow-ui/knowledge/ui-data-binding.md`：UI 按变化刷新
- `weather-time.md`：天气调度 Timer 治理引用本篇
