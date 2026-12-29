---
name: careat-main-flow-status
description: 12-21 现状：六品质六种炮塔、熔铸、掉落改刷怪点、引导/官方商城、外观成长分离已落地；仍缺车型详情/皮肤/二三档模型与 MVP 关卡主流程
metadata:
  node_type: memory
  type: project
  modified: 2026-12-21T00:48:20.000Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

## 2026-11-12 复核：主流程骨架在，数值全占位
用户要求"先做主流程，伤害/经验表格全删，等策划需求再补"，据此精简：
- 冷启动 PIE 验证通过：主界面、吸收 RPC、加速倍率、血量刷新；`activeSkill.UIInfo.SkillUI` 运行时确实存在（PESkill_UIBP_C）。
- 已删除：`CarLevelConfig` 72 级表、`CarGrowthRate`、`WreckBaseExp/WreckDevourRate`、`nCarLevel/nCarExp/nCarAttack`、`ApplyCarLevelAttribute` 及相关事件/OnRep。
- 现状：`ServerRPC_AbsorbWreck` = 清空残骸 + 提示「吸收残骸 N 块」；MainUI 等级/阶级/经验/攻击/成长显示「—」；红点、亮灰态、加速、技能、血量正常。
- 临时保留：`DemoInitWreckCount/DemoWreckInterval` 自动补给（经验球已落地，但 2026-11-24 查代码时这两个值还在 GlobalConfig）、`MainUIAreaInfo` 区段占位。
- 工作区 `UGCmap.umap` 相对 HEAD 删过 `BP_TestMonster` 引用，地图归大哥，别乱提交。

## 2026-11-17 MVP 一期方案（全文在 codex 项目缓存 planning/main-flow-mvp-plan-2026-11-17.md）
一期闭环：第一关出生 → 打怪 → 动力核掉落飞向战车自动入包 → 点吸收升级 → 战力上涨 → 达标走进传送门 → 2 秒黑幕 → 第二关。两关，数值内联占位。

关键取舍：
- **关卡承载先走"单图多区域"**（同一 UGCmap，切关=传送玩家+启停刷怪组），但关卡数据收进 `LevelRegistry`，将来换子关卡/官方关卡流只改这一层。三方案对比见 [[ugc-level-switch-and-spawner]]。
- 整堆刷怪官方没有现成开关，用 `LevelSpawner`（挂官方刷新点上）自己统计存活 + 全灭倒计时。
- 动力核一期用自建计数（复用 `nPendingWreck` 思路），不走官方背包；掉落钩子用 `MobPawn.PostBeKilled`。
- 一期不做：配置表、地图/星域 UI、副本爬塔、吞噬倍率、部位升级、3DUI 建议战力、死亡复活倒计时。

7 步：①关卡骨架+HUD ②整堆刷怪+切关 ③动力核掉落飞行 ④吸收升级→战力 ⑤传送门+黑幕 ⑥两关串联+上线回第一关 ⑦(可选)地图 UI。动手前先验 5 点：刷新点能否脚本完全驱动、整堆存活统计、传送（战车+相机）是否平滑、动力核网络表现、新资源登记 ReferenceAssetList。

## 2026-11-27 现状：上面 11-12 的精简结论已过时
已经落地的：怪物血条迁赤壁 `HPBar_Small`（[[careat-monster-healthbar]]）；动力核全链路 + `MonsterDrop` 表 + `Car_Core`/`Car_Level`（[[careat-exp-orb-drop-global-message]]）；属性库三层（[[careat-attribute-library]]）；车痕 `FX_CarTireMark_Burn` + `MI_CarTireMark_Black`（[[careat-cartrail-particle-es31]]）；加速技能 `Skill_CarBoost` + 自动油门 + 车头车尾粒子（[[careat-boost-skill]]）；86 个 `CONFIG_*` 搬进 GlobalConfig；震屏全局禁用（[[careat-camera-shake-disable]]）。

仍然占位/没做：成长倍率、区域剩余、`RewardID` 发放、阶级口径（0 阶 0 级 vs 示例 0 阶 1 级）、大部分数值；11-17 MVP 的关卡/整堆刷怪/传送门主流程还没开始落地。（这段是 11-27 快照，炮塔部分已被下面 12-04 一节取代。）

