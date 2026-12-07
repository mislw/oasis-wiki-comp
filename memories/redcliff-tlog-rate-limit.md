---
name: redcliff-tlog-rate-limit
description: RedCliff 埋点本地限流与关键事件补发：官方按接口调用次数限额，统一 90 次/分钟预算
metadata:
  node_type: memory
  type: project
  originSessionId: 4b33f366-a886-4d25-94c4-b35a7898c62d
  modified: 2026-12-07T03:31:34.373Z
---

官方埋点限额按**接口调用次数**算：每个玩法实例 100 次/分钟，超了静默丢弃（运行时日志原文 `100/100 calls`）。实测一次 `TLogManager:Report` 会调两个接口——`SendGameTlog` + `SendPgcGameTlog`（后者标了 deprecated，内部仍转发、官方照样计数），灰度玩家再加 `SendGreyTLog`，所以一次 Report 占 2~3 次调用。

**Why:** 按 Report 条数分配限流会超官方总额，压测里仍会被官方拒绝。
**How to apply:** `Script/Common/TLogManager.lua` 的 `RateLimitBudget = 90` 是**调用次数**预算（留 10 次余量），`SendNow` 按当前渠道一次扣 1~3 个；名额不足整条丢弃，不拆开发。主线结算、主公等级、各类升级（`KeyEventRanges`）进 `tbPending` 补发队列，5 秒试一次；`PendingExpireSec` 必须明显大于 60 秒窗口，否则事件刚好卡在窗口释放前过期，等于没补发。

实测：60 条连发 → 放行 45 条（90 次调用）、丢 15 条、官方 0 拒绝。自测脚本 `Script/utils/TLogTriggerTest.lua`，入口 `RunSampling` / `RunHumanLike` / `RunRateLimitBurst` / `RunPendingRetry`，结果看 DS 日志里的 `TLogManager:Report EventID` 与 `SendGameTlog] Success`。

坑：2026-12-01 加埋点时顺手删掉了 `CompleteStage` 里的 `local nCompletedWave = ...` 四行，结算一直报 nil、经验与结算 RPC 全跳过，12-07 由 7585df748 补回。动结算附近代码前先确认局部变量没被后面的代码引用。

相关 [[oasis-tlog-channel-rules]]、[[redcliff-comment-style]]。
