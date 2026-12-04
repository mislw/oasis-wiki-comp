---
source_type: skill-knowledge
module: ugc-gameplay/mechanism
title: Lua OOP 基座 + 单例 Manager 骨架（LuaClass 惰性深拷贝 + Get() 惰性单例）
---

# Lua OOP 基座 + 单例 Manager 骨架

> 引用方：一切"纯 Lua 多实例对象 + 继承 + 类型判断 + 单例管理"的类骨架基座。
> ⚠️ UGC 已用 RAF 模块化范式（DataModule/ViewModel + Manager）承载状态与单例——**有 RAF 场景复用 RAF，本模式用于 RAF 之外需要"纯 Lua OOP 多实例"的业务**。

## 1. LuaClass 核心

`LuaClass(classname, super)` 把普通表变成可实例化/可继承/可类型判断的类：
- `New(...)` 实例化调 `ctor`；`super` 链（父类共享不拷贝）+ `IsChildOf("ClassName")` 多态判断；`__ctype` 区分 C++ 源类(1)/Lua 源类(2)。
- 分支 A：super 是函数/C++ 类 → `__create` 造原生对象 + 拷贝字段（装饰包装 C++ 对象）。
- 分支 B（纯 Lua）：核心是 **实例字段 lazy-clone**。

## 2. ⭐ lazy-clone（最大的设计价值）

`New` 的 `__index` 是**拦截函数**而非 `cls`：实例访问缺失字段时——函数/标量直接共享返回；**table 字段首次访问时 `clone(v)` 深拷贝到实例自身**（copy-on-write-on-first-access）。

**为什么必须**：metatable 继承是共享引用。直接共享 table 默认值，`a.Pool.x=1` 会污染 `b.Pool`（所有实例看到 x=1），甚至改写类默认值影响后续新实例。lazy-clone 用"首次读才拷"隔离实例可变状态，又避免 New 时全量深拷贝的浪费。

**SimpleLuaClass**（精简版）：`__index=class` 本身，**无 lazy-clone**——面向纯标量/方法字段的轻量场景，有可变 table 默认值时需自防共享坑。

## 3. 单例 Manager 骨架（Get() 惰性单例）

```lua
local MyManagerInstance = nil
local MyManager = LuaClass("MyManager", {
  DoSomething = function(self) return self end,
  Get = function()            -- 静态惰性单例
    if MyManagerInstance == nil then MyManagerInstance = MyManager.New() end
    return MyManagerInstance
  end,
})
function MyManager:ctor() self.Items = {}; self.Config = {} end -- 容器建表（lazy-clone 保证在实例自身）
_ENV.MyManager = MyManager
-- 使用：MyManager.Get():DoSomething()
```

## 4. UGC 映射与选型

- UGC 知识库中 `function LuaClass` 只在文档（cjbattle 教程），**未发现 ugc/Common 自带独立 LuaClass 实现**——UGC 主流是 RAF 模块化范式（模块实例字段禁存原型表，与 lazy-clone 防共享污染同一原则，但用模块隔离而非拷贝实现）。
- **值得引入 LuaClass**：有继承层次/多态需求、类上有可变 table 默认值且多实例（lazy-clone 价值最大）、要包装 C++ 对象做装饰。
- **不必引入**：轻量纯 Lua 单实例无继承（SimpleLuaClass 或手写 metatable）、UGC 已用 RAF 承载（避免两套并存）、热路径性能敏感（__index 函数拦截有开销）。
