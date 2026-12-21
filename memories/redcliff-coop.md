---
name: redcliff-coop
description: 合作波次奖励掉落组（DropGroupID/DropItemsByGroup）；4 格宝箱与邀请弹窗；合作不做历战强化；十连固定 10 张卡（条数不足抛异常）
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：redcliff-coop-wave-reward-dropgroup

2026-11-05/06 修赤壁合作挑战波次奖励「发了但为空」。

**根因**：`CoopStageWaveReward` 表里那一列原本叫 `DropID`，而代码/掉落组表用的是 `UGCDropGroup.DropGroupID`，引用对不上；发奖调的是旧接口 `DropItems(7)`，返回 0 种 → 空发。修正为：列名改 `DropGroupID`，发奖改 `DropItemsByGroup(groupID)`。

**对表口径（已核对）**
- `UGCDropGroup` 字段：`DropGroupID` / `Description` / `Type`（0=概率，1=权重）/ `DropGroupItemInfo`（数组，每条 `{DropID, Parameter}`）；条目里的 `DropID` 本来就该指向 `UGCDrop`，不用改。
- 合作挑战 12 层对应行 7~18，每行权重 70/30：`2001@70 + 3001~3012@30`。
- 链路：`CoopStageWaveReward.DropGroupID → UGCDropGroup.DropGroupID → DropGroupItemInfo.DropID → UGCDrop`。

**验证（PIE）**：`CoopChallengeManager:Init` 加载 60 条波次奖励 / 45 drops / 18 组；`group7` 解析 type=1、entries=2；`DropItemsByGroup(7)` 2000 次抽样 70.2% 宝石池 / 29.8% 非宝石池；`BuildWaveReward` 正常出奖，`DropItems(7)` 返回 0 证实旧接口是空发根源。**未覆盖**：完整进对局走到结算看实际到账与界面概率格子。

相关：[[coop-no-rogue-kill-enhance]]。

---

## 附录：redcliff-coop-chest-4-and-invite-ui

2026-11-25 修赤壁合作挑战结算「倒计时走完点箱子没反应」。

**根因**：服务端配置 4 个箱子、从 1~4 随机抽；客户端界面只有 3 格。抽到第 4 个时 `OnChestRewardGranted(4)` 访问不存在的 `Button_Chest_4` / `Image_Chest_4`，Lua 报错；同一刻服务端已把 `nCoopChestStageID` 清 0 同步下来，之后客户端点任何箱子都静默 return，看起来就是卡死。

**修复**：
- `Script/UI/CoopChallenge/CoopSettlement.lua`：补 `Button_Chest_4` / `Icon_Chest_4` / `Image_Chest_4` / `TextBlock_ChestOwner_4` 等字段，`nChestSlotCount` 3→4。
- `Asset/UI/CoopChallenge/CoopSettlement.uasset`：加第 4 格控件。
- PIE 双人验证：两人各 `ChestCount=4`，各自开格成功，反向同步能看到队友开了哪格。

**四格对齐（照截图算像素，不靠目测）**：`Icon_Item_Chest_1~4` 槽位 `Pos=(0,-2)`；`Image_Chest_1~4` `RenderTranslation=(5,-9)`；开箱人名字锚点改底边 `(0,1)-(1,1)`、偏移 `(4,2,4,24)` 挪到格子外。方法：Pillow 找格子和内容的包围盒中心，跑「改→编译保存 WBP→重启 PIE→结算截图→量像素」闭环。

**邀请弹窗**：`UGCUIManager.UIList.CoopInvitation` 从 `MessageBox.MessageBox_C` 换成 `Common_Tip.Common_Tip_C`（和退出房间、体力提示同模板），删掉之前右侧小卡片那套改造。代价：全屏遮罩，点外面等于拒绝；通用框没有右上角 X。邀请 60 秒时限，服务端过期作废。

