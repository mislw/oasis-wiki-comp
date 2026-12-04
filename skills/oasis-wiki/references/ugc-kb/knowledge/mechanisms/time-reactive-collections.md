---
source_type: skill-knowledge
module: ugc-gameplay/mechanism
title: 时间/响应式属性/惰性集合三件通用件（Timer / DependencyProperty / Linq）
---

# 时间 / 响应式属性 / 惰性集合

> 引用方：定时/倒计时/帧延迟（Timer）、数值变更驱动 UI 与行为（DependencyProperty）、UE 容器查询（Linq）。

## 1. Timer（有序时间表 + 二分插入 + 协程定时器）

**解决"无脑 InsertTimer"的坑**：

| 坑 | 解法 |
|---|---|
| 定时器一多每帧 O(n) 找最早到期 | **有序表 + 二分插入**（O(log n)），每帧只看表头 O(1) |
| 没到期的帧也遍历 | `NextCheckTime` 早退，未到期帧零开销 |
| 回调中增删定时器导致遍历错乱 | **判定与执行分离**：遍历只收集到期项，表变更攒到结束后统一处理；**回调放最后统一执行** |
| 回调抛异常崩掉 Tick | 回调统一 `xpcall` 兜底 |
| 取消定时器拿不到句柄 | `RemoveTimerByName/IsTimerExistByName` 按名增删；`RemoveTimer` 软删除（置 func=nil，遍历自然跳过） |
| "下一帧执行一次" | **负 timeOffset = 延迟 N 帧** |
| 协程式 sleep 再继续 | **协程定时器**：回调跑在 coroutine 里，`coroutine.yield(sec)` 把到期时间推后 sec |

## 2. DependencyProperty（响应式属性）

- `dp()` 取值 / `dp(v)` 赋值并广播 `ValueChangedDelegate(old, new)`——"数值变更驱动 UI/行为"的单值响应式容器。
- 变体：弱引用（对象销毁自动清）；`RecursivelyFromValue` 递归包装嵌套表；`Unwrap` 还原。
- **与声明式绑定（ui-declarative-binding.md）的配合**：逻辑层数值变化 → 广播变更 → 绑定层自动刷 UI。

## 3. Linq / Enumeration（惰性链式集合运算）

- Lua 迭代器惰性 LINQ：`Where/Select/Take/Skip/Except/Distinct/Concatenate/Max/Min/Accumulate`，**链式不落地中间表**。
- `Enumeration.FromEnumerable` 兼容 Lua table 与 UE 容器（Array/Map/Set）——处理 UE 容器查询替代手写循环。

## 4. 骨架（各一件最小示例）

```lua
-- Timer：延迟 2s 循环执行，按名取消
Timer.InsertTimer(2, fn, true)         -- 或协程版 Timer.Wait(sec) 内 yield
Timer.RemoveTimerByName("my_timer")

-- DependencyProperty：赋值即广播
local hp = dp(100)               -- 读
hp:ValueChangedDelegate:AddInstance(fn, nil)  -- 监听
hp(90)                     -- 写 → 广播 old=100,new=90

-- Linq：惰性链式过滤+映射
local result = Linq.Where(items, IsValid):Select(GetName):Take(10):ToList()
```

## 5. UGC 映射与选型

- **Timer**：UGC `UGCTimerUtility.CreateLuaTimer` 已覆盖常规定时；本模式的价值在于**大量定时器场景的有序表调度、按名管理、协程 sleep**——若 UGC 定时器数量多或要协程等待，参照本设计。
- **DependencyProperty**：UGC 无原生响应式容器时，作为"数值→UI/行为"驱动的轻量件（配合声明式绑定模式）。
- **Linq**：UGC 处理 UE 容器（数组/映射）查询的惰性链式封装——避免手写循环。
- 三者都是**纯 Lua 可复刻**（不依赖 C++），在 ugc/Common 无等价物时按本节实现。
