---
name: redcliff-coop-chest-4-and-invite-ui
description: 赤壁合作挑战结算 4 格宝箱修复（配置4界面只有3）、四格像素对齐，以及邀请弹窗换 Common_Tip
metadata:
  node_type: memory
  type: project
  originSessionId: 05dc6594-666c-4af4-a3d1-81c87bdc0ed4
  modified: 2026-11-30T01:21:08.172Z
---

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
