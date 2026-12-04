---
name: contract-player
description: 玩家实体的对外契约（公开字段窗口）。UI/技能等域可引用其 public 字段（血量/移速/等级），不碰玩家输入/相机内部特化。owner=ugc-workflow-gamemode（由 pawn 占位域移交，pawn 已停用）。
metadata:
 layer: knowledge-contract
 kind: contract
 entity: player
 owner: ugc-workflow-gamemode
---

# 玩家对外契约 · player.contract.md

> 读法列只给检索词，真实签名由 codegen 查 RAG / `ugc-knowledge-api`（单一真源 M3）。

## 公开字段（public）

| 字段 | 类型 | 可见性 | 语义 | 怎么读（检索词 → RAG） |
|------|------|--------|------|----------------------|
| 血量 | float | public | 当前生命值 | `GA 属性 GetGameAttributeValue Health` |
| 血量上限 | float | public | 生命上限 | `GA 属性 HealthMax` |
| 移速 | float | public | 移动速度 | `GA 属性 MoveSpeed` |
| 等级 | int | public | 玩家等级 | `玩家 等级 属性` |
| 阵营 | int | public | 阵营 ID | `玩家 阵营 GeneralCampID` |

## 内部特化（internal）

| 字段 | 类型 | 可见性 | 说明 |
|------|------|--------|------|
| 输入绑定 | struct | internal | 键位/输入映射，玩家域自管 |
| 相机配置 | struct | internal | 视角/相机臂，别域不碰 |

## 引用机制（本实体依赖，不拥有）
- `mechanisms/attribute.md`（GA 属性/公式）
- `mechanisms/damage`（受伤结算）
