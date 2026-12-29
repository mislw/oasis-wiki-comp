---
name: careat-progress-2026-12-29
description: CarEat 12-21~12-29 进展快照：Claude 会话 + Codex rollout 归并；新主题记忆索引
metadata:
  node_type: memory
  type: project
  modified: 2026-12-29T01:34:12.783Z
  originSessionId: da78616e-f46d-42cc-a4ce-15bbc707ee40
---

# CarEat 12-21 ~ 12-29 进展快照

来源：12-21 整理后的 Claude 会话（含并行会话）+ Codex rollout（12-21~12-28）。详细主题见文末索引。

## 代码与提交面（12-28~12-29）
- 近期提交标题：`商业化皮肤售卖`、`添加炮塔攻击音效`、`添加商业化车型皮肤`、`添加新车型`、`删除无用文件`、`解决打包错误问题`；HEAD `89d4a26d87 Merge branch 'master'`。
- 12-29 工作区未提交：`ReferenceAssetList.txt`、`Script/Blueprint/UGCPlayerController.lua`（并行会话「升级回满血」）、`UGCPlayerPawn.lua`、`ue_enum_custom.lua`、`GlobalConfig.lua`、`Thumbnail.png`；未跟踪 `pelican_bicycle.html`（Codex 降智测试残留）。
- 12-25 硬盘告警：C 250G 剩 20.8G，D 580G 剩 60.7G（`D:\WeGameApps` 295G、miHoYo 89G），E 余 68G。