**遗留**：
- 宝箱发奖成功后没有 `SaveArchiveData()`（首通奖励那条路径有），极端情况下可能没落盘。
- 点已被队友开走的箱子，服务端拒绝后客户端要等 3 秒超时才解锁重选（`nChestPendingTimeout=3`）。
- 手动验箱时临时把 `CoopChestAutoOpenTime` 从 10 改成 60，客户端文案仍按 10 秒跑，会显示「宝箱开启中」卡住；记得改回 10。

相关 [[redcliff-coop-wave-reward-dropgroup]]、[[coop-no-rogue-kill-enhance]]、[[ugc-ui-resource-placement]]。

---

## 附录：coop-no-rogue-kill-enhance

2026-10-20 用户明确决定：合作挑战的关卡不需要历战强化，已清理：

- `Struct_CoopStage` 与 `CoopStage` 表删除 `KillPercentTarget` 列（原 12 层均填 `3|6|8`）。
- `CoopChallengeManager:ParseStageConfig` 不再解析 `tbKillPercentTarget`。
- `UGCGameMode:StartCoopStage` 不再算击杀节点，成员 `tbKillMonsterCountTarget` 置空；`OnCoopMonsterKilled` 不再触发 `NormalRogueStrengthen`。
- `Stage_MainUI:SetStageID` 在合作战斗内折叠 `Avatar_Enhance_Container`（历战强化 UI 条目）。
- 主线单人 `Struct_Stage` / `Stage` 表的 `KillPercentTarget` 与历战强化逻辑保持不变。

**Why:** 合作模式与主线的关卡表是分开的，容易误把主线历战配置当成合作残留重新加回去。

**How to apply:** 后续改合作关卡或战斗流程时，不要再引入 KillPercentTarget/历战节点；合作内的强化卡只能来自宝箱等既有来源。相关：[[ugc-editor-cache-and-refresh]]、[[ugc-custom-datatable-creation]]。

---

## 附录：redcliff-lottery-tendraw-item-count

赤壁抽奖的十连结果面板 `UGC_NewSupply_TenDraw_UIBP` 固定有 10 张卡，`SetItemInfo` 用 1..10 去索引 `ItemInfoList`。而 `ItemList` 是服务端按掉落结果拼的：每次抽奖的 ItemList 可能是 0 条（空掉落）或多条（普通礼包展开），所以十连的条数不是 10——手机日志实测 17 次十连分别是 7/8/9/10/11/14/18 条，宝石奖池普遍只有 7~9 条。

条数 <10 时 `ItemInfoList[9]` 为 nil → 抛 `attempt to index a nil value` → `Client_DisplayTenDraw` 里后面的 `SetVisibility(Visible)` 被跳过 → **结果面板整块不出现**，玩家表现为“点了十连没有抽奖动画”，而且没有任何提示。条数 >10 时只显示前 10 个（礼包展开的部分看不到）。

**2026-11-13 后续**：件数不足的真正源头是宝石池 `UGCDropGroup` 组 1/2 用「概率」而不是「权重」配，导致十连可能只出 7~9 件。用户决定这块交策划把组 1/2 从概率改成权重（每次必出 1 件，十连自然 10 条），**两个 UIBP 的判空改动没有提交**（用户在 SourceTree 里丢弃了）。两件事要分清：「概率→权重」解决件数，Lua 判空解决"件数不足时面板整块不出现"，以后哪个池子再可能出 0~9 条，同样的黑屏还会复现。

**How to apply:** 抽奖/掉落类结果面板一律按 `ItemInfoList` 实际长度循环，不要按控件数量索引；面板不出现时先查客户端 LuaException（`Saved/Logs/RedCliff/Clientlog/LuaLog`），别只看 DS 日志——DS 日志里 RPC 一切正常。2026-11-13 已按此修好 TenDraw/OneDraw 两个 SetItemInfo（修复版未入库）。

相关：[[ugc-mobile-log-pull-mtp]]、[[redcliff-reddot-spec-2026-10]]
