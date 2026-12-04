---
source_type: knowledge
module: ugc-lua/raf-framework
title: UGCCommonDelegate（UGC通用委托）
source_path: 内置文档 ./delegate.md（源仓库 references 未随包提供）
---
# UGCCommonDelegate（UGC通用委托）

RAF 业务层统一使用 **UGCCommonDelegate（UGC通用委托）**。正文中的 Delegate 或“委托”是泛称；涉及具体类型时使用 `UGCCommonDelegate`、`UGCLuaDelegate` 和 `ULuaSingleDelegate`。

`UGCDelegateUtility` 是引擎暴露的全局创建入口，不要 require。

## 三类委托的关系

| 类型 | 定位 | 与 UGCCommonDelegate 的关系 |
|---|---|---|
| `UGCCommonDelegate` | RAF 面向业务层的通用委托，支持类型语义、回放、回调去重和 UE 转换 | 默认选择 |
| `UGCLuaDelegate` | 纯 Lua 的底层委托，提供基础订阅、解除和广播能力 | UGCCommonDelegate 内部封装一个 UGCLuaDelegate；只有明确需要底层行为时才直接创建 |
| `ULuaSingleDelegate` | 可传给 Unreal 接口的 UE 兼容单播委托 | 可独立创建，也可由 UGCCommonDelegate 建立桥接 |

UGCCommonDelegate 不是另外两类委托的别名。它在 UGCLuaDelegate 之上增加 RAF 业务语义，并可以通过 `UGCCommonDelegate:ToUEDelegate(Outer)` 与 ULuaSingleDelegate 协作。

## UGCCommonDelegate 类型

| 类型 | 行为 | 适用场景 |
|---|---|---|
| `EUGCCommonDelegateType.Normal` | 只通知广播时已经存在的订阅者，不保存历史参数 | 普通瞬时事件 |
| `EUGCCommonDelegateType.Sticky` | 每次广播都更新最后参数；后加入的订阅者立即收到最近一次广播 | 需要让晚订阅者立即获得最新结果的事件，如当前阶段或当前模式 |
| `EUGCCommonDelegateType.Latched` | 只接受第一次广播；后加入的订阅者收到第一次结果 | 只完成一次的初始化、加载或就绪信号 |

`UGCDelegateUtility.CreateCommonDelegate(Type?)` 未传 Type 时默认为 Normal。

## API 总览

### 全局库 UGCDelegateUtility

| API | 说明 |
|---|---|
| `UGCDelegateUtility.CreateCommonDelegate(Type?)` | 创建 UGCCommonDelegate |
| `UGCDelegateUtility.CreateLuaDelegate()` | 创建底层 UGCLuaDelegate |
| `UGCDelegateUtility.CopyLuaDelegate(LuaDelegate)` | 复制 UGCLuaDelegate 及其绑定 |
| `UGCDelegateUtility.CreateUEDelegate(Outer)` | 创建独立 ULuaSingleDelegate |
| `UGCDelegateUtility.DestroyUEDelegate(UEDelegate)` | 显式销毁独立创建的 ULuaSingleDelegate |

### UGCCommonDelegate 实例

| API | 说明 |
|---|---|
| `UGCCommonDelegate:Add(Callback, Owner?)` | 添加订阅；同一 Callback 函数引用去重 |
| `UGCCommonDelegate:Remove(Callback, Owner?)` | 使用相同 Callback 与 Owner 解除 |
| `UGCCommonDelegate:RemoveAll()` | 清空订阅 |
| `UGCCommonDelegate:Broadcast(...)` | 按委托类型广播 |
| `UGCCommonDelegate:ToUEDelegate(Outer)` | 创建或复用桥接用 ULuaSingleDelegate |
| `UGCCommonDelegate(...)` | 等价于 Broadcast |
| `#UGCCommonDelegate` | 返回当前绑定数量 |

## 创建、订阅和解除