## Claude 侧会话结果
- **12-21 合并冲突**（`ed732455`/`9299c912`）：保留主炮朝向 `fMainTurretAimYaw` + 主炮解锁校验；5 个编辑器重存文件取本地，`Normal_5.uasset` 取对方保移速调整，`UGCPlayerController.uasset` 取对方保 `RankingListComponent`。
- **12-21 GiftPack**：官方礼包模板 GiftPack 绑定完成，`UGCGiftPack` 表为空；商城三页签（礼包/金条/道具）交策划改资产。
- **12-21 `Struct_CarTurret`**：`ItemID` 移到 `ID` 后第二位。
- **12-22 免费礼包规则**：ShopV2 只有 `SellingPrice == 0` 才算免费；免费商品的 `CurrencyType` 必须改回绿洲币，用 `OtherCoin` 且 CostID=0 会报错。详见 [[careat-ui-guide-shop-2026-12]]。
- **12-22 合并事故**：合并提交 `d4f708c1e5` 时 `MainUI.uasset` 二进制冲突取了远端（同事 `797eae46e1` 的主界面调整），**丢了 `Button_Fire`/`Button_Absorb` 的 `IsFocusable=false`**，要在编辑器里重做并单独提交（12-22 后续 Codex 已重做，见 UI 记忆）。
- **12-23 炮塔面板空态文案**：`TurretPanelEmptyText` 改为「选中炮塔以查看详情」。
- **12-23~25 手机日志**：新测试机 HUAWEI HMA-AL00（Android 10，App 1.39.13.26394），日志在 `D:\tools\ugc-mobile-logs\2026-12-25\`；该机 12-23 起 StarFleet/StealItemV2/CarEat 进场景后都在 `Create !DynamicWdget ingame` 处断掉共 7 次 = 疑似客户端进图加载闪退，与 CarEat 玩法无关。详见 [[ugc-mobile-logs]]。
- **12-25 性能实测**：见 [[careat-performance-test-2026-12-25]]。
- **12-25 wiki**：官方 wiki Version 52（352 篇），已同步进仓库工作区（未提交）。
- **12-28 抽取按钮坐标**：`GlobalConfig.GachaLotteryButtonCenterX/Y` 1213/702 → 1402/728（兜底坐标同步改，未 PIE 验证）。
- **12-28 VehiclePanel 页签**：`WrapGroupBox_0` 三页签顺序改为 战车详情 → 战车皮肤 → 车型。
- **12-28 四足机甲白模**：见 [[careat-quadmech-whitebox-2026-12-28]]。
- **12-28 删引擎音效**：删 `CarEngineAudio.lua`、EngineLaunch/EngineDriveLoop 事件、WAV/WEM/BNK、GlobalConfig `CarEngineSound` 块、ReferenceAssetList 两行。
- **12-28 接入 `ServerRPC_ClearGameplayGuide`**：只动 `UGCPlayerController` 的 RPC 名单 + 函数体。
- **12-29 wiki 检查**：无新更新（Version 52，352 篇；小地图仍被改 `xxx`）。
- **12-29 升级回满血**（并行会话 `cf88942f`）：`UGCPlayerController.AddCarExp` 调 `ApplyCarLevelAttr(true)`；`ApplyCarLevelAttr`/`ApplyCarAttr` 加 `bRefillHealth` 参数，为真时用 `HealthMax` 调 `playerPawn:SetHealth`（大数走 `Big.ToScaledNumber` 与缩放指数）；其他调用方不传保持原行为；GM 设等级不回血；**未 PIE 验证**。

## Codex 侧结果（按主题）
- 主界面入口隐藏/活动区/传送入口切换、教学界面缩到 70%、炮塔入口与面板红点联动；见 [[careat-ui-input-and-responsive-2026-12]]。
- 抽奖配置大改（ItemQuality 42 行、免费券 9000023、9 池 DrawCostID、Car_Turret 42 行 3001–3042、Type1–7、每 100 抽解锁档位、六品三档 `{1,1,2,2,3,3}`、伤害倍率 100/120/150/180/200/240%）；见 [[careat-turret-gacha-loop]]、[[careat-turret-add-type-sop]]。
- 车型外观/造型解锁、图标收敛、皮肤规则、静态预览图；见 [[careat-skin-and-vehicle-panel-2026-12]]。
- 抽奖安装时序（`Server_DrawTenth` 动画锁、`QueueTurretInstall`/`ReleaseTurretDrawInstall`、20 秒兜底）、清档漏清；见 [[careat-archive-reset-and-save-2026-12]]。
- 发布版资源路径迁移（47 处 `/CarEat/` 字面量 → `GetUGCResourcesFullPath`）；见 [[careat-resource-paths-published-2026-12]]。
- 距离动态刷怪（`MonsterSpawnManager.lua`，CrowdManager 150 上限根因）；见 [[careat-spawner-and-performance-2026-12-23]]、[[careat-performance-test-2026-12-25]]。
- 碰撞/碾压参数重调、复活相机拉近修复、加速转向与 HUD 特效；见 [[careat-car-movement-and-collision]]、[[careat-boost-skill]]。
- 4/3/2/1 匹配 + 局内单槽补人（PIE 子模式 1001 未跑通）；见 [[careat-matchmaking-and-start-slots-2026-12]]。
- 大数接入（`BigNumberHelper`）；见 [[careat-bignumber-2026-12]]。
- 下一级预览 `Struct_CarLevel.LevelDesc` 108 行 PIE `LVDS_PASS 108/108`。
- 音频：升级横幅音效 AbsorbUpgrade；主炮音效选择性回退（`CannonFireSFX` 回 `876d585da1`，`MainCannonSound=nil`，保留撞击音效）；持续风声根因与修复；连杀、命中特效、UI CD 反馈见 [[careat-fx-audio-and-anim-fixes-2026-12]]。
- 12-28 吞噬升级扫光挂载修复（`CarAbsorbUpgrade.lua:123` nil `Frames`、`BorderSlot` 无 `SetZOrder`）；见 [[careat-absorb-fx-and-upgrade-anim-2026-12]]。
- Sculta VFX 能力：只适合静态网格特效，动态粒子/溶解/烟雾仍需引擎粒子；Oasis 导入未验证（[[sculta-bonedry-tools]]）。
- 12-28 四足机甲章鱼概念与挂件分配（P1–P9、炮位左 1/3/5 右 2/4/6、解锁 1/1/2/3/4/5、射界中心 -30/+30/-90/+90/-150/+150）；见 [[careat-quadmech-whitebox-2026-12-28]]。
- 非 CarEat：`dragon_island_rare_awakening`（demo-3d 稀有觉醒动画）、`careat-satisfaction-playtest-2026-12-22`（12-22 割草爽感实测，由仓库 memories 桥接回 Claude）。

## 未完成 / 未验证清单（截至 12-29）
- `MainUI` 的 `IsFocusable=false` 修复后是否在编辑器保存并单独提交：待查（12-22 Codex 已重做，见 UI 记忆）。
- 4 人匹配子模式 1001：PIE 报 `SubModeID=1,001` 不存在，运行时 `SubUGCKey=0`；未验证成功。
- `PlayerTitle` 清档残留、`SignInEventComponent` nil、DS 主炮伤害显示 1（本地 Attack 80 正常）：未证因果。
- 固定视角→自由视角拖动锁冲突：未解决。
- 12-28 吞噬升级扫光修复：未干净重启验收。
- 大数只验证了 HUD 攻击显示；艺术字缺万亿文字层。
- 12-29 升级回满血：未 PIE 验证。

## 新主题记忆索引
- [[careat-bignumber-2026-12]]
- [[careat-matchmaking-and-start-slots-2026-12]]
- [[careat-archive-reset-and-save-2026-12]]
- [[careat-resource-paths-published-2026-12]]
- [[careat-skin-and-vehicle-panel-2026-12]]
- [[careat-spawner-and-performance-2026-12-23]]
- [[careat-ui-input-and-responsive-2026-12]]
- [[careat-fx-audio-and-anim-fixes-2026-12]]
