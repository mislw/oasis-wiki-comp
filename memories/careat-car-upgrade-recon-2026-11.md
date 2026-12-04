---
name: careat-car-upgrade-recon-2026-11
description: CarEat【战车】养成页签（腾讯文档策划案汇总）2026-11-19 逐项对照结论：7 节功能全为零、六个底座缺口、7 条待策划确认、建议实施顺序
metadata:
  node_type: memory
  type: project
  originSessionId: 48d90a56-cdba-47d3-b60e-a7a4961a10ba
  modified: 2026-11-25T10:24:06.094Z
---

策划案来源：腾讯文档《【吞噬战车】-策划案汇总》https://docs.qq.com/sheet/DYkp0Z3F1cnV0YXR6 ，页签「主线关卡」+「战车」（2026-11-19 读）。完整对照表存在 `C:\Users\Administrator\.codex\oasis-project-cache\CarEat-5ec51d1fd714\planning\car-upgrade-system-2026-11-19.md`。

【战车】页签 7 节 = 基础属性（战车弹窗/详情页签）、吞噬（一键用光背包动力核）、升级/升阶（0 阶 0 级、每 9 级升 1 阶）、车型获取、皮肤获取、皮肤升级升星、配置项。**对照 HEAD：全部为零**，只有 MainUI 的 `SkillIcon_Absorb` 按钮外观（OnClicked 被注释）和已注释的 `ServerRPC_AbsorbWreck` 可复用；`Asset/Data/Table` 只有官方 ExUIList/UGCBattleItem/UGCWeaponAttachment，无 UGCObject、无自定义表。

六个横切底座缺口（不补则整块做不动）：①属性→战斗无通路（炮击/头部炮台伤害仍是常数）；②战力公式策划未给；③存档 0 行（UGC 可用 `UGCPlayerStateSystem.GetPlayerArchiveData/SavePlayerArchiveData`）；④道具/背包/货币 0，可照抄 RedCliff 的 UGCObject/Cost/ItemQuality/CombatPower/TableHelper；⑤「特殊属性」属性库未定义，CarEat 原生只有 Health/HealthMax；⑥数值量级（示意图到「亿」，现怪几十~几百）。

待策划确认 7 条：车型「达标自动获取」与等级表 `Reward_ID` 发道具两套口径重复且车型表缺「获取等级」列；「②战车皮肤升级配置」实为升星配置、`Star` 释义写成等级；满星转化要按品质但配置项只有单一比例；「0 阶 0 级」与示例「0阶-1级」矛盾、总阶数未定；皮肤升级多材料 vs 升星本体数量；属性示例每级 +1 是占位；属性类型清单缺失。

建议顺序：0 底座（道具/货币/背包/存档/战力占位/属性落地 Pawn）→ 1 等级经验+吞噬 → 2 主线掉核闭环 → 3 战车详情弹窗 → 4 车型/皮肤 → 5 收表 + GM。

**2026-11-19 伤害口径决定（用户：后续再说，不着急）**：CarEat 目前**没有** `Blueprint/Attributes/UGCGlobalDamageCalculation`（工程里找不到），炮塔 15/头部炮 50 都是 `CreateProjectile` 直给，没有任何全局加成通道。官方「全局伤害公式」（属性管理器→伤害公式→推导）是**统一覆写最终伤害的钩子**，不存每个武器的数值；原始伤害仍由伤害来源给。接攻击力时照抄睿哥模板 `StarFleet/Script/Blueprint/Attributes/UGCGlobalDamageCalculation.lua`：`nDamage = Attack*(1+AttackPercent)*暴击*(1+DamagePercent)*(1+DamageAmplify)`，原始伤害只当基底。**前置风险**：wiki 明确「对怪物伤害，伤害公式仅支持新怪物系统」，动手前先确认目标怪用的是哪套怪物系统。另外炮塔 `CreateProjectile` 没传第 8 个参数（伤害类型），头部炮传了 `ERestrictedDamageType.SkillDamage`，做按类型区分前要先统一口径。

**Why:** 用户下一步就要做战车养成，避免再从文档从零对一遍；六个底座决定排期，属性落地是唯一会回头改战斗代码的点。

