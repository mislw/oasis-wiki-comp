---
source_type: skill-knowledge
module: ugc-gameplay/mechanism
title: 玩家生命周期链 + 存档队列（Handler 职责链 + 异步存档——退出必存）
---

# 玩家生命周期链 + 存档队列

> 引用方：一切"玩家退出/结算必须保数据"的系统；存档写入的服务端权威组织。
> ⚠️ 与 `pawn-lifecycle.md`（玩家状态机：倒地/背人/复活/无敌）**不同层**——本文件管"退出链"（存档→结算→退出→销毁），那是"局内状态"；检索时勿混。
> 配套：`promise-future.md` §4（Async 层做链的编排）+ `archive.md`（存档数据结构/读取）。

## 1. Handler 组合模式（职责拆分 + 前置链串联）

把玩家整个生命周期拆成多个职责单一的 Handler，**每个 Handler 各持一个 PromiseFuture，Handler 间不直接调用，靠"前序 PF 作为后序前置"串接**。职责与顺序解耦——谁前谁后由挂接时的 `AddPrerequisites` 显式声明。

```
存档(计数归零) → 结算(发 ugc_result) → 退出(发 player_exit) → 销毁(发 player_destroy + RemovePlayer)
```

每个 Handler 通用形态：`GetPlayer()` 反向引用 / `Trigger()` 对外触发入口 / `GetXxxPromiseFuture()` 暴露给下游做前置 / `bXxx` 布尔幂等标志。PF 内部三步曲：① `while 输入==nil: Yield()` 自旋等输入 → ② `AddPrerequisites(上游PF)` → ③ `WaitForPrerequisites()` 等齐才干活。

**只从链尾触发**：整条链单一入口驱动（`Owner:DestroyAndExit()` 只 Trigger 尾段），顺序由链内前置关系保证。

## 2. 两条链

- **进入链**：`AddPlayer → OnPlayerAdded → OnPlayerPostLogin`（置 bHasLogin）。登录点是关键注册位——把"退出前必须保证的前置条件"（如存档强刷）在这里挂到结算前置上。
- **退出链**：存档 → 结算 → 退出 → 销毁，前置链强制串行。**存档是基石**：只要还有存档没回包（计数未归零），结算不可能发生。

## 3. 存档队列管理（异步 + 防抖 + 限速 + 不丢）

| 机制 | 做法 |
|---|---|
| 分块脏标记 | 按 `UID × ChunkIndex` 组织：单块失败不影响其他块 |
| O(1) 判重 | `TaskKey = UID_ChunkIndex` 哈希查重，同玩家同分块不重复入队 |
| 全局限速 | 每秒最多发 N 条（`SendRate`），超出留待下轮 |
| 每玩家冷却 | 同一玩家两次发送间隔 ≥ M 秒，防单玩家被打爆 |
| 失败重试 | 失败计数 + 最大重试；新数据更新时重置计数 |
| **退出强刷** | `ForceSavePlayerData(UID)`：遍历全部分块立即发送（忽略冷却）+ 剔除队列重复项 + 清冷却——全量兜底，不是只存队列增量 |

缝合点：登录时把 `ForceSavePlayerData` **注册为结算前置条件**——退出流程走到结算前必须全量 flush 存档，这就是"退出必存"的硬保证（存不完不准推进结算/退出/销毁）。

## 4. 通用骨架（占位命名，链的组装）

```lua
-- Owner 侧组装：按职责顺序创建 + 逐级把上游 PF 设下游前置
function Owner:ctor(...)
  self.StageA = StageHandler.New(self)  -- 存档
  self.StageB = StageHandler.New(self)  -- 结算
  self.StageC = StageHandler.New(self)  -- 退出
  self.StageD = StageHandler.New(self)  -- 销毁
  self.StageB.Prerequest = { self.StageA:GetPF() }
  self.StageC.Prerequest = { self.StageB:GetPF() }
  self.StageD.Prerequest = { self.StageC:GetPF() }
end
function Owner:DestroyAndExit()
  self.StageD:Trigger({ Reason = "exit" })  -- 只触发链尾，级联等待 A→B→C→D
end
```

新增"退出前要干的事" = 新增一个 Handler 接到链尾，不改既有逻辑。Handler 的 PF 三步曲见 promise-future.md §4。

## 5. UGC 映射 + 退出强存检查清单

UGC 对应物：玩家宿主 = `UGCPlayerController`/PlayerState；登录钩子 = PlayerState Init / 登录完成钩子；退出钩子 = 退出/移除钩子；存档读写 = archive.md。落地逐条核对：

1. **全量覆盖**：退出强存遍历全部分块，不是只存队列
2. **队列判重**：全量已发分块从发送队列剔除，防重复
3. **计数配对**：进队 +1 / 回包 -1，不配对 → "归零"永远等不到 → 退出卡死（要有超时兜底）
4. **退出链真的在等存档**：结算/退出 PF 必须把"计数归零"或"强存"设前置
5. **幂等标志**：每阶段 bDone 防重复触发
6. **取消传播**：上游取消 → 下游 CancelAll 级联
7. **退出时冷却失效**：ForceSave 必须忽略冷却直接发
8. **失败重试不阻塞退出**：退出强存走 immediately 路径

## 6. 适用场景

多步结算（先收齐数据再发包）、跨模块退出清理（先存后结算、先结算再通知、最后销毁移除）、依赖后台异步回包的流程、可插拔生命周期扩展。**无严格顺序、无异步等待的简单流程不适用**（引入 PromiseFuture 反增复杂度）。
