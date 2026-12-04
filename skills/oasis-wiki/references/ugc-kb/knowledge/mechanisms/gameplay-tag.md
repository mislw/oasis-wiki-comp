---
source_type: mechanism
module: ugc-gameplay/mechanism
title: GameplayTag 机制（Tag 注册/查询/匹配）
---

# 机制：gameplay-tag

> 引用方：全域。解决"Tag 怎么注册/查询/用于哪些场景"的问题。

---

## 运行时 API（实测验证）

| 操作 | API | 端 |
|------|-----|----|
| 获取 Tag 对象 | `UGCGameplayTagSystem.RequestGameplayTag(TagString)` | S/C |
| Tag 匹配（含子Tag） | `UGCGameplayTagSystem.MatchesTag(TagA, TagB, bExactMatch)` | S/C |
| Tag 是否合法 | `UGCGameplayTagSystem.IsValidTag(Tag)` / `IsUGCGameplayTag` | S/C |
| Tag 相等 | `UGCGameplayTagSystem.EqualsTag(TagA, TagB)` | S/C |
| ⭐ Actor 是否持有状态 | `UGCPersistEffectSystem.HasDynamicState(Actor, Tag)` | S/C |

> ⚠️ 判断 Actor 是否持有状态 Tag 用 `UGCPersistEffectSystem.HasDynamicState`（动态状态），不是 `ActorHasTag`（UGC API 库中不存在该方法）。

---

## Tag 注册

> ⚠️ NewGame1 实测修正：**UISlot 挂点 Tag（`UI.UISlot.*`）的注册文件是引擎侧 `UISlot.ini`**
> （`gameplay_tag_sources_list()` 实测 23 个来源中 `UI.UISlot.*` 全部 source=UISlot.ini），
> 自定义挂点用 `gameplay_tag_add(tag_name="UI.UISlot.Xxx", tag_source_name="UISlot.ini")`。
> 下方 `UGCGameplayTags.ini` 说法适用于工程级业务 Tag（部分 UGC 工程根目录确有此文件，如 TTopDown），
> 但 UISlot 域不归它管。

`UGCGameplayTags.ini`（或编辑器 `gameplay_tag_add`）：
```ini
+GameplayTagList=(Tag="PawnState.Action.MeleeAttack",DevComment="近战攻击")
```

运行时获取（不是注册）：
```lua
local tag = UGCGameplayTagSystem.RequestGameplayTag("PawnState.Action.MeleeAttack")
```

> ⚠️ 状态类 Tag 根层级是 `PawnState.*`（`State.*` 不存在， 实证，见 [[pawn-state]]）。

---

## 使用场景→配置方式

| 需求 | 配置位置 |
|------|---------|
| 标记角色状态 | 技能/Buff `ApplyTagGroup.ActiveTag`（真值见 [[pawn-state]]，旧 GrantTags 作废） |
| 技能释放条件 | Skill Config: RequiredTags / BlockedTags |
| 状态互斥 | ApplyTagGroup 四字段 → 详见 [[pawn-state]] |
| 输入→技能绑定 | `PersistClientStateComponent.InputActionSkillSlotPairs`（见 combat-skill 域 skill-input） |
| 被动触发过滤 | Passive Event TagFilter |

---

## 编辑器侧管理 API（官方 Wiki 合入）

| API | 签名 | 说明 |
|-----|------|------|
| `gameplay_tag_list` | `(query='', tag_source=None, parent=None, recurse=False)` | 树状浏览；query 同时匹配名称+中文注释（大小写不敏感）；每项 `{name, simple_name, comment, source, children}` |
| `gameplay_tag_get_info` | `(tag_name)` → dict | 单 Tag 详情 `{name, comment, source, is_valid, children}` |
| `gameplay_tag_sources_list` | `()` | 列所有 Tag 来源（Native / DefaultGameplayTags.ini / DataTable…） |
| `gameplay_tag_refresh_tree` | `()` | 外部 DataTable 重导入等变更后刷新同步 |
| `gameplay_tag_add` | `(tag_name, comment='', tag_source_name=None)` | 新增；**父级不存在自动创建中间层级**；返回 `{success, tag_name, error}`。⚠️ **`tag_source_name` 传引擎侧 ini（如 `PawnStateTags.ini`）会静默假成功**——返回 `success=true` 但 `gameplay_tag_get_info` 回读 `is_valid=false / source=None`。**不传**该参数（默认落 `DefaultGameplayTags.ini`），且新增后**必须回读 `gameplay_tag_get_info` 判定**，不看返回值 |
| `gameplay_tag_delete / rename` | — | 删除/重命名（编辑期） |

> Tag 名称以 `.` 分隔层级（`Item.Currency.Gold`）；根级 Tag 过滤可排除全部子 Tag。

| 伤害类型区分 | DamageTypeData.CurDamageType（枚举，非 Tag）→ 见 [[damage]] |

---

## 常用 Tag 前缀

| 前缀 | 用途 |
|------|------|
| `PawnState.Action.* / Movement.* / Debuff.* / Buff.* / Gun.* / Pose.* / Vehicle.*` | 角色状态（权威清单见 [[pawn-state]]） |
| `Skill.Slot.*` | 技能槽位（与 PESkillSlot 映射，见 combat-skill skill-input） |
| `Input.*`（如 Input.Attack.Light） | 输入绑定（与 InputAction 映射） |
| `UI.UISlot.*` | 主界面挂点（见 [[ugc-workflow-ui/knowledge/ui-component-templates]]） |

---

## 避坑

| ❌ | ✅ |
|----|----|
| 字符串硬比较 | `RequestGameplayTag` 获取引擎对象 |
| 精确匹配查父 Tag | 用 `MatchesTag(A, B, false)`（父子匹配） |
| 手动 Add/Remove 忘清理 | 用 `ApplyTagGroup.ActiveTag` 随技能/Buff 生命周期自动管理（旧 GrantTags 说法作废） |
| 编造 Tag 层级 | 先 `gameplay_tag_list(parent='PawnState')` 现查 |
| 信 `gameplay_tag_add` 的返回值 | 新增后必回读 `gameplay_tag_get_info`（指定引擎侧 `tag_source_name` 时尤其：返回成功但不落地） |