**2026-11-25 复查（策划案汇总已扩到四个页签：主线关卡 / 战车 / 炮塔 / 武装）：** 「战车」页签给全了升级口径——①吞噬=一键使用背包里所有【动力核】；②动力核分多种类型，每种的经验值、堆叠上限、属性类型、属性值都可配；③等级配置表 ⑤ 字段 `Level / Name / Reward_ID / Att_Type / Att_Value / Need_Exp`，**`Need_Exp` 配增量（升到下一级要多少）、`Att_Value` 配累计量（到该级时的属性总值）**；④默认「0阶0级」、每 9 级升 1 阶，但示例从「0阶-1级」起（矛盾仍在）；⑤吞噬表现要求经验条动画 + 属性跳字 + 战力提示 + 升级特效。配置项一节写「动力核道具 = object表」（即 UGCObject 虚拟物品），与主线关卡「动力核按类型堆放玩家背包」（背包只能装 UGCBattleItem）冲突，需策划确认走对象表+映射还是直接物资表。属性类型清单仍缺，示例里的 `Attack|Hp` 和 10000/9000 都是占位。「炮塔」「武装」是 2026-11-19 之后新增的整块系统（6 炮塔位、射界、一键安装、合成、阵列核心升星），尚未对照现状。

**2026-11-25 占位实现（DataTable 版，已验证）：** 三张自定义表已建在工程里——`Asset/Data/Table/Attribute/{Struct_AttributeConfig,AttributeConfig}`（通用属性表，字段 `AttributeKey/DisplayText/ValueType/SortOrder/Icon/SystemKey`，照赤壁 AttributeConfigRuntime 口径，SystemKey 留空=未接属性库）、`Asset/Data/Table/Car/{Struct_CarCore,Car_Core}`（`CoreName/ItemID/ExpPerItem/StackLimit/AttType/AttValue`）、`Asset/Data/Table/Car/{Struct_CarLevel,Car_Level}`（`Level/LevelName/RewardID/NeedExp/AttType/AttValue`，**一行一条属性**，同 Level 多行由 Lua 合并，行名 `Level_3_Attack`）。Lua 侧 `Script/GameConfigs/CarLevelConfig.lua` 只做读取缓存（`GetCores/GetLevel/GetMaxLevel/GetAttrInfo/GetAttrKey`），`UGCPlayerController` 用 `nCarLevel/nCarExp/tbCarAttr`，`AbsorbExpOrbs→AddCarExp（增量逐级扣）→ApplyCarLevelAttr`。PIE 双端实测：DS 与客户端都读到 表数据（Cores=1/MaxLevel=10/AttrInfo=攻击力），加 50 颗 → +500 经验 → 3 级余 100，Attack 45 / Hp 4200。

**属性必须走属性管理器（2026-11-25 补）：** 自建属性表只能当显示配置，属性本身要在【属性管理器 → 人物属性 → 自定义属性】里建，或用 MCP `ue.ga_init_group('Character')` + `ue.ga_add_attr('Character', json)` + `ue.ga_export_lua()` 程序化建，导出到 `Script/GameAttribute/game_attribute_type.lua` 的 `UGCCustomGameAttributeType`。已建自定义属性 `Attack`（float 0~1亿，复制开启，"战车攻击力"）。`Hp` 不再自造，直接用固化属性 `HealthMax`。Car_Core 表去掉了 `StackLimit`/`CoreName`（与 UGCBattleItem 重复），改成 `ItemID/ExpPerItem/AttType/AttValue/Remark`。**属性语义定为「加成」并已接 UI（2026-11-25 二轮）：** 玩家确认吃核心 = 加经验 + 加该核心自带属性，经验满升级 = 再加该等级属性，两者都走累加，不是覆盖。PC 改成 `tbCarAttrBonus`（累计加成）+ `tbCarAttrBase`（首次记录的基础值，实测 HealthMax 基础 50000），写入 = 基础 + 加成；`EnsureCarAttrInit` 开局补 1 级属性，`AddCarAttr` 同时被吞噬和升级调用。等级表 `AttValue` 语义随之改为**每级新增量**（占位 10~55 攻击 / 1200~3000 血），核心表配 `AttType=Attack, AttValue=1`（每颗 +1）。`nCarLevel/nCarExp` 加进 `GetReplicatedProperties`，MainUI 新增 `UpdateCarInfo()`（0.2s）：等级、经验条、`经验 x / y`、阶级（9 级 1 阶）、攻击力，攻击力直接读 pawn 的 `Attack`。PIE 实测：开局 Attack=10 / HealthMax=51200；吞 50 颗 → 3 级、经验 100/600、Attack=95、HealthMax=54200，UI 与截图一致。

**How to apply:** 动工前先确认范围（整个【战车】页签 vs 只做炮塔平台部件——文档没有「平台」节，但 `UGCPlayerPawn.nPlatformTier` 1~4 档已有占位），再按 0→5 顺序推进；配置值先内联，收表时统一。

相关：[[careat-main-line-levels-2026-11]]、[[careat-chariot-parts-design]]、[[careat-main-flow-status]]、[[careat-tuning-doc]]、[[oasis-context-locations]]。
