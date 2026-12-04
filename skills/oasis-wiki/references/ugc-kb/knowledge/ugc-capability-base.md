---
source_type: methodology
module: ugc-gameplay/capability
title: UGC 能力底座（引擎现成能力索引）
---

# UGC 能力底座（引擎现成能力索引）

> 数据源：UGCLUARAG/UGCAPI 73 个官方接口库。本文是**能力索引**——做玩法时先查这里"引擎有没有现成能力"，**最大化复用引擎系统，禁止硬撸**。单个系统的完整 API 见各 `mechanisms/*.md` 或查 RAG。

## 用法（做玩法第一步，两层查询）

### 第 1 层：查本表定位系统

1. 拆玩法系统（经济/商店/装备/属性/技能/成就/掉落...）
2. 查下表 → 引擎有现成系统就**直接调**，没有才用底层能力拼

### 第 2 层：查 RAG 拿详细签名 + 真实例子

本表只是索引，**详细 API 签名/参数/生效范围/真实代码示例**查 RAG（MCP 工具，3 个）：

| 工具 | 用途 | 示例 |
|------|------|------|
| `ugclua_search(query)` | 关键词搜 API（**必须英文**） | 中文"购买装备"→ `query="buy ugc commodity equipment"` |
| `ugclua_api_detail(api)` | 已知 API 名查详情 + 代码示例 + 同库 API | `ugclua_api_detail("UGCCommoditySystem.BuyUGCCommodity")` |
| `ugclua_by_category(cat)` | 按 16 分类查某类所有 API | `category="economy"` / `"combat"` / `"inventory"` / `"mail"` |

**中文→英文翻译示例**（RAG 只匹配英文，中文会被忽略）：

| 中文需求 | 英文 query |
|---------|-----------|
| 给玩家加血 | `set player hp attribute` |
| 购买装备 | `buy ugc commodity equipment` |
| 怪物死亡回调 | `monster ondeath callback` |
| 发邮件 | `send mail` |
| 保存玩家数据 | `save player archive data` |
| 延迟 2 秒调用 | `create lua timer delay` |

> 16 个分类：inventory(背包) / combat(战斗) / social(社交) / economy(经济) / system(系统) / widget(UI) / sound(音效) / weather(天气) / attribute(属性) / player(玩家) / movement(移动) / network(网络) / archive(存档) / mail(邮件) / timer(定时器) / scene(场景)

## 一、战斗能力

| 系统 | 定位 | 关键 API | 能拼什么 |
|------|------|---------|---------|
| `UGCAttributeSystem` / `UGCPawnAttrSystem` | 属性 | GetGameAttributeValue / SetHealth | 血量/攻击/成长 |
| `UGCBuffSystem` / `UGCPersistEffectSystem` | Buff | AddBuff / RemoveBuff | 增益/减益 |
| `UGCWeaponManagerSystem` / `UGCGunSystem` | 武器 | SwitchWeaponBySlot / GetBulletBaseDamage | 装备/射击 |
| `UGCSkillManagerSystem` | 技能 | — | 主动/被动技能 |
| `UGCProjectileSystem` / `V2` | 抛体 | — | 子弹/投掷 |
| `UGCAirAttackSystem` | 空袭 | — | 空袭支援 |
| `UGCEMPZoneSystem` | 电磁区 | — | 区域伤害 |

## 二、角色能力

| 系统 | 定位 | 关键 API |
|------|------|---------|
| `UGCPlayerControllerSystem` | 玩家控制器 | — |
| `UGCPlayerPawnSystem` | 玩家 Pawn | — |
| `UGCPlayerStateSystem` | 玩家状态 | GetTeamID / ArmsLevel |
| `UGCMobPawnSystem` | 怪物 | — |
| `UGCSimpleCharacterSystem` / `UGCGenericCharacterSystem` | 通用角色 | — |
| `UGCVehicleSystem` / `V2` / `Common` / `Seat` | 载具 | — |

## 三、阵营队伍

| 系统 | 定位 | 关键 API |
|------|------|---------|
| `UGCCampSystem` | 阵营 | SetCampForTeam / SetCampRelation / SetCampForActor / GetCampRelationWithActor |
| `UGCTeamSystem` | 队伍 | ChangePlayerTeamID / GetPlayerKeysByTeamID |

## 四、物品经济（⭐ 波次防守玩法的经济/商店/掉落全在这）

