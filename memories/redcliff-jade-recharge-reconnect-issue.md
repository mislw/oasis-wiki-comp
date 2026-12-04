---
name: redcliff-jade-recharge-reconnect-issue
description: 商业化购买龙玉重连后显示 0 的问题，PIE 六轮复现不了，附 UseUGCCommodity2 实测行为
metadata:
  node_type: memory
  type: project
  originSessionId: e9a0019f-c337-4f60-815f-b2de7fd5feb0
  modified: 2026-11-25T03:02:34.773Z
---

2026-11-25 官方反馈【商业化】购买的龙玉不到账，给了 1.3GB 客户端日志（18ce8df7-…log）。

**线上现象**（日志数出来的）：7 笔 9000014（980 龙玉）购买，重连前 3 笔正常，17:19:07 `re_enter_game` 之后 4 笔每笔都是 UI 先闪 980、同一帧内后 6 次刷新读成 0，再不恢复；17:20:16 客户端拦"龙玉不足"。

**PIE 六轮实测（RedCliff，mobile，RemoteDS）全部正常**，复现不了：
- 正常 `AddVirtualItem(1001,980)` → 客户端 980
- `restartclient` 后加 980 → 1960，有 OnRep
- 直接调 `UGCGameState:OnBuyUGCCommodityResult(true,10001,1001,980,0,9000014)` 连买 3 笔（重连前 / 优雅重启后 / killclient 强杀重连后各一轮）→ DS 与客户端始终一致，每笔 +980 或首充 +1960
- PIE 里同样会出现"一次 OnRep 内第一个 UI 读到余额、后面 6 个读 0"，但 2 秒后自行恢复；线上不恢复

**实测到的 API 行为**（可用于以后排查）：
- `UseUGCCommodity2` 是异步的，DS 端调用约 11ms 后才回调 `UseUGCCommodityResultDelegate`；扣的是**商品存档**（日志 `SaveCommodityArchiveData ... Count=-980`），不是虚拟物品列表
- `GetItemNum` 与 `GetVirtualItemNum` 在客户端一致；DS 端 `GetVirtualItemNum(1001)` 不带 PC 参数会返回 0，要用 `GetItemNum(1001, pc)`

**PIE 测不出的原因**：PIE 的虚拟物品不跨局（新起 PIE 龙玉归 0），`restartclient` 是进程重启走 DS 内存同步；线上重连走平台存档。差异在平台存档这一层。

**已加保护（2026-11-25）**：`UGCGameState:CheckJadeRechargeGrant` —— 购买回调里记录购买前余额，发奖后 0.5 秒核对 `GetItemNum`，低于期望值就补发差额并打 `CheckJadeRechargeGrant Missing` 日志。窗口取 0.5 秒是为了短于玩家手动消费一次的耗时，避免把"花掉了"误判成"丢了"。PIE 验证：正常购买不误补；人为把余额清空后 0.45 秒补回 1960。

**日志在哪看**：DS 端 `CheckJadeRechargeGrant Missing` 只进 DS 日志，我们拿不到（要官方后台）。为了让日志可查，客户端 `ClientRPC_ShowCurrencyExchangeReward` 里加了 `[JadeRecharge] ClientReward` 和 `ClientRewardAfter`（1 秒后），进客户端日志，官方导出的客户端日志里搜 `[JadeRecharge]` 即可。PIE 实测输出 `OwnedAtReward=0` / `Owned=1960`，说明 RPC 到达瞬间客户端还没同步完，要等 1 秒那条才准。

**待办**：根因仍未确认，诊断日志（`OnAddVirtualItem` / `OnUseUGCCommodityResult`）还没加。相关：[[careat-exp-orb-drop-global-message]] 里热重载不生效的教训同样适用，改完要重起 PIE。
