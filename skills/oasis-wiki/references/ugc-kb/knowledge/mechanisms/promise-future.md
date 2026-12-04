---
source_type: methodology
module: ugc-gameplay/mechanism
title: 异步编排 PromiseFuture（Set/Then/Else/Yield/AutoResume/防重入范式）
---

# 机制：promise-future（异步编排）

> 引用方：相机等待（camera-view）/ 公告拉取（dialog）/ 音频异步加载（audio）/ GamePart 就绪等待（gamepart-access）。解决「异步结果等待与链式编排」的问题。

---

## 1. API 面（归纳自官方实装）

```lua
local PromiseFuture = require("common.PromiseFuture")

local PF = PromiseFuture.New()          -- 新建
PF:Set(function(P)                -- 主流程（P = PF 自身）
  while not ready do P:Yield() end       -- 挂起本轮，下个驱动 Tick 继续
  return result                 -- 返回值交给 Then
end)
PF:Then(function(P) use(P:Get()) end)       -- 成功链（Get 取 Set 的返回值）
PF:Else(function(P) print("Failed, timeout") end) -- 失败/超时链
PF:AutoResume(WC, Interval, Timeout)       -- 启动驱动：WorldContext / Tick 间隔 / 超时秒
                         -- 公告实装：(GameState, 0.5, 10)；无参调用也存在（默认驱动）
```

---

## 2. 官方惯用法

| 场景 | 形态 |
|------|------|
| 立即失败的空 PF（参数校验不通过等） | `PromiseFuture.New():AutoResume():Cancel()`（调用方 Then 不触发、Else 触发） |
| **防重入** | 模块级 `bUpdating` 标志：请求进行中再调用，**返回同一个 PF**（UGCAnnouncementSystem 实装） |
| 前置校验失败 | 返回 `New():AutoResume():Cancel()` 保持调用方链式接口一致 |
| 轮询等待 | `while 条件不满足 do PromiseFuture.Yield() end` + `AutoResume(WC, 间隔, 超时)` |
| 异步加载对象 | `GetAsyncLoadObjectPromiseFuture(Owner, Path)` 专用工厂（MusicParty 音频，见 audio.md）——**不自动驱动，必须每帧手动 `PF:Resume(DeltaSeconds)`**（官方在 Tick 里做；废弃 `CancelAll()+Resume(0)` 老姿势） |

---

## 3. 关键规则

1. **Yield 后代码不"阻塞"**——Set 里的函数被引擎分帧驱动（AutoResume 的 Tick 间隔），逻辑上像同步写、执行上是协程式；
2. **超时必配 Else**——AutoResume 的 Timeout 到点走 Else（公告实装 10s），没有 Else 的超时是静默失败；
3. **防重入是写掉落 UI/网络请求类 PF 的标配**——重复请求返回同一 PF 避免并发请求叠加；
4. 与 `UGCAsyncUtility`（messaging.md 工具箱）的关系：AsyncUtility 是"条件→函数"轻量轮询；PromiseFuture 是带链式回调/超时/错误分支的完整编排——单次条件等待用 AsyncUtility，多级异步流程用 PF。

---

## 4. 进阶：Async 层（await 风格）+ 前置依赖 + 级联取消（主干 `common/Async.lua` 蒸馏， ）

PromiseFuture 之上还有一层 async/await 风格封装（Python asyncio / JS 对齐），解决"多层嵌套回调 → 扁平顺序代码"：

| API | 语义 |
|---|---|
| `Async.New(fn)` / `Async.Run(task, Opts)` | 定义 async 函数（工厂，返回未启动任务）/ 启动挂 AutoResume（Opts 可设**整任务总超时**） |
| `Async.Await(t)` / `AwaitSafe(t)` | 等单个任务取结果 / 免抛版（pcall 包裹） |
| `AwaitAll(list)` | 等一组全部完成（任一异常整体抛） |
| `AwaitAllSettled(list)` | 等一组全部"沉淀"，每项 {Ok, Values, Err}——容错用 |
| `AwaitAny(list)` | 等任一个完成并**自动 Cancel 其余**（防泄漏） |
| `Sleep(sec)` | 协程内暂停（累减 dt） |
| `WaitFor(t, sec)` | **单点局部超时**（只 Cancel 被等的那一个） |
| `FromEvent(delegate)` / `FromCallback(fn, ...)` | 事件 / 回调风格 API → 可 await 的任务 |

**前置依赖聚合（Prerequisites）**：`New(P1, P2...)` 声明依赖，`GetFlatPrerequisites()` 扁平化展开（去重防环），`WaitForPrerequisites()` 等全部前置达成——一个任务 = 多个前置的"与"。**级联取消** `CancelAll()`：递归穿透依赖树全部标记取消；取消是软标记，下次 resume 走 Else 优雅退出（不 kill 协程）。
**驱动原则**：协程自己不跑，靠 AutoResume 心跳或上级级联 resume——**一条链只需顶层一个心跳**。

**UGC 场景清单**：等存档完成（→player-exit-chain.md）/ 等资源加载（AwaitAll）/ 等动画播完（FromEvent 或 Sleep）/ 等 RPC 回包（FromCallback + WaitFor 局部超时防无限等）/ "等用户操作 或 超时"（AwaitAny）/ 玩家退出等所有结算存档 flush（链式编排）。
**选型**：单层异步/单点延迟 → 直接回调/定时器；出现"多层嵌套、多任务依赖、要统一取消/超时、要等集合"才上 Async 链。

---

## 关联机制

- `camera-view`：姿势 A 等待相机 Actor 生成的官方实装
- `ugc-workflow-ui/knowledge/dialog`：平台公告拉取（GetLatestAnnouncements）
- `audio`：音频异步加载 + Tick 手动 Resume
- `gamepart-access`：GamePart 就绪等待的候选方案
- `player-exit-chain`：Handler 职责链 + PF 前置强制顺序（本模式做链的编排）
