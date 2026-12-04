---
source_type: knowledge
module: ugc-lua/raf-framework
title: Async：面向可读性的异步任务编排
source_path: 内置文档 ./async.md（源仓库 references 未随包提供）
---
# Async：面向可读性的异步任务编排

RAF 的异步能力分为上下两层：

- `UGCPromiseFuture` 是底层异步对象。它既保存任务结果，也能通过 `Prerequisite` / `AddPrerequisites` 建立依赖图，并配合 `Set`、`Then`、`Else`、`Resume`、`AutoResume` 等 API 完成任务编排。
- `Async` 是 `UGCPromiseFuture` 的上层封装。它没有替代 PromiseFuture，而是用接近同步流程的 `AsyncDefine` / `Await` 写法表达异步依赖，减少手工维护 Prerequisite 图和回调链带来的阅读成本。

简单依赖或需要精确控制底层任务时，可以直接使用 `UGCPromiseFuture`；包含多个顺序步骤、并发等待、超时和异常处理的业务流程，优先使用 Async。

## 1. UGCPromiseFuture 基础层

### 创建与依赖编排

```lua
local First = UGCAsyncUtility.CreatePromiseFuture()
local Second = UGCAsyncUtility.CreatePromiseFuture(First)

Second:AddPrerequisites(AnotherTask)
Second:Set(function()
  return BuildResult(First:Get(), AnotherTask:Get())
end)

First:Set(function()
  return LoadConfig()
end)

Second:AutoResume(nil, 0, 10)
```

`CreatePromiseFuture(Prerequisite, ...)` 可在创建时声明前置任务；`AddPrerequisites(...)` 可继续追加依赖。任务在前置条件满足后才会推进。该机制具备完整的任务编排能力，但复杂依赖图通常不如线性的 Async 写法直观。

### 常用实例 API

| API | 用途 |
|---|---|
| `UGCAsyncUtility.CreatePromiseFuture(Prerequisite, ...)` | 创建 PromiseFuture，并可附带前置任务 |
| `PF:AddPrerequisites(...)` | 追加前置任务 |
| `PF:Set(Function, ...)` | 设置任务执行函数及参数 |
| `PF:Yield()` | 在协程中等待该任务完成 |
| `PF:Get()` | 读取已完成任务的结果 |
| `PF:Then(Callback)` | 成功完成后的回调；Callback 接收已完成的 PF |
| `PF:Else(Callback)` | 取消或失败后的回调；Callback 接收该 PF |
| `PF:Resume()` | 手动推进任务 |
| `PF:AutoResume(WatchedObject, Interval, Timeout)` | 按帧或定时间隔自动推进任务 |
| `PF:Cancel()` | 取消任务 |

## 2. AsyncDefine 与返回值

`UGCAsyncUtility.AsyncDefine(Function)` 返回一个 `UGCAsyncFunction`。调用该 AsyncFunction 时，函数体不会立即完整执行，而是返回一个尚未驱动的标准 `UGCPromiseFuture`。

```lua
local LoadHero = UGCAsyncUtility.AsyncDefine(function(HeroID)
  local Config = UGCAsyncUtility.Await(LoadHeroConfig(HeroID))
  return Config
end)

local Task = LoadHero(1001)
UGCAsyncUtility.AsyncRun(Task, { Timeout = 10 })
```

这个返回值仍然可以按 `UGCPromiseFuture` 使用，例如调用 `Then`、`Else`、`Cancel`，或传给要求接收 PromiseFuture 的 API：

```lua
local Task = LoadHero(1001)

Task:Then(function(CompletedTask)
  self:ApplyConfig(CompletedTask:Get())
end)

SubmitPromiseFuture(Task)
UGCAsyncUtility.AsyncRun(Task)
```

未驱动的任务不会自行推进。顶层任务需要交给 `UGCAsyncUtility.AsyncRun`；被外层 AsyncFunction `Await` 的子任务则由外层流程驱动。

## 3. Async API 总览

| 分类 | API | 说明 |
|---|---|---|
| 定义与启动 | `UGCAsyncUtility.AsyncDefine(Function)` | 定义 AsyncFunction；调用后返回未驱动的 `UGCPromiseFuture` |
| | `UGCAsyncUtility.AsyncRun(PF, Opts)` | 驱动 PromiseFuture，并返回同一个 PF |
| | `UGCAsyncUtility.AsyncSelf()` | 获取当前 Async 上下文对应的 PF |
| | `UGCAsyncUtility.AsyncSleep(Seconds)` | 暂停指定秒数；小于等于 0 时让出一帧 |
| 等待 | `UGCAsyncUtility.Await(PF)` | 等待 PF；任务取消时抛出取消错误 |
| | `UGCAsyncUtility.AwaitSafe(PF)` | 安全等待，返回 `Ok` 和结果或错误 |
| | `UGCAsyncUtility.WaitFor(PF, Seconds)` | 带局部超时的等待 |
| | `UGCAsyncUtility.WaitForSafe(PF, Seconds)` | 带局部超时的安全等待 |
| 并发 | `UGCAsyncUtility.AwaitAll(PFs)` | 等待全部任务；任一失败则整体抛错 |
| | `UGCAsyncUtility.AwaitAllSettled(PFs)` | 等待全部任务沉淀，分别返回每项结果 |
| | `UGCAsyncUtility.AwaitAny(PFs)` | 返回最先完成的一项，并取消其余任务 |
| 适配 | `UGCAsyncUtility.AwaitFromEvent(Delegate)` | 将一次 Delegate 触发转换为 PF |
| | `UGCAsyncUtility.AwaitFromCallback(Function, ...)` | 将末参数为 callback 的 API 转换为 PF |
| 轮询 | `UGCAsyncUtility.AsyncIfThen(...)` | 条件成立时执行回调 |
| | `UGCAsyncUtility.AsyncIfThenElse(...)` | 条件成立执行 Then，超时或取消执行 Else |
| | `UGCAsyncUtility.AsyncCall(...)` | 轮询函数返回值，满足条件后执行回调 |

