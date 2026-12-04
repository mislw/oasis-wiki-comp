---
name: stealitemv2-central-spirit-purchase
description: 共护区购买已改为商道同款入口（Server_RequestBuyBrain 统一分流）；注意 d4dc668aa 里的 10s/300/跳过显形是测试临时值，仍在 HEAD，交付前需恢复 1.5 秒口径（2026-11-09 暂缓处理）
metadata:
  node_type: memory
  type: project
  originSessionId: 0cdf3ad8-a62d-4067-ac1a-c3577f859761
  modified: 2026-11-09T08:17:29.300Z
---

2026-10-29 起，镇灵台（中央共护）购买点击与商道统一：客户端 `MainUI:Button_Brain_OnPressed` 的 CanBuy/CanBuyHigher 合并成同一分支，统一发 `Server_RequestBuyBrain`；服务端在该 RPC 里识别 `CurBrainItem.bIsCentralSpirit` 后分流到 `CentralSpiritManager:RequestPurchase`（轮次/价格/空位/金币校验不变，成交后照旧走护送+镇灵阵）。**购买窗口保持策划口径 1.5 秒**（`CentralSpiritPurchaseTime`，GlobalConfig），超时未售出按原逻辑收场。旧入口 `Server_RequestBuyCentralSpirit` 保留未删，客户端已不再调用。

历史背景：商道 `8d66c8a6d` 那次"帧率/位置不同步"修复只改了灵兽移动插值（`BrainItemManager:UpdateClientBrainMove`），从未涉及中央购买链路；共护购买此前最后一次功能改动是 `8347fde65`（9-28 加 ItemID/CurBrainItem 校验）。10-27 日志实证：1.5 秒窗口下 3 轮手动竞购 6 次点击被拒（2 次金币不足、4 次"本轮购买已经结束"），因为点击 RPC 到达时窗口已关——窗口内点击本身是可用的。

策划口径：正文写"破裂结束开放 1.5 秒持续交互"；数值表把整组共护参数标注为"旧参数，停用"且未给新窗口值，最终仍按 1.5 秒实现（用户 2026-10-29 拍板）。

**Why:** 用户认定共护购买应复用商道那条稳定链路，窗口按策划 1.5 秒。
**How to apply:** 若再有人反馈共护买不了，先确认点击是否落在 1.5 秒窗口内（`tbCentralSpiritInfo.szState == Purchase`）且 `CurBrainItem == ActiveSpirit`；窗口时长改 `CentralSpiritPurchaseTime`。相关：[[ugc-stealitemv2-move-speed]]。

已验证（2026-10-29 PIE）：客户端真实点击路径 `MainUI.szBrainState=CanBuyHigher → Button_Brain_OnPressed → Server_RequestBuyBrain → CutCoins → StartEscort` 全链路通过（验证时窗口为 10 秒，代码路径与 1.5 秒完全一致，仅计时器数值不同）。PIE 启动曾被 `Screenshots/tutorial/` 里数字开头的 png 卡住（"must begin with an alphabetic character"），已改名加 `t` 前缀解决。

**2026-11-09 补录提醒**：11-02 共护购买重做提交 `d4dc668aa` 把 `CentralSpiritPurchaseTime` 临时改为 10 秒、`CentralSpiritInteractRadius=300`，并跳过 3 秒显形（StartManifest 末尾直接 StartPurchase）。**这些测试临时值目前仍在 HEAD**，与本文 1.5 秒策划口径冲突，交付前需恢复。2026-11-09 曾按要求恢复过一次，随后用户指示先改回、后续再处理，当前维持原状。详见 `~/.codex/oasis-project-cache/StealItemV2-cde98a3b2ab9/features/20261109-075630-共护购买交互统一与测试临时值风险（补录）.md`。