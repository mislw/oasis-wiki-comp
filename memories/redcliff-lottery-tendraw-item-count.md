---
name: redcliff-lottery-tendraw-item-count
description: 赤壁抽奖十连面板固定10张卡，掉落条数不足10会抛Lua异常导致整个结果面板不显示（2026-11-13 已修）
metadata:
  node_type: memory
  type: project
  originSessionId: 1799eb47-d052-4ac6-9104-d1bb9e31e82a
  modified: 2026-11-17T01:50:48.359Z
---

赤壁抽奖的十连结果面板 `UGC_NewSupply_TenDraw_UIBP` 固定有 10 张卡，`SetItemInfo` 用 1..10 去索引 `ItemInfoList`。而 `ItemList` 是服务端按掉落结果拼的：每次抽奖的 ItemList 可能是 0 条（空掉落）或多条（普通礼包展开），所以十连的条数不是 10——手机日志实测 17 次十连分别是 7/8/9/10/11/14/18 条，宝石奖池普遍只有 7~9 条。

条数 <10 时 `ItemInfoList[9]` 为 nil → 抛 `attempt to index a nil value` → `Client_DisplayTenDraw` 里后面的 `SetVisibility(Visible)` 被跳过 → **结果面板整块不出现**，玩家表现为“点了十连没有抽奖动画”，而且没有任何提示。条数 >10 时只显示前 10 个（礼包展开的部分看不到）。

**2026-11-13 后续**：件数不足的真正源头是宝石池 `UGCDropGroup` 组 1/2 用「概率」而不是「权重」配，导致十连可能只出 7~9 件。用户决定这块交策划把组 1/2 从概率改成权重（每次必出 1 件，十连自然 10 条），**两个 UIBP 的判空改动没有提交**（用户在 SourceTree 里丢弃了）。两件事要分清：「概率→权重」解决件数，Lua 判空解决"件数不足时面板整块不出现"，以后哪个池子再可能出 0~9 条，同样的黑屏还会复现。

**How to apply:** 抽奖/掉落类结果面板一律按 `ItemInfoList` 实际长度循环，不要按控件数量索引；面板不出现时先查客户端 LuaException（`Saved/Logs/RedCliff/Clientlog/LuaLog`），别只看 DS 日志——DS 日志里 RPC 一切正常。2026-11-13 已按此修好 TenDraw/OneDraw 两个 SetItemInfo（修复版未入库）。

相关：[[ugc-mobile-log-pull-mtp]]、[[redcliff-reddot-spec-2026-10]]
