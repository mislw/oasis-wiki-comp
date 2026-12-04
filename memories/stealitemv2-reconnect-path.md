---
name: stealitemv2-reconnect-path
description: 偷鸡2 重连（退出回大厅再进/杀进程重连）流程要点与测试入口
metadata:
  node_type: memory
  type: project
  originSessionId: d02922d2-cf7a-4149-8f85-38de4a0e3ff5
  modified: 2026-11-20T03:08:25.393Z
---

StealItemV2 里「玩家退出回大厅 → 再进同一局」走的是引擎重连：DS 侧重建新的 PlayerController（PC_2），`bFirstLoadData=false`，所以 `Action_PlayerLogin` 里的读档分支会**重跑一次**。

几个坑（2026-11-20 从 DS 日志 + wiki 确认）：

- `PlayerControllerRecovered`（静默重连回调和 `ClientPlayerControllerRecoveredDelegate`）**首进对局也会触发**，不能拿它判断是不是重连。真正的重连标记是 `PlayerState.isReconnected`（wiki id:270），重连保护建议同时绑 Reconnected + Recovered 两个委托。
- 重连时 Pawn 先于 `BaseBackpackComponent` 就绪，`AddItemV2` 会抛 `attempt to index a nil value (local 'Backpack')`；判断就绪用 `UGCBackpackSystemV2.GetBackpackComponentV2(Pawn) ~= nil`。
- 客户端崩溃/杀进程后 DS 会保留连接 300 秒（`Connection TIMED OUT, Elapsed=300`），期间玩家重进就能接回同一局。
- 玩家退出时 `UGCGameState:ClearPlayerData` 会把 `TeamID2PlayerKey[n]` 清 0，平台再把他分到 TeamID=3 之类的新队伍；想回原基地要自己记 `tbPlayerKey2TeamID`（已加）。

**测试方法**：编辑器菜单「打开UGC客户端管理器」（wiki id:20042），建两个客户端进同一局，对其中一个点【重启客户端】= 模拟杀进程重连；【终止客户端】= 模拟回大厅；还能配弱网参数。相关：[[ugc-mobile-log-decrypt]]、[[stealitemv2-project-context]]