## 2026-12-04 现状：这一周全在炮塔和车模型上，关卡主流程仍没动
已落地：
- 炮塔 UI 两版（11-30 初版 `89d06c42f` + 绑定 `82c67fb17`；12-01 装备展示界面 `953aa0fdd`，含 SceneCapture 转台）。装配/卸下、档位、卡片、炮位图标都通了，细节见 [[careat-turret-add-type-sop]]、[[careat-turret-showcase-scenecapture]]。
- 车模型换皮卡 + 炮塔挂点重配（12-01 `578a371a5`），车型参数抽成 `CarModelConfig`（12-02），见 [[careat-car-model-config]]。
- 胶囊半高压到 240 修好「怪不攻击 / 寻路投不上网格」（12-02 `34ee8c0ff`）；车体碾压恢复、改按攻击力 × 50%（12-03 `2a8027990`），见 [[careat-car-movement-and-collision]]。
- 经验球改成停留时间到后不限距离飞向战车（12-03，不再要求进磁吸半径），见 [[careat-exp-orb-drop-global-message]]。
- 炮塔种类：1 炮塔 / 2 哨兵塔 / 3 喷火塔已落地（12-03 `64a815ca7`、12-04 `3d4beb3a4`，含车顶主炮 `d9808f953`）；4 闪电只做了「塔=技能」原型，未挂塔、未 PIE，见 [[careat-turret-lightning-skill]]；5 火箭 / 6 冰能 / 7 激光没开始。4~7 的四个前置卡点（卡片上限 5、库存只到 5、360°/120° 射界被炮位 60° 优先规则卡死、专属参数分散）写在 [[careat-turret-add-type-sop]]。
- 炮塔改「一塔一蓝图 + 公共基类」方案 12-04 定案但没开工，见 [[careat-turret-base-class-plan]]。

仍然占位/没做：11-17 MVP 的关卡骨架、整堆刷怪、传送门、黑幕切关、成长倍率、奖励发放一律没开始；策划要继续推主流程时从这里接。

## 2026-12-21 现状（上一段 12-04 已过时）

12-14~20 这一周落地/改动的主线：
- 炮塔：六品质（1002/1007/1008/1017/1014/1018）、Type 1~6 全部有模型（新增闪电 Type=5、冰能 Type=6）；六种炮塔模型 + 图标 + 特效按类型分目录；合成改随机种类（[[careat-turret-add-type-sop]]、[[careat-turret-gacha-loop]]）；十连演出 `TurretDraw.lua`（[[careat-turret-draw-2026-12]]）。
- 战车：等级属性改每级增量、删 `Car_Model` 表、外观/成长分离、挂件与炮位解锁、GM `S_LevelUpCar`（[[careat-car-model-upgrade-2026-12]]）；升级落车 FX 与挂件金光（[[careat-absorb-fx-and-upgrade-anim-2026-12]]）。
- 熔铸 `Car_Forge`/`ForgeConfig`（[[careat-forge-system-2026-12]]）；吞噬数字动画、红盘升级音效、漩涡抖动修复（[[careat-absorb-fx-and-upgrade-anim-2026-12]]）。
- 掉落改走 `Stage_MonsterSpawner` 刷怪点表、动力核 V2 背包统一 ID、掉落落地高度（[[careat-drop-spawner-and-core-id-2026-12]]）。
- 界面：GameplayGuide 新手引导、官方商城 `UGCStoreAssets` ShopV2 接回、相机切换图标、掉落倍率特权/新手礼包 UI（[[careat-ui-guide-shop-2026-12]]）。
- 存档：新增 `Script/Common/PlayerArchive.lua`（VERSION=2）。
- 工具：Sculta 建模 / BoneDry 骨骼动画（[[sculta-bonedry-tools]]）。

12-18 按策划表「罗佳伟责任 & 一测进度」审视（历史评估）：23 项 = 10 基本完成 / 7 需补确认 / 6 未实现。仍缺/占位：车型详情与装备 UI 仍占位、车型皮肤（最大未做项）、冰能塔二三档模型与喷火/火箭二三档新模型、部分数值待策划；MVP 主线关卡/整堆刷怪/传送门仍未开工。冰能开火/命中音效与合成规则改动见提交 `6ceeba1825`。

策划口径见 [[careat-main-line-levels-2026-11]]，界面见 [[careat-main-hud-reference-spec]]。

## 2026-12-28 现状（覆盖 12-21 段的缺口）
- 已落地：六品质六种炮塔 + 三档（二三档暂复用一档模型/资源）、熔铸、刷怪点掉落、引导/官方商城/礼包、外观成长分离、车型造型解锁、皮肤售卖（1 星 1 级/与外观互斥/满星转高级货币）、抽奖十连演出与安装时序、匹配 4/3/2/1 + 局内补人（子模式 1001 未跑通）、距离动态刷怪、大数显示（仅 HUD 验证）、下一级预览 `LevelDesc`（108/108 通过）。
- 新车型：二阶坦克（见 [[careat-tank-muzzle-2026-12-20]]）、12-28「添加新车型」；四足机甲仅白模（[[careat-quadmech-whitebox-2026-12-28]]）。
- 仍缺：二三档独立模型/图标（喷火/火箭二三档仍 CG035、冰能只一档）、MVP 关卡主流程（MapMode=0 风险）、皮肤/车型详情完整验收、真机全量验证。
- 周进展与未验证清单见 [[careat-progress-2026-12-29]]。
