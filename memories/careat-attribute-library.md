---
name: careat-attribute-library
description: CarEat 属性库三层结构：属性管理器只留基础属性、AttributeConfig 表配短名 key、Lua 映射表翻成引擎 key
metadata:
  node_type: memory
  type: project
  originSessionId: 3a137e73-4598-4a3b-bb7f-aef3187aa217
  modified: 2026-11-26T06:19:09.876Z
---

CarEat 属性库照赤壁的三层模式做的（2026-11-26 定稿）：**属性管理器只放基础属性，细分属性全在属性库里配，中间用一张 Lua 映射表翻成引擎 key。**

**第 1 层 属性管理器（Basic 组，只有 1 个自定义属性）**
- `Attack`（通用攻击力）。原来的 `CarAttack` / `MonsterAttack` 已删——属性挂在各自 actor 身上，战车和怪物用同一个 `Attack` 不会串。
- 血量用原生 `HealthMax`，不要自定义。

**第 2 层 AttributeConfig 表（策划配的地方）**
`Asset/Data/Table/Attribute/AttributeConfig`，结构 `Struct_AttributeConfig` 三个字段：`AttributeKey` / `DisplayText` / `ValueType`。`SortOrder`、`Icon`、`ParentKey` 都删了。
现有三行：`car_atk`（战车攻击力）、`car_hp`（战车生命上限）、`monster_atk`（怪物攻击力）。

**第 3 层 映射表（`Script/GameConfigs/AttributeConfig.lua` 里的 `ATTRIBUTE_KEY_TO_ENGINE_KEY`）**
```
car_atk → Attack
car_hp  → HealthMax
monster_atk → Attack
```
对外接口 `AttributeConfig.GetEngineKey(key)`，`CarLevelConfig.GetAttrKey` 转发它。`UGCPlayerController:AddCarAttr` 先翻译再累加，翻不到就打 `属性未接入消费 Key=xxx` 并返回（跟赤壁的警告同款）。

**业务表只填库 key**：`Car_Core.AttType` = `car_atk`，`Car_Level.AttType` = `car_atk` / `car_hp`。中文名走 `AttributeConfig.GetName`，不要在业务表里写中文。

**多属性格式（2026-11-26 加）**：`AttType` 和 `AttValue` 都支持 `|` 分隔，按位置一一对应，例如 `car_atk|car_exp` 对 `1|10`。`car_exp` 是保留 key，表示加战车经验、不进属性系统，判断走 `CarLevelConfig.IsExpAttr`。为此 `Struct_CarCore` / `Struct_CarLevel` 的 `AttValue` 从 int 改成了 string，`Car_Core.ExpPerItem` 列删掉。**改结构体字段类型会清空该列数据**，改完必须重填。

**PIE 实测（2026-11-26）**：服务端 `AddCarAttr('car_atk', 5)` 后 `Attack` 10→15，客户端复制到 15；未知 key 正确打警告。**客户端直接调 AddCarAttr 写不进去**（属性服务端权威），验证必须走 `target=ds`。

不做层级、不做求和：战车攻击力就是战车身上 `Attack` 自己的值。

`HealthMax` 别在自定义组再建同名属性——踩过，导出 lua 里会出现两处同名 key。

新增属性三步：属性管理器建**基础** key（`ue.ga_add_attr`）→ 表里加一行短名 → 映射表挂上引擎 key。表里有、映射表没挂的 key，配了不生效。

资产真实路径带 `/CarEat/` 前缀，`ue.load_object` 要用 `resolve_asset` 拿到的完整 load_path。

相关 [[ugc-attribute-manager-mcp]]、[[careat-exp-orb-drop-global-message]]。
