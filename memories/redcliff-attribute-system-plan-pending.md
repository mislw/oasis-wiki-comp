---
name: redcliff-attribute-system-plan-pending
description: RedCliff 英雄属性乘区规划（42 条属性、三本字典+四层流水线）2026-10-23 调研草稿，未改代码、待用户确认
metadata:
  node_type: memory
  type: project
  originSessionId: c0a7505a-72fd-4134-9b4a-a24486280bb8
  modified: 2026-10-26T00:49:52.847Z
---

2026-10-22～23 会话（`c1d0c2b2`）结合策划给的 42 条英雄属性命名、官方 wiki 三套机制（属性管理器 / 属性修改器 / 装备随机词条）和现有宝石/装备体系，给出"三本字典 + 四层流水线"方案：`AttributeDefine`（42 条唯一真相）→ 投放字典（Gem / EquipmentLevel / HeroEntryConfig / Monster）→ 来源缓存（现有 `tbGemAttributeBonus` 等）→ 统一属性池 `tbHeroDamageAttributeBonus`（整表重建，不逐次累加）→ 消费端（`HeroDamageCalculator` 只修职业映射两行，英雄生命/暴击、主公伤害/冷却、治疗各读取）。结论是伤害公式继续走 Lua，不注册成引擎自定义属性，也不改 20 个英雄脚本。

**状态：草稿，用户未拍板，当时明确"没有改任何文件"。** 完整方案（42 条清单、文件放置、口径规范、P0–P4 顺序、明确不做、待确认项）在项目缓存 `RedCliff-315ec4dafe7f/planning/attribute-system-plan-2026-10-23.md`。

**Why:** 这是唯一一次把 42 条属性怎么落地的完整梳理，只存在于对话里；不沉淀会重复调研，也容易被误当成已实施方案。

**How to apply:** 用户再提属性/乘区/词条需求时，先读缓存里的规划文件并确认是否采纳；涉及 `HeroDamageCalculator` 的 `tbJobAttributePrefix` 0/1 疑似对调，需先与 HeQirui 确认。相关 [[oasis-context-locations]]、[[user-luo-jiawei]]。
