---
source_type: methodology
module: ugc-gameplay/mechanism
title: 实体类型查询（按 Tag 形状检测 / 类型判定六卡）
---

# 机制：entity-type（实体类型查询）

> ⚠️ 命名区分：本文件是 `UGCEntityTypeSystem`「按类型 Tag 检测/判型」的跨域机制，与 skill 包 `ugc-workflow-entity`（武器/近战/投掷/抛体域，那里的 entity 指 ShootWeaponEntity 武器实体）**无关**。做武器需求请走该 skill；做扫描/选目标/判型再读本文件。
>
> 引用方：capture-point 扫描 / guard-target 检测 / 技能目标选择。解决「按'类型标签'（而非 Class）批量检测场景实体」的问题。

---

## 1. 形状检测族（按 EntityTypeName 圈选）

| API | 参数要点 |
|-----|---------|
| `OverlapBoxByEntityType(WC, EntityTypeName, Location, HalfExtent, Rotation)` | 半尺寸缺省 {50,50,50} |
| `OverlapSphereByEntityType(WC, EntityTypeName, Location, Radius)` | 半径缺省 100 |
| `OverlapCapsuleByEntityType(WC, EntityTypeName, Location, Radius, HalfHeight, Rotation)` | 胶囊 |

→ 全部返回 `AActor[]`；WC 双端自适应（server=GameMode / client=LocalPC，gamepart-access.md §2 标准形）。

## 2. 类型判定族（单个 Actor 判型）

```lua
UGCEntityTypeSystem.IsActorOfEntityTypeByTag(Actor, EntityTypeTag)     -- 单 Tag 判定
UGCEntityTypeSystem.IsActorOfEntityTypeByTags(Actor, TagContainer)     -- 容器"之一"判定
UGCEntityTypeSystem.GetActorEntityTypeAsGameplayTag(Actor)         -- 反查类型 Tag
```

---

## 3. 与既有扫描的关系（选型）

| 需求 | 用 |
|------|-----|
| 按**类（Class）**圈选 | GetAllActorsOfClass / QueryByBoxMultiForObjects（capture-point §3 现役） |
| 按**类型 Tag** 圈选（同 Tag 跨多个类/资产） | **本机制**（更灵活：给不同资产打同一 EntityTypeTag 即可一次扫全） |
| 判"这个 Actor 是不是某类" | IsActorOfEntityTypeByTag（替代手查 Class 名） |

> 前置：目标 Actor 需在编辑器侧打实体类型 Tag；EntityTypeName 非法时返回空表（sample 的 Validate 兜底）。

---

## 关联机制

- `snippets/progression/capture-point.md`（gamemode）：Class 系扫描对照
- `guard-target`：目标类型判定
- `gameplay-tag`：Tag 体系底座
