---
name: pie-player-archive-no-persist
description: PIE 下玩家存档 SavePlayerArchiveData 不跨 PIE 重启保留；测登录补算要改内存存档后直接重跑 InitControllerInfo
metadata:
  node_type: memory
  type: reference
  originSessionId: ee1b53bf-5878-4cdb-8b1d-a2aee34c879f
  modified: 2026-11-03T04:34:58.608Z
---

2026-11-03 实测：在 PIE 里用 `UGCPlayerStateSystem.SavePlayerArchiveData(UID, data)` 改存档（如 nRebirthCount/nTravelSpeedMultiple），退出 PIE 再启动，重新登录读到仍是旧值（轮回 0）——**PIE 的玩家存档不跨 PIE 进程保留**（退出时的自动保存会覆盖手工写入，且新局可能重置）。给 PIE 账号造"老档"数据再重登验证的路线走不通。

**How to apply:** 要验证走读档逻辑（如 UGCPlayerController:InitControllerInfo）时，在运行中的 DS 上：①直接改 `UGCPlayerStateSystem.GetPlayerArchiveData(uid)` 返回表里的字段并 Save；②同步改 PC 上的运行时字段；③直接调用 `pc:InitControllerInfo()` 重跑真实登录路径，看日志断言。实测这样能触发 `InitControllerInfo fix nTravelSpeedMultiple[0] -> [0.05] RebirthCount[10]` 并正确回填。

相关 [[ugc-stealitemv2-move-speed]]、[[ugc-editor-cache-and-refresh]]。
