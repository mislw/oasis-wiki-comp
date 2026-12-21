---
name: redcliff-telemetry
description: 90 次/分预算 + 补发队列；12-01 换新表 647 事件 +799 平移进 800800–801446、商城顺延
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：redcliff-tlog-rate-limit

官方埋点限额按**接口调用次数**算：每个玩法实例 100 次/分钟，超了静默丢弃（运行时日志原文 `100/100 calls`）。实测一次 `TLogManager:Report` 会调两个接口——`SendGameTlog` + `SendPgcGameTlog`（后者标了 deprecated，内部仍转发、官方照样计数），灰度玩家再加 `SendGreyTLog`，所以一次 Report 占 2~3 次调用。

**Why:** 按 Report 条数分配限流会超官方总额，压测里仍会被官方拒绝。
**How to apply:** `Script/Common/TLogManager.lua` 的 `RateLimitBudget = 90` 是**调用次数**预算（留 10 次余量），`SendNow` 按当前渠道一次扣 1~3 个；名额不足整条丢弃，不拆开发。主线结算、主公等级、各类升级（`KeyEventRanges`）进 `tbPending` 补发队列，5 秒试一次；`PendingExpireSec` 必须明显大于 60 秒窗口，否则事件刚好卡在窗口释放前过期，等于没补发。

实测：60 条连发 → 放行 45 条（90 次调用）、丢 15 条、官方 0 拒绝。自测脚本 `Script/utils/TLogTriggerTest.lua`，入口 `RunSampling` / `RunHumanLike` / `RunRateLimitBurst` / `RunPendingRetry`，结果看 DS 日志里的 `TLogManager:Report EventID` 与 `SendGameTlog] Success`。

坑：2026-12-01 加埋点时顺手删掉了 `CompleteStage` 里的 `local nCompletedWave = ...` 四行，结算一直报 nil、经验与结算 RPC 全跳过，12-07 由 7585df748 补回。动结算附近代码前先确认局部变量没被后面的代码引用。

相关 [[oasis-tlog-channel-rules]]、[[redcliff-comment-style]]。

---

## 附录：redcliff-telemetry-integration

2026-10-28 首次接入（`d955a284e`），2026-12-01 按策划新埋点表 `数据埋点(1).xlsx` 全面换号重挂。

- 官方 ID 区间：自定义 TLog `[800800, 801800]`；801801–802800 是货币 TLog、802801–804800 是物品流转 TLog，有强制字段不能挪用。原表 800001–800647 超界，整体 **+799** 平移成 800800–801446（647 条，连续无空洞）。
- `TLogConfig` 用 Base + 偏移："一个维度一个 ID"（逐关/逐级各一个），批量事件由 `TLogManager` 的 `Get*EventID` 算，超界返回 nil 不上报。主线通关 800806+49、失败 800856+394（按第1关5波/第2关6波/其余8波累计）、主公等级 801251+49、装备 801301+5、主城等级 801312+14、合作通关 801329+11、合作失败 801342+95、英雄 801443–801445、无伤害判负 801446。
- 策划新表没包含商城，旧商城事件（原 801080 / 801100–801124）顺延到 **801447–801472**（`ShopBuy` + `ShopGreyEvent[9000000..9000024]`），是否保留待策划确认。
- 口径：失败只统计主城被摧毁（`CompleteStage` 第三参数 `szFailReason` 区分 `MainCityDestroyed` / `NoDamage` / `PlayerLeave` / `Offline`）；2 分钟无伤害判负走独立 ID 801446，不算失败；合作掉线、主动离开同样不计失败。
- UI 旧事件（HeroOpen/KingOpen/TutorialBookPrev/Next）、进入关卡、开波、局内合成的埋点已删除；客户端上报仍需进 `TLogConfig.ClientReportWhitelist` 并挂在 `ServerRPC_ReportClientTLog`。
- 官方限流：每个玩法实例、每个上报接口每分钟最多 100 次，超出**静默丢弃**（官方 wiki 进阶内容.md:1765）。`TLogManager:ConsumeQuota` 按 90 次/分钟滑动窗口本地限流，三个接口分开计数，丢弃数每分钟汇总打印一次；拿不到 `GetServerTimeSec` 时不限流，避免全丢。CustomData 超 512 字节自动截断、`|` 会被后台换成空格。
- 自测：`Script/utils/TLogBatchTest.lua` + GM 面板「1.基础数据」→「埋点全量自测」，先 CheckMapping 校验 647 个 ID 连续无重复，再按 84 次/分钟（每 5 秒 7 条）全部上报，约 7 分 42 秒。只能验通道和 ID，验不了真实触发点。
- 未验证：本轮改动只做了 luaparser 语法检查，没跑 PIE；SendGreyTLog 仍需灰度环境复验。见 [[ugc-pie-verification-pitfalls]]。

**Why:** 埋点 ID、偏移算法和挂点分散在 GlobalConfig/TLogManager/多个玩法文件，查数据缺失或加新事件都先看这里。
**How to apply:** 新事件在 `TLogConfig` 续号（上限 801800，商城段 801447–801472 别复用），服务端 `TLogManager:Report`，UI 事件 `ReportFromClient` + 白名单。
