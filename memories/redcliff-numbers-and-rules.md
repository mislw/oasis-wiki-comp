---
name: redcliff-numbers-and-rules
description: 体力双上限 9999/100；每日特惠定价待确认；顶部按钮图标是烘焙贴图；MOBA 相机重 Possess 掉回 Pawn；手机端签到不可用
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：redcliff-energy-two-caps

GlobalConfig.lua 里体力拆成两个上限（2026-10-30 罗确认口径后实现）：

- `LimitPlayerEnergy = 9999`：存量上限。粮仓领取/购买把体力提到这里，超出部分删除（领取前客户端弹确认框）。
- `RecoverEnergyLimit = 100`：日常自然恢复上限。体力低于 100 时按 `RecoverEnergyInterval/PerTime` 恢复；领取/购买使其超过 100 后停止恢复。
- 主界面体力显示是 **当前体力/RecoverEnergyLimit**（罗 2026-10-30 确认口径）：如 `100/100`、`1600/100`、`9999/100`。左边当前值可超右边（上限 9999），看起来"大于上限"是正常的，别当 bug 修。
- 消费点：`UGCPlayerPawn` 恢复 tick 只用 `RecoverEnergyLimit`；`UGCPlayerController:GetBarnEnergy` 用 `LimitPlayerEnergy` 截断；`ServerRPC_RequestBuyEnergy` 增加体力按 `LimitPlayerEnergy` clamp。
- 历史：10-20 我们做过"显示 当前/9999 + 超上限领取确认"（oasis 项目缓存有记录），之后 Fusijie 的 3863d55e9「体力恢复上限调整」把唯一常量 9999 改回 100，导致 100 就是唯一上限（恢复也涨到 100 就停、领取也被截到 100）。2026-10-30 按罗说明拆成双上限。
- PIE 已验证：99→100 自然恢复且到 100 停止；100+1500（30 堆）领取=1600 正常；9990+50 领取截断为 +9=9999；主界面显示依次为 1600/100、9999/100。
- 2026-10-30 已提交 69ebff305。
- 粮仓"超出上限将删除"确认框只在领取后体力会超过 `LimitPlayerEnergy`（9999）时才弹：体力 9999 + 1 堆点击领取会弹框并拦截领取（DS 无领取记录）；体力 100 + 1 堆不弹框，直接 +50 → 150（2026-10-30 PIE 验证，日志有 `UGCUIManager:ShowMessageBox` 与领取记录佐证）。
- 注意 `UGCPlayerController:GainEnergy` 是死代码（引用未定义的 `EnergyGenerateIntervalTime`，无调用方），不要当恢复逻辑参考。

相关 [[redcliff-reddot-spec-2026-10]]、[[redcliff-gm-system]]。

---

## 附录：special-sell-pricing-pending

2026-10-21 排查"特惠扣费感觉有问题"，确认扣费代码与界面一致（按 CostItemCount 扣、按 Award.Count 发），但价格配置有明显不一致，等罗定口径后再改表：

- `Asset/Data/Table/SpecialOffer/Table_SpecialSell` 的 1–17 行收元宝(1002)、18–34 行收龙玉(1001)，同奖励价格严格按 **50 元宝 = 1 龙玉** 折算；而游戏内龙玉兑元宝是 100:17000（约 150–170 元宝/龙玉），龙玉组比元宝组贵约 3 倍。
- 英雄招募券最夸张：招募系统补券价是 **1 龙玉/张**（UGCShop 9000017，补券弹窗硬编码"缺 N 张扣 N 龙玉"），特惠却卖 5 张 120 龙玉（24 龙玉/张，约 24 倍）。
- 每日随机池混着两种货币，玩家只有一种货币时会出现整页买不了的情况（可能想加货币过滤）。
- 另：`Icon_Item_01` 当前美术内容是鸡腿（可能被误替换），特惠卡片价格图标已改运行时按货币取图，不再依赖它。

相关功能现状（2026-10-26 核对代码）：

- **手动刷新已改为每日 4 次、每次 400 元宝**：`GlobalConfig.DailySpecialSellManualRefreshCount = 4`、`SpecialSellRefreshCost = 400`、`SpecialSellRefreshCostItemID = GoldCoinObjectID`；`UGCPlayerController` 按 `nDailySpecialSellManualRefreshCount` 跨天重置并把已用次数同步客户端置灰（`8dfef0b5b` 10-22 先定 1 次×400，`ad41ad4ee` 10-23 改 4 次，`46da385b1` 加每日刷新后灰色蒙版）。
- 文档口径与实现不一致：`特惠商店功能说明.xlsx` 写 5 次/天，商业化表写 4 次/天 × 1000 元宝/次；当前以用户拍板的 4 次 × 400 元宝为准，如需对齐由策划确认。
- 价格图标随货币显示（`Preferential_Item2.lua`）。

---

## 附录：redcliff-top-btn-icons-baked

