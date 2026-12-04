---
name: careat-main-flow-status
description: CarEat 主流程现状（2026-12-04：炮塔/车模型已铺开，关卡主流程未开工）+ 2026-11-17 MVP 一期方案
metadata:
  node_type: memory
  type: project
  modified: 2026-12-04T10:22:42.291Z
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

策划口径见 [[careat-main-line-levels-2026-11]]，界面见 [[careat-main-hud-reference-spec]]。
