---
id: event-system
title: 事件系统（UGCGenericMessageSystem 机制与避坑）
tags: [event, message, UGCGenericMessageSystem, Broadcast, Listen, death, damage, lua]
uses_workflows: [lua, blueprint]
difficulty: medium
---

# 事件系统（UGCGenericMessageSystem）

> UGC 的统一端内解耦入口是 `UGCGenericMessageSystem`，包含 **2 套正式的 GMP 全局和对象消息 API**，专门用于同进程同端内的模块通信。
> ⚠️ **禁止跨网**：本系统不支持 Client ↔ DS 的网络跨网通信，网络交互请严格走标准的 Actor RPC 或属性复制。

---

## 1. 核心 API 与宿主约束

底层 C++ 事件分发器（GMP）要求监听宿主必须是货真价实的 C++ 对象：
* 传入的 `WorldContext`（第一参）与 `Listener`（第三参）**必须是有效的 C++ `UObject*` 实例**（如 GameState、Pawn、PlayerController 绑定的 Lua 脚本 `self`）。
* **严禁将纯 Lua Table 模块直接作为 `Listener` 传入**，否则在 C++ 层进行解引用时会发生致命的空指针解引用崩溃（Null Pointer Dereference）。
* **最佳实践**：纯 Lua 业务 Table 应当由绑定了 Actor 的脚本作为代理 Listener 监听事件，并在匿名函数闭包中分发，以保护内存生命周期安全。

| 类型 | 监听 API | 广播 API | 适用场景 | 核心宿主 |
|------|----------|----------|----------|----------|
| **全局消息** | `ListenGlobalMessage` | `BroadcastUserDefinedGlobalMessage` | 同端内任意两个无关系统间的广播解耦 | **C++ `UObject*`** |
| **对象消息** | `ListenObjectMessage` | `BroadcastUserDefinedObjectMessage` | 精确关心某个特定实例（如特定怪物死亡/特定道具变化）的事件 | **Listened UObject & Listener** |

---

## 2. 核心避坑：回调函数参数映射规则 🚨

虚幻底层派发事件时，执行的真实调用结构为：`info.callback(info.listener, ...varargs)`。
根据你的回调定义是 **冒号 `:`** 还是 **点号 `.`**，参数的映射有着本质性的对齐区别，这是最容易写崩代码的地方：

### 2.1 冒号方法定义 `MyActor:OnEvent`（最推荐，最安全）
使用冒号定义时，Lua 自动将第一个入参 `info.listener` 隐式绑定给 `self`。
* **参数结构**：`self` 是隐式监听者本身，**显式声明的第一个参数，即为事件广播的第一个自定义参数**。
* **回调定义**：
 ```lua
 -- 广播：BroadcastUserDefinedGlobalMessage("MyGame.Event.RoundStart", roundIndex, totalWaves)
 -- 注册：ListenGlobalMessage(self, "MyGame.Event.RoundStart", self, self.OnRoundStart)
 
 -- 正确 ✅ (roundIndex 对应第一个广播参数)
 function MyUI:OnRoundStart(roundIndex, totalWaves)
   self:ShowRoundInfo(roundIndex, totalWaves) -- self 是 MyUI 实例本身
 end

 -- 错误 ❌ (会把事件的第一个参数映射给冗余的 self_，导致业务变量错位和 nil 报错)
 function MyUI:OnRoundStart(self_, roundIndex, totalWaves)
   -- 此时：self 才是 UI，self_ 变成了数字 roundIndex！
 end
 ```