RedCliff `MainUI` 顶部功能按钮（抽奖/特惠/商城/新手豪礼/活动/玩法说明/任务/同局排行）的图标和文字**不是 UMG 控件**，全部烘焙在 `Asset/UIresources/Common/Btn/Top_Btn_Icon_1..8.uasset`（102×102）里；WBP 路径 `CanvasPanel_Top_Btn → WrapBox_1 → SizeBox_N → Button_XXX`（SizeBox 90×90），按钮 Style 的 Normal/Hovered/Pressed 都引用同一张图。

文字样式（2026-10-27 实测）：**白色填充 + 深色描边**（约 #26222C，2px 左右）+ 轻微向下投影；白色字形填充区约 y80..95、贴底、水平中心 x≈51。

游戏 UI 字体是 `ZZGF`（`/Game/UMG/Fonts/ZZGF`，FontFace `ZZGF_JH`，源文件 `Content/UMG/Fonts/ZZGF_JH.ufont` 在 Content/Paks 的 pak 内，无法直接取 TTF）。

**注意**：这些字是美术烘焙的位图，改文字/字体/位置=改贴图像素；用系统字体（雅黑/黑体）只能近似。2026-10-27 重绘「活动」字未达到满意效果，已回退原始贴图，交由美术处理。相关 [[ugc-asset-operations]]、[[ugc-ui-resource-placement]]。

---

## 附录：redcliff-camera-possess-reset

2026-11-25 排查赤壁「视角突然变成角色背后第三人称」。**只定位到方向，没修，也没复现步骤。**

**判断**：不是项目配的 MOBA 相机，是 `UGCPlayerPawn_C` 自带的 SpringArm 第三人称相机——即 ViewTarget 从 `MobaCameraActor` 掉回了 Pawn。

依据：
- `GlobalConfig.lua` 配 `CameraPosOffset=(850,850,1600)`、`CameraPitch=-57`，正常角色只占屏幕几个百分点；截图里角色占大半屏，机位贴在角色后上方两三米。
- `MobaCameraActor.lua` 的 Tick 只改位置不改旋转，正常视角转不了；能随手滑动转视角更像掉了。
- `UGCPlayerController.lua` 里「防止 Possess 时相机切走」的两行开关是注释掉的。CDO 上 `bAutoManageActiveCameraTarget` 已经是 False，但 `bNeedResetCameraOnPossess` 仍是 True——引擎里这个属性为 True 就会在重新 Possess 时把 ViewTarget 拉回 Pawn。
- `InitCamera` 只有 `OnPlayerEnter`、退出合作房间 `ClientRPC_CloseCoopRoom` 和 RPC 白名单几个调用点；复活路径（`EnterDeadState` 定时器、`Action_PlayerKilled` 的 `RespawnPlayer`）、关卡回城、重生成 Pawn 都没重调。

**修法方向**：复活/回城/重生成 Pawn 后重调 `InitCamera`；或把 `bNeedResetCameraOnPossess` 设 False（要先验证不影响其他模式）。修之前要拿到复现步骤（死亡复活 / 回城 / 切角色）并看 `self.cameraActor` 和 ViewTarget。

相关 [[careat-camera-and-view]]（另一个项目的相机经验，别混）。

---

## 附录：redcliff-signin-mobile-activity-2026-11

2026-11-04 手机端（外研线，子玩法 1408156440634338048「三国守城：无双」）签到入口不可用。两份日志（客户端 backup 为 XOR 0x73；DS 日志明文）显示：

- DS 启动即警告 `[UGCActivitySystem] No ugc_act_template data`，客户端 `UGCActivitySystem.bActivityInfoReady` 永远 false；
- 客户端 ActivityComponent 依赖重试 20 秒后 `LogFatal: Some dependencies are not satisfied`（LuaException，09:18:09 / 09:21:56 两次），活动面板（含签到页签 SignInEventLine）无法建立，MainUI 的 `ActivityManager:OpenMainUI` 入口失效；
- 签到数据链本身正常：SignInEventComponent RefreshSignInData 读档成功、SyncSignedMasks 正常，08:48 签到 UI 打开并刷新过；
- 同一客户端进程先经过子大厅地图工程 15623747345292386046 再进赤壁 4537683451856117717 时，5 个 ExtendResource 优先级目录冲突（GiftPack/Lottery/RankingList/ShopV2/SignInEvent），存在签到脚本被旧工程副本覆盖的风险（对应“签到是旧的”）。
- 编辑器 PIE 日志里没有该 warning，ActivityInfo 正常。

**Why:** 签到入口强依赖官方活动系统，活动模板由平台下发，不在工程内；扩展资源按目录 key 注册，跨工程会撞车。

**How to apply:** 先找平台确认外研线该玩法活动配置是否下发；代码侧可考虑签到入口绕过 ActivityManager 直接 `SignInEventManager:OpenMainUI()`，并复测冷启动直接进图（不经过子大厅）。相关：[[redcliff-gm-system]]
