---
name: ugc-attribute-key-enum-to-string
description: RedCliff 宝石/装备突破表的 AttributeKey 已从枚举改为字符串属性库 key（2026-10-27）
metadata:
  node_type: memory
  type: project
  originSessionId: 5d0d830c-9bdd-4fe4-9967-db418609f9ff
  modified: 2026-10-27T04:18:44.512Z
---

2026-10-27 在 RedCliff 完成 AttributeKey 改造：`Struct_Gem` 和 `Struct_EquipmentLevel` 现在都只有一列字符串 `AttributeKey`（存属性库 key，如 `king_atk`）和一列 float `AttributeValue`（存数值）。原来的 `GemAttributeKeyType` 枚举、`EffectValue`、`BreakAttributeKey`、`BreakAttributeValue`、以及迁移期临时列 `AttributeKeyName` / `BreakAttributeKeyName` 全部退场，枚举资产保留但结构体和代码都不再引用。

配套代码：
- `UGCPlayerController.AttributeKeyToFieldName`：属性库 key → 内部消费字段（31 个 key）；
- `AddAttributeKeyBonusToCache`：宝石/装备 key 的累加入口，未收录 key 打「属性配置未接入消费」警告；
- `AddGemEffectToCache`、`RefreshEquipmentAttribute`：只走字符串 key；
- `ApplyHeroAttributePoolBonus`：在 `SummonHero` 和肉鸽生命/暴击/暴伤刷新点把英雄生命、暴击率、暴击伤害加成叠加到英雄属性，避免改 20 个英雄脚本；
- `HeroDamageConfig` 新增 `HeroHealthBonus`、五职业 `HealthBonus`、`HeroCriticalHitRateBonus`、`HeroCriticalHitDamageBonus`；
- `HeroDamageCalculator.GetAttributeBonus`：新增宝石缓存一项，并导出 `JobAttributePrefix`；
- `GlobalConfig.GetAttributeKeyDisplayInfo`：UI 显示名，按属性库 DisplayText/ValueType，支持覆盖百分比显示；原 `EquipmentAttributeName` 枚举表已删除。

数据侧：`AttributeConfigRuntime` 41 行，只做属性字典（AttributeKey / DisplayText / ValueType / FieldName）；Value 字段已从结构体删除。Gem 120 行（king_atk 48、king_crit 24、king_critdmg 24、king_hp 24），EquipmentLevel 1200 行（1146 行 king_atk、54 行空）。

**主公攻击力的口径（用户确认）**：`king_atk` 同时表示绝对值与百分比——宝石按 `GemValueType` 区分（绝对值走 `Attack`，百分比走 `AttackPercentageBonus`），装备突破固定按百分比处理。旧枚举的「攻击速度」实际是主公技能冷却 `king_cd`，暂无消费端；「全职业攻击力」是英雄属性 `hero_atk`，与主公攻击力分开。

当前缺口：各职业技能冷却（`king_cd`、`*_cd`）和怪物减免（`res_*`）还没有消费端，配到表里会打警告不生效。

**Why:** 策划后续要在宝石/装备表直接投放属性库的 42 条属性，这是配置入口；枚举无法脚本追加项，所以最终把原字段类型换成了字符串。

**How to apply:** 在这两张表的 `AttributeKey` 直接填 `AttributeConfigRuntime` 的 AttributeKey，数值填同行的 `AttributeValue`（宝石用 ValueType 区分绝对值/百分比，装备突破固定按百分比）。新增可投放属性时同步扩展 `AttributeKeyToFieldName` 并补消费端。相关 [[redcliff-attribute-system-plan-pending]]、[[ugc-custom-datatable-creation]]。