```lua
-- Normal：只通知广播发生时已经存在的订阅者，不保存历史参数。
local normal = UGCDelegateUtility.CreateCommonDelegate(
  EUGCCommonDelegateType.Normal
)

local function onNormalModeChanged(currentMode)
  print("Normal:", currentMode)
end

normal:Broadcast("Login")
-- 无输出：广播发生时还没有订阅者，"Login" 也不会被保存。

normal:Add(onNormalModeChanged)
-- 无输出：Normal 在 Add 时不会回放之前的广播。

normal:Broadcast("Lobby")
-- 输出：Normal: Lobby

normal:Broadcast("Battle")
-- 输出：Normal: Battle

normal:Remove(onNormalModeChanged)
normal:Broadcast("Result")
-- 无输出：订阅已经解除。


-- Sticky：每次广播都会保存最新参数，新订阅者会立即收到最近一次结果。
local sticky = UGCDelegateUtility.CreateCommonDelegate(
  EUGCCommonDelegateType.Sticky
)

local stickyObserverA = {}
function stickyObserverA:OnCurrentMode(currentMode)
  print("Sticky A:", currentMode)
end

local stickyObserverB = {}
function stickyObserverB:OnCurrentMode(currentMode)
  print("Sticky B:", currentMode)
end

sticky:Broadcast("Lobby")
-- 无输出：当前没有订阅者；但 Sticky 已保存最新结果 "Lobby"。

sticky:Add(stickyObserverA.OnCurrentMode, stickyObserverA)
-- 立即输出：Sticky A: Lobby
-- 原因：A 在首次广播后加入，Add 时回放最近一次结果。

sticky:Broadcast("Battle")
-- 输出：Sticky A: Battle
-- 同时最新结果从 "Lobby" 更新为 "Battle"。

sticky:Add(stickyObserverB.OnCurrentMode, stickyObserverB)
-- 立即输出：Sticky B: Battle
-- 只向新加入的 B 回放；A 不会因为 B 加入而再次触发。

sticky:Broadcast("Result")
-- 输出：Sticky A: Result
-- 输出：Sticky B: Result
-- A、B 各触发一次；多个订阅者之间的先后顺序不应作为业务契约。


-- Latched：只接受第一次广播，并永久保存第一次结果。
local latched = UGCDelegateUtility.CreateCommonDelegate(
  EUGCCommonDelegateType.Latched
)

local latchedObserverA = {}
function latchedObserverA:OnReady(result)
  print("Latched A:", result)
end

local latchedObserverB = {}
function latchedObserverB:OnReady(result)
  print("Latched B:", result)
end

latched:Add(latchedObserverA.OnReady, latchedObserverA)
-- 无输出：Latched 尚未发生第一次广播。

latched:Broadcast("ConfigReady")
-- 输出：Latched A: ConfigReady
-- "ConfigReady" 成为永久保存的第一次结果。

latched:Broadcast("Ignored")
-- 无输出：第二次广播被忽略，保存的结果仍是 "ConfigReady"。

latched:Add(latchedObserverB.OnReady, latchedObserverB)
-- 立即输出：Latched B: ConfigReady
-- B 加入后收到第一次结果，而不是被忽略的 "Ignored"。

latched:Broadcast("IgnoredAgain")
-- 无输出：Latched 已经完成，后续广播都会被忽略。
```

传入 Owner 时，Owner 会作为回调第一个参数注入：

```lua
function LobbyModule:OnModeChanged(fromMode, toMode)
  print(fromMode, toMode)
end

self.ModeChanged:Add(self.OnModeChanged, self)
self.ModeChanged:Remove(self.OnModeChanged, self)
```

成员方法配合 Owner 时使用相同函数引用和相同 Owner 解除。闭包通常不再传 Owner，避免广播参数整体后移。

UGCCommonDelegate 对同一 Callback 函数引用去重。确实需要同一函数重复绑定时，可以使用 `UGCDelegateUtility.CreateLuaDelegate()` 创建不去重的底层 UGCLuaDelegate。

## 与 ULuaSingleDelegate 的互操作

`UGCDelegateUtility.CreateUEDelegate(Outer)` 创建独立 ULuaSingleDelegate。业务不再使用时，通过 `UGCDelegateUtility.DestroyUEDelegate(UEDelegate)` 显式销毁。

`UGCCommonDelegate:ToUEDelegate(Outer)` 从现有 UGCCommonDelegate 创建桥接用 ULuaSingleDelegate。该对象惰性创建并复用；UE 侧触发它时，会广播原 UGCCommonDelegate。Outer 必须是有效 UObject，并与实际使用生命周期一致。

ToUEDelegate 返回值由 UGCCommonDelegate 和绑定 UObject 的生命周期托管：

- UGCCommonDelegate 被垃圾回收时，关联的 ULuaSingleDelegate 会被销毁。
- 绑定的 UObject 销毁时，桥接委托也会随之失效或销毁。
- 不建议主动对 ToUEDelegate 返回值调用 `UGCDelegateUtility.DestroyUEDelegate`。
- 显式销毁接口主要用于 `UGCDelegateUtility.CreateUEDelegate(Outer)` 独立创建的委托。

## 生命周期建议

每个订阅都应有对应解除路径。平台或跨模块委托通常在 `Initialize` 或 `PostInitialize` 订阅，在 `PreFinalize` 或 `Finalize` 解除；客户端全局模块的必要清理放在 `Finalize`。

供多个全局模块订阅的 UGCCommonDelegate 应在模块加载时创建，避免依赖未定义的全局模块初始化顺序。