| 系统 | 定位 | 关键 API | 数据表 |
|------|------|---------|--------|
| `UGCItemSystem` / `V2` | 物品 | — | UGCObject |
| `UGCBackpackSystemV2` | 背包 | AddItemV2 / GetItemCountV2 / UseItemV2 | — |
| `UGCCommoditySystem` | **商品/货币/商店** | GetTicket(绿洲币) / GetActiveCoin(启元币) / BuyUGCCommodity / UseUGCCommodity / RegBuyCMD / GetSellingPriceAfterDiscount / UseRedemptionCode | UGCShop |
| `UGCDropSystem` | **掉落** | DropItems / DropItemsByGroup(概率/权重) | UGCDrop / UGCDropGroup |
| `UGCAirDropManagerSystem` | 空投 | — | — |
| `UGCMailSystem` | **邮件** | GetMailList / ClaimMailAward / PIESendMail | — |
| `UGCPrivilegeSystem` | 特权 | — | — |

## 五、成就成长

| 系统 | 定位 | 关键 API |
|------|------|---------|
| `UGCAchievementSystem` | **徽章/成就** | AddAchievementProgress(PlayerKey, ID, Count) |
| `UGCRankSystem` | **段位/排行** | AddRankProgress / GetUGCRank / GetUGCGameSeasonId |
| `UGCGameplayTaskSystem` | 玩法任务 | — |
| `UGCActivitySystem` | 活动 | — |
| `UGCAnnouncementSystem` | 公告 | — |

## 六、场景玩法

| 系统 | 定位 | 关键 API |
|------|------|---------|
| `UGCCircleManagerSystem` | 缩圈 | — |
| `UGCWeatherSystem` | 天气 | — |
| `UGCCameraManagerSystem` | 相机 | — |
| `UGCGamePartSystem` | GamePart 开关 | — |
| `UGCVoiceSystem` | 语音 | — |

## 七、流程

| 系统 | 定位 | 关键 API |
|------|------|---------|
| `UGCLevelFlowSystem` | 关卡流程/结算 | GameSettle / LevelSettle / EnableLevelFlow |
| `UGCMultiMode` | 多模式匹配 | GetModeID / GetModeSetting / RequestMatch |
| `UGCTimeSystem` | 时间 | — |
| `UGCGameSettingSystem` | 游戏设置 | — |

## 八、工具

| 系统 | 定位 |
|------|------|
| `UGCTimerUtility` | 定时器 |
| `UGCGenericMessageSystem` / `UGCMessageSystem` | 全局消息 |
| `UGCMathUtility` | 数学 |
| `UGCObjectUtility` / `UGCActorComponentUtility` | 对象/组件 |
| `UGCStringTextUtility` | 文本 |
| `UGCInputSystem` | 输入 |
| `UGCAsyncUtility` | 异步 |
| `UGCDebugSystem` | 调试 |
| `UGCNavigationSystem` | 导航 |
| `UGCMapMarkManagerSystem` | 地图标记 |
| `UGCSoundMangerSystem` | 声音 |
| `UGCTweenSystem` | 动画 |
| `UGCSceneQueryUtility` | 场景查询 |
| `UGCEntityTypeSystem` | 实体类型 |
| `UGCGameplayTagSystem` | GameplayTag |
| `UGCFakePlayerSystem` | 假人 |
| `UGCScriptModuleManager` / `UGCDataModuleManager` | 脚本/数据模块 |
| `UGCDelegateUtility` | 委托 |

## 九、UI

| 系统 | 定位 |
|------|------|
| `UGCWidgetManagerSystem` | Widget 管理 |
| `UGCCommonUISystem` | 通用 UI |
| `UGCMVVMFramework` | MVVM 框架 |

## 十、核心

| 系统 | 定位 |
|------|------|
| `UGCGameSystem` | 核心（GameState/GameMode/玩家/IsServer/GetServerTimeSec） |

## ⭐ 玩法系统 → 能力映射（波次防守玩法示例）

| 玩法系统 | 引擎能力 | 拼接方式 |
|---------|---------|---------|
| 属性 | `UGCAttributeSystem` | 直接调 |
| 技能 | `UGCSkillManagerSystem` | 直接调 |
| 装备/武器 | `UGCWeaponManagerSystem` + `UGCItemSystemV2` | 物品发武器 |
| 经济/货币 | `UGCCommoditySystem.GetTicket` | 直接调 |
| 商店 | `UGCCommoditySystem.BuyUGCCommodity` + UGCShop 表 | 直接调 |
| 掉落 | `UGCDropSystem.DropItems` + UGCDrop 表 | 直接调 |
| 成就 | `UGCAchievementSystem.AddAchievementProgress` | 直接调 |
| 排行 | `UGCRankSystem.AddRankProgress` | 直接调 |
| 邮件 | `UGCMailSystem` | 直接调 |
| 波次刷怪 | `UGCMobPawnSystem` + `UGCTimerUtility` | 定时器+刷怪 |
| 阵营 | `UGCCampSystem` + `UGCTeamSystem` | 直接调 |

> **结论**：波次防守玩法的几乎所有系统都有引擎现成能力，唯一需要"自己拼"的只有"波次调度逻辑"（定时器+刷怪的组合），其余全是直接调引擎 API。
