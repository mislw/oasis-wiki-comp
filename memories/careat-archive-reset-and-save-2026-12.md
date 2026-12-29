---
name: careat-archive-reset-and-save-2026-12
description: CarEat 清档与存档：清档要同时清服务端/组件缓存/客户端 UI；抽奖安装时序用动画锁+QueueTurretInstall+20 秒兜底；PlayerTitle 仍残留
metadata:
  node_type: memory
  type: project
  modified: 2026-12-29T01:34:12.858Z
  originSessionId: da78616e-f46d-42cc-a4ce-15bbc707ee40
---

# CarEat 清档与存档 / 抽奖安装时序（2026-12-22，Codex）

**清档遗漏（12-22 定位）**
- 现象：清档后战车等级、经验、攻击、生命、武装点已重置，但同 UID 的抽奖累计/今日次数仍为 70，50 条记录完全相同。
- 原因：清档只走了一处；`UGCModeArchiveSystem` 存档里其它子系统的数据没清，内存里的组件缓存和客户端 UI 也还在。
- 修法口径：清档要同时清 ①服务端存档字段 ②各组件内存缓存（抽奖累计/今日次数、库存等）③客户端 UI/本地缓存（`Client_ResetDrawHistory` 等）；只清玩家属性不够。
- 已知残留：`PlayerTitle` 没清（未修）。

**`VerifyGMReset` 报错**：`ArmedActivated` 字段错误；GM 重置流程会校验，加新存档字段时同步校验。

**抽奖后的自动安装时序（12-22 修）**
- 问题：十连演出还在播时服务端就把新炮塔自动装上，数值/面板提前变，和演出对不上；清档与抽奖并发时也会串。
- 方案：服务端 `Server_DrawTenth` 期间持动画锁，安装请求进队列；`UGCGameState.QueueTurretInstall` / `ReleaseTurretDrawInstall`，客户端演完由 `ServerRPC_FinishTurretDrawPresentation` 放锁后统一安装；加 20 秒兜底（客户端掉线/演出异常也能放锁）。
- 体验规则：获得炮塔时复用一键安装逻辑，有空位才自动装（`TurretInventory.InstallAll`）。

**存档相关**
- `PlayerArchive.lua` 统一存档入口（见 [[careat-drop-spawner-and-core-id-2026-12]]）。
- 抽奖累计/今日次数等跨局字段走 `UGCModeArchiveSystem`；`PIE 存档不跨局` 见 [[ugc-pie-and-cache]]。
- 12-22 割草爽感实测由外部脚本只读跑，不改存档，见 [[careat-satisfaction-playtest-2026-12-22]]。

相关：[[careat-turret-gacha-loop]]、[[careat-progress-2026-12-29]]
