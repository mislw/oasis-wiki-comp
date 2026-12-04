---
name: redcliff-telemetry-integration
description: 赤壁行为埋点（2026-12-01 换策划新表）：官方区间 [800800,801800]、647 事件按 +799 平移、TLogManager 双通道与挂点
metadata:
  node_type: memory
  type: project
  originSessionId: 095a7e90-e8dd-422a-97cc-3cbd97846360
  modified: 2026-12-01T10:39:00.764Z
---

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
