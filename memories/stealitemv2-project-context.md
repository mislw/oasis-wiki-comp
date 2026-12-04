---
name: stealitemv2-project-context
description: StealItemV2（偷鸡2/启灵）项目背景 — 项目负责人主导、与黄哥(Huangyingxin)共同开发，含仓库结构、核心系统地图
metadata:
  node_type: memory
  type: project
  originSessionId: 849e88b0-ea87-4f2f-8224-32e7f91d2fce
  modified: 2026-10-26T00:43:09.066Z
---

StealItemV2 = 「偷鸡2」，正式游戏名**【幻影偷鸡手：启灵】**，版本/提交前缀用【启灵】（仙侠换皮，关键词：御剑飞行、剑丸、灵俑、灵兽、仙值）。数值策划案是腾讯文档《幻影偷鸡手：启灵》数值文档V1（9 个页签：灵兽数值、轮回数值、中央区、商业化、开服活动-山海开阁庆典、共互区概率、参数与概率、异变数值、离线收益）。用户（项目负责人）主导，与**黄哥 = Huangyingxin**（3374942186@qq.com）共同开发；StealItemV2 目录提交统计：owner 104 次、Huangyingxin 90 次，其余为美术/地图（ShaoSheng、fugui、yeda）。

- 2026-08-25 由 Huangyingxin 从 StealItem（偷鸡1）复制而来，随后演化为启灵版本。
- 仓库根是 **UGCProjects 单体大仓**（不是 StealItemV2 自身）：`D:\WeGameApps\rail_apps\OasisEraEditor(2001776)\ShadowTrackerExtra\UGCProjects`，master 上混有【星穹】StarFleet、【赤壁】RedCliff、【御剑夺宝】(=Godbeast 目录，复用偷鸡2资源，另一个项目) 等提交，看 git log 必须按路径过滤。
- 提交前缀用【启灵】；`.mcp.json` 指向 UGCAskQ `http://127.0.0.1:12463/sse`。

核心系统（`Script/`）：
- `gamemode/Action_GameStart.lua` — 对局主循环：回型传送带刷光子鸡/灵兽，品质权重池、白鸡上限、灵俑自然刷新、异变（彩绘/青花/赤玉）抽选。
- `BrainItemManager.lua` — 物品配置、传送带路线移动（服务端推进+客户端插值）、品质/异变/启灵结果池、质量(重量)与偷取状态。
- `CentralSpiritManager.lua` — 中央灵兽事件：每 5 分钟 预告→显形→抢购（服务端校验 roundID+ItemID）→60 秒护送，护阵减破封概率，结算/退款/协作奖励；背负速度公式 `CalculateEscortMoveSpeed()`。
- `Blueprint/UGCPlayerController.lua`（6215 行）— 经济核心：金币/灵币/声望、买/偷/卖、摆放产币、仓库、熔炉合成、灵俑启灵、重生、存档标记、RPC 校验。
- `Blueprint/UGCGameState.lua` — 房屋/门/摆放点/排行榜/中央灵兽特效广播；`RebirthMgr.lua` 重生曲线；`UIManager.lua` UI 创建与缓存复用（ItemShop/UGCShop/DailyTasks/Rank/Warehouse/Rebirth/Privilege/图鉴 为 hide/reopen 缓存页）。
- `GameConfigs/GlobalConfig.lua`（1848 行）— 所有玩法/商业化数值与埋点 ID（TLogConfig 800900+ / 灰度 801000+）；`Common/TLogManager.lua` 埋点。
- DataTable 在 `Asset/Data/Table/`（BrainItem、Rebirth、Task、Privilege、travelspeed 等），UI 蓝图在 `Asset/UI/`，贴图在 `Asset/UIresources/`。

当前状态（2026-10-23 核对）：StealItemV2 最近提交 2026-10-14 黄哥（商城UI替换、质量→重量、图片压缩）；10 月用户主要在赤壁/星穹。当天编辑器自行批量重存了 391 个 uasset + UGCmap.umap + Thumbnail.png（.ugcproj 1.38.12.15918 → 15924），随后整批提交为 `023698995` 并推送；同日按数值文档校正灵兽模型/材质，提交 `b7c93952f` 并推送。1029/1051 未解决，`Table_Rebirth` 整表仍待重导。

2026-10-23 核对新版《我在山海当阁主》数值表：灵兽 56 行名称/秒产/买卖价、抽奖池/保底、异变概率、任务表门槛已对齐；但 Table_Rebirth 仍是旧 10% 经济（CostCoins 55/56、GetCoins 56/56、CoinMultiple 56/56、NeedStealTimes 54/56 不一致，槽位多为 27 而非 24），共护概率（当前 5 秒/8% 固定判定 vs 新表每秒概率）、离线收益、轮回砂材料、印记兑换尚未落地。在轮回表整表重导前不要先调离线/轮回材料/评级奖励，否则三套数值会打架。相关约定见 [[oasis-context-locations]]、[[user-luo-jiawei]]、[[git-workflow-rules]]、[[ugc-stealitemv2-spirit-model-audit]]、[[ugc-stealitemv2-move-speed]]。