## 4. 顺序与并发任务

顺序流程直接使用多次 `Await`：

```lua
local InitializeBattle = UGCAsyncUtility.AsyncDefine(function()
  local Config = UGCAsyncUtility.Await(LoadBattleConfig())
  local Scene = UGCAsyncUtility.Await(LoadScene(Config.SceneID))
  UGCAsyncUtility.AsyncSleep(0)
  return Scene
end)

UGCAsyncUtility.AsyncRun(InitializeBattle(), { Timeout = 30 })
```

相互独立的任务使用并发等待：

```lua
local Results = UGCAsyncUtility.AwaitAll({
  LoadTexture("A"),
  LoadTexture("B"),
})

local Settled = UGCAsyncUtility.AwaitAllSettled({ TaskA, TaskB })
local Index, Value = UGCAsyncUtility.AwaitAny({ TaskA, TaskB })
```

`AwaitAll` 的结果按输入顺序排列；`AwaitAllSettled` 保留各任务的成功或失败状态；`AwaitAny` 会取消未胜出的任务，因此不要把仍需继续执行的任务放入该组合。

## 5. 超时、取消与错误

| 情况 | 表现 |
|---|---|
| PF 被取消 | `Await` 抛 `UGCAsyncUtility.AsyncErrorType.Cancelled` |
| `WaitFor` 超时 | 取消被等待任务并抛 `UGCAsyncUtility.AsyncErrorType.Timeout` |
| AsyncFunction 内业务异常 | 原始错误继续向外传播 |
| `AwaitAll` 中任一任务失败 | 抛出包含错误、任务索引和已收集结果的错误对象 |

不希望异常中断当前流程时，使用 Safe 版本：

```lua
local Ok, ResultOrError = UGCAsyncUtility.WaitForSafe(LoadHero(1001), 5)
if not Ok then
  if ResultOrError == UGCAsyncUtility.AsyncErrorType.Timeout then
    self:ShowTimeout()
  end
  return
end
```

`AsyncRun` 的 `Timeout` 是整个任务的总超时，`WaitFor` 的超时只作用于当前等待点，两者可以同时使用。

## 6. 事件与 callback 适配

```lua
local EventTask = UGCAsyncUtility.AwaitFromEvent(SomeDelegate)
local Result = UGCAsyncUtility.Await(EventTask)

local LoadTask = UGCAsyncUtility.AwaitFromCallback(LoadAssetWithCallback, AssetPath)
local Asset = UGCAsyncUtility.Await(LoadTask)
```

`AwaitFromEvent` 适合只等待下一次事件；触发后会移除对应监听。`AwaitFromCallback` 要求目标函数把 callback 作为最后一个参数。

## 7. 自动驱动参数与生命周期

`AsyncRun`、`AsyncIfThen`、`AsyncIfThenElse`、`AsyncCall` 使用 `Opts` table，主要字段如下：

| 字段 | 说明 |
|---|---|
| `Watched` | 关联的有效 UObject；对象失效后停止任务。不要传普通 Lua table |
| `Interval` | 推进间隔，`0` 表示每帧推进 |
| `Timeout` | 总超时，超时后取消任务 |

底层 `PF:AutoResume` 不接收 Opts table，而是使用 `PF:AutoResume(WatchedObject, Interval, Timeout)` 三个位置参数。模块应保存长生命周期任务的 PF，并在 `Finalize` 中主动 `Cancel()`。`Watched` 是对象失效时的安全网，不替代明确的模块清理。

## 8. 选择建议

- 单个任务或底层 API 需要 PromiseFuture：直接使用 `UGCPromiseFuture`。
- 已有依赖图且结构简单：可使用 Prerequisite 机制。
- 多步骤业务流程：用 `AsyncDefine` + `Await` 提升可读性。
- AsyncFunction 返回值需要交给 PromiseFuture API：直接传递其返回的 PF，无需转换。
- 顶层任务必须 `AsyncRun`；不要创建后丢弃未驱动 PF。
