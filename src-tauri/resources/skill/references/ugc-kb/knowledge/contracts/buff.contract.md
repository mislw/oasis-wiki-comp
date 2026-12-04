---
contract: buff
title: Buff 对外契约
visibility: public
referenced_by: [ugc-workflow-combat-skill, ugc-workflow-entity, ugc-workflow-monster, ugc-workflow-item]
---

# Buff 对外契约

> Buff 本体实现在 `ugc-workflow-buff` 域。其他域只"挂引用"——引已有 Buff 类，
> 不创建/修改 Buff 本体（新建/改行为 → use_skill("ugc-workflow-buff")）。

## 字段清单

| 字段 | 类型 | 可见性 | 怎么读取（意图 → 真签名查 rag） |
|------|------|--------|--------------------------------|
| Buff 类名 | string（PEBuff_Xxx / 自建 Buff_Xxx） | public | 意图「引用已有 Buff 挂到目标」 |
| 当前层数 | int | public | 意图「读目标身上某 Buff 层数」 |
| 剩余时长 | float | public | 意图「读 Buff 剩余时间」 |
| 是否激活 | bool | public | 意图「目标是否有某 Buff」 |
| Buff 图标/名称 | UIInfo | public | 意图「Buff 图标/名称显示」 |
| 合并/互斥语义（merge/Tag 组） | 配置 | internal | 只属于本体定义，消费域不读写 |

## 引用方式（两通道）

| 通道 | 用法 | 适用域 |
|------|------|--------|
| **配置引用**（声明期） | ir 里 `hit_buff={buff_class}` / `PostBuffList` / `AddBuff` 引已有 Buff 类 | entity（武器命中）、combat-skill（技能 Task） |
| **运行时挂载**（当局） | `UGCPersistEffectSystem.AddBuffByClass(目标, BuffClass, 层)`（返回 nil=被拒铁证）；移除 `RemoveBuffByClass/RemoveBuffByTag` | 全域运行时 Lua |

## 引用规则

- 跨域要「挂/移除 Buff」→ 引用本契约 API，不复制 Buff 实现
- 要改 Buff 行为（时长/叠加/效果/钩子逻辑）→ 走 ugc-workflow-buff 域，不在消费侧改
- 字段扩展需声明（M8）：新增字段在 `_index.json.extension_log` 登记