### 2.2 🚫 严禁使用 Lambda（匿名闭包）函数作为回调
在整个项目规范中，**严禁在注册事件监听时使用匿名 Lambda 函数**（例如 `function(...) ... end`）。
* **原因**：匿名函数在每次调用或热重载时都会在 Lua 堆中重新分配闭包内存，导致 GC 压力倍增；更严重的是，匿名函数使得 `UnListenMessage` 无法通过函数引用精确注销，极易导致 UObject 无法释放，产生严重的**内存泄漏与事件悬挂**。
* **重构方案**：必须一律声明为类/实例的冒号 `OnXXXX` 成员方法，进行绑定：
 ```lua
 -- 错误 ❌ (使用了 Lambda 匿名闭包，产生内存垃圾且无法按引用注销)
 ListenGlobalMessage(self, "MyGame.Event.PawnDefeat", self, function(_, VictimKey, InstigatorKey)
   self:OnPawnDefeat(VictimKey, InstigatorKey)
 end)

 -- 正确 ✅ (使用干净的成员函数代理分发，0 堆开销，完全对称安全反注销)
 ListenGlobalMessage(self, "MyGame.Event.PawnDefeat", self, self.OnPawnDefeatDelegate)

 function UGCGameState:OnPawnDefeatDelegate(VictimKey, InstigatorKey)
   self:OnPawnDefeat(VictimKey, InstigatorKey)
 end
 ```

---

## 3. 全局消息（GMP Global）实战

### 3.1 监听引擎内置事件
内置事件由引擎在 Server 侧发出。
```lua
function UGCGameState:ReceiveBeginPlay()
  UGCGameState.SuperClass.ReceiveBeginPlay(self)
  
  if self:HasAuthority() then
    -- 监听怪物在 Server 被击杀：回调 callback(self, VictimPawn, KillerController)
    UGCGenericMessageSystem.ListenGlobalMessage(
      self,
      UGCGenericMessageSystem.Messages.UGC.MobPawn.PostBeKilled,
      self,
      self.OnMonsterKilled
    )
  end
end

-- 冒号定义：self 隐式接收 GameState 实例本身
function UGCGameState:OnMonsterKilled(VictimPawn, KillerController)
  if UE.IsValid(VictimPawn) then
    print("Monster killed: " .. VictimPawn:GetName())
  end
end

function UGCGameState:ReceiveEndPlay()
  pcall(function()
    if self:HasAuthority() then
      UGCGenericMessageSystem.UnListenMessage(self, UGCGenericMessageSystem.Messages.UGC.MobPawn.PostBeKilled)
    end
  end)
  UGCGameState.SuperClass.ReceiveEndPlay(self)
end
```

### 3.2 广播自定义全局事件
必须通过 `RegisterUserDefinedMessage` 预注册，广播时**无需传入 `self` 占位，其为纯静态函数**：
```lua
-- 1) 初始化时进行预注册
local EventName = "MyGame.Economy.CoinsChanged"
UGCGenericMessageSystem.RegisterUserDefinedMessage(EventName)

-- 2) 在需要的地方进行静态广播（禁止传入 self 作为第一参数！）
-- 正确 ✅
UGCGenericMessageSystem.BroadcastUserDefinedGlobalMessage("MyGame.Economy.CoinsChanged", self.PlayerCoins)

-- 错误 ❌ (会导致 self 被错当成 Message 名字来解析)
UGCGenericMessageSystem.BroadcastUserDefinedGlobalMessage(self, "MyGame.Economy.CoinsChanged", self.PlayerCoins)
```

---

## 4. 对象消息（GMP Object）

仅在关心的特定对象（Listened Object）发出该事件时才触发回调，性能优于全局过滤：
```lua
-- 1) 客户端/服务端：监听特定怪物的状态改变
UGCGenericMessageSystem.ListenObjectMessage(
  TargetMonsterPawn,
  UGCGenericMessageSystem.Messages.UGC.MobPawn.StateChange,
  self,
  self.OnTargetMonsterStateChanged
)

-- 冒号定义：self 隐式接收 Listener 实例，第一个显式参数接收 State 变参
function MySystem:OnTargetMonsterStateChanged(NewState, OldState)
  print("My target monster changed state to: " .. tostring(NewState))
end

-- 2) 解绑
UGCGenericMessageSystem.UnListenMessage(self, UGCGenericMessageSystem.Messages.UGC.MobPawn.StateChange)
```
