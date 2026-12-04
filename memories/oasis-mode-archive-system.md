---
name: oasis-mode-archive-system
description: 全服存档 UGCModeArchiveSystem 官方灰度文档已沉淀到 oasis-wiki references/wiki，先读那里再写代码
metadata:
  node_type: memory
  type: reference
  originSessionId: 2c242584-dc22-4f31-8169-924e2c06d488
  modified: 2026-11-20T02:57:10.808Z
---

官方 1.39（1.39.13.16220）新增的全服存档，接口类为 `UGCModeArchiveSystem`（玩法维度数值存档，同一玩法所有 DS 局共享）。官方只给了一份《【对外版本】全服存档机制 - 灰度专用》docx（2026-11-20 收到），同步的官方 Wiki 还没有独立文章、`官方API参考手册.md` 也没有该类条目。

完整沉淀在 `~/.claude/skills/oasis-wiki/references/wiki/全服存档机制_UGCModeArchiveSystem.md`（手工维护，不参与 sync 刷新；SKILL.md Reference Layout 已登记）。涉及全服存档的问题先读这页，不要凭印象写接口。

要点：仅服务器调用、6 个 Async 接口必须被 AsyncRun/AwaitSafe/AwaitAll 消费否则不发包、只有 int/float 且类型永久不可逆、1000 key/玩法、约 5000 次/秒共享配额、`ExpireDays` 是唯一的赛季清零手段、PIE 走内存模拟不能验持久化。

来自 `【对外版本】全服存档机制 - 灰度专用.docx` SHA-256 `ddf58aa7…053fd4`。相关：[[oasis-context-locations]]、[[oasis-wiki-maintenance]]、[[careat-car-upgrade-recon-2026-11]]（CarEat 还缺存档底座）。
