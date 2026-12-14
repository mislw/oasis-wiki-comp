---
name: careat-attribute-library
description: CarEat 属性库三层结构：属性管理器只留基础属性、AttributeConfig 表配短名 key、Lua 映射表翻成引擎 key；2026-12-09 按策划战车属性列表落 10 项
metadata:
  node_type: memory
  type: project
  originSessionId: 3a137e73-4598-4a3b-bb7f-aef3187aa217
  modified: 2026-12-10T02:45:56.706Z
---

CarEat 属性库照赤壁的三层模式做的（2026-11-26 定稿）：**属性管理器只放基础属性，细分属性全在属性库里配，中间用一张 Lua 映射表翻成引擎 key。**

**第 1 层 属性管理器（Basic 组）**
- `Attack`（通用攻击力）。原来的 `CarAttack` / `MonsterAttack` 已删——属性挂在各自 actor 身上，战车和怪物用同一个 `Attack` 不会串。
- 血量用原生 `HealthMax`，不要自定义。
- **2026-12-09 新增 8 个**（全部 float、复制开启、`support_derived=true`、`attr_category=Undefined`）：`CriticalRate` 0~100、`CriticalDamage` 0~1000、`AttackPercent` 0~1000、`HealthPercent` 0~1000、`HealthRecover` 0~1亿、`AbsorbRate` 0~1000、`DropRate` 0~1000、`ForgeDamage` 0~1000。Character 组另有自定义 `CombatPower`（战力）。
- 建之前必须 `ue.ga_query_attr(name)` 逐个查撞名（跨 custom + native 全局唯一），本次 10 个逻辑名只 `att`/`hp` 复用已有 `Attack`/`HealthMax`，其余 8 个全空。

**第 2 层 AttributeConfig 表（策划配的地方）**
`Asset/Data/Table/Attribute/AttributeConfig`，结构 `Struct_AttributeConfig` **四个字段**：`AttributeKey` / `DisplayText` / `ValueType`（`AttrValueType` 枚举：Absolute=0 / Percent=1）/ `Category`（基础属性 / 特殊属性）。

**策划战车属性列表（2026-12-09 截图，已落表 10 行）**：

| 逻辑名 | 名称 | 数值类型 | 分类 | 引擎 key |
|---|---|---|---|---|
| att | 基础攻击力 | Absolute | 基础属性 | Attack |
| hp | 基础生命值 | Absolute | 基础属性 | HealthMax |
| crit | 暴击率 | Percent | 基础属性 | CriticalRate |
| crit_dmg | 暴击伤害 | Percent | 基础属性 | CriticalDamage |
| att_add | 攻击力加成 | Percent | 特殊属性 | AttackPercent |
| hp_add | 生命值加成 | Percent | 特殊属性 | HealthPercent |
| hp_up | 生命值恢复 | Absolute | 特殊属性 | HealthRecover |
| eat_rate | 吞噬倍率 | Percent | 特殊属性 | AbsorbRate |
| drop_rate | 掉落倍率 | Percent | 特殊属性 | DropRate |
| forge_dmg | 熔铸增伤 | Percent | 特殊属性 | ForgeDamage |

**策划给的公式（截图原文，尚未落到代码）**：
- 战车攻击力 = 基础攻击力 ×（1 + 攻击力加成）
- 战车生命值 = 基础生命值 ×（1 + 生命值加成）
- 战车伤害（暴击）= 战车攻击力 ×（1 + 熔铸增伤）× 技能倍率 × 暴击伤害
- 战车伤害（非暴击）= 战车攻击力 ×（1 + 熔铸增伤）× 技能倍率
- 动力核属性增加 = 基础属性配置 ×（1 + 吞噬倍率）

⚠️ 公式里的「技能倍率」没在属性列表里出现，暴击怎么判定（`crit` 满 100 必暴？随机数？）策划也没写——**接伤害公式前要问策划**。目前战斗侧只有炮塔 `GetShellDamage = Attack × fRatio/100`、碾压 `Attack × RamDamageRatio`，`Skill_CarCannon` 不读 Attack，`UGCGlobalDamageCalculation` 只做信号值倍率。

**第 3 层 映射表（`Script/GameConfigs/AttributeConfig.lua` 里的 `ATTRIBUTE_KEY_TO_ENGINE_KEY`）**
对外接口 `AttributeConfig.GetEngineKey(key)`，`CarLevelConfig.GetAttrKey` 转发它。`UGCPlayerController:AddCarAttr` 先翻译再累加，翻不到就打 `属性未接入消费 Key=xxx` 并返回（跟赤壁的警告同款）。

**业务表只填库 key**：`Car_Core.AttType` = `att|car_exp`，`Car_Level.AttType` = `att|hp`（两张表都是 `AttType|AttValue` 两列、`|` 分隔）。中文名走 `AttributeConfig.GetName`，不要在业务表里写中文。

## Car_Level 养成表（2026-12-10 改回通用属性列，对齐策划案 ④车型属性配置）

`Asset/Data/Table/Car/Car_Level`，`Struct_CarLevel` 现在是 **`Level` / `LevelName` / `AttType` / `AttValue` / `NeedExp`**：`LevelName` 是显示名（车型名+阶数，如「青铜战车1阶」），`AttType`/`AttValue` 恢复 `att|hp` + `10|1200` 的 key 对值写法，属性值仍是**到该等级的总值**，`NeedExp` 是升下一级的增量、末级 0。

- 字段名不能带下划线（`GetTableData` 会把 `Att_Type` 截成 `Att`），策划案里写 `Att_Type/Att_Value`，编辑器里必须是 `AttType/AttValue`；显示名用 FriendlyName=`Name`、VarName=`LevelName`，避免和行名 `Name` 冲突。
- 车型名只是名称：每 9 级换一个段位（青铜 1~9 阶 → 白银 1 阶…），车型差异走挂载点，跟 `CarModelConfig` 的车模无关；表目前只有 10 行，补齐阶数和车型常驻属性等策划后续给。
- 改表 Routine：`struct_remove_variable` 删列会清空该列数据（先 `data_table_as_json()` 备份），`struct_add_variable` 加列，`struct_move_variable_down` 调顺序，`data_table_modify_row` 回填，最后 `save_package()`。
- **远端 DS 读的是会话启动时上传的表副本**，改表后要重开 PIE；客户端 `GetTableData` 是即时读新表的（2026-12-10 实测客户端拿到新列、DS 还是旧列 `Attack/HP`）。

Lua 侧：
- `CarLevelConfig.Load()` 等级行 `{nLevel, szName, nNeedExp, tbAttr}`，`AttType|AttValue` 走已有的 `ParseAttrList`
- `UGCPlayerController:ApplyCarLevelAttr()` 把 `tbAttr` 按 key 合成一张表写进 `tbCarLevelAttr`，`ApplyCarAttr` 再翻引擎 key；`Attack/HealthMax` 按目标值覆盖，其他 key 走「基础值+加成」
- `tbCarAttrBonus` 仍是「动力核等额外来源的累加」，`AddCarAttr` 只服务动力核
- PIE 客户端实测（2026-12-10）：L1 读到「青铜战车1阶 / Need=100 / att=10;hp=1200」，ApplyCarLevelAttr 后 Attack=10、HealthMax=1200，与改表前一致

**PIE 实测（2026-12-09 DS 侧）**：开局 1 级 Attack=10 / HealthMax=51200（基础 50000+1200）；+700 经验 → 3 级余 300，Attack=45 / HealthMax=54200；吞 3 颗核 → Attack=48（等级 45 + 动力核 3），HealthMax 不变；再 +20000 顶满 10 级 → Attack=328（325+3）/ HealthMax=71000（50000+21000），Exp 停在 4230 不再涨。无 Lua 报错、无「属性未接入消费」警告。

**还没做的**：策划那五条公式里的「攻击力加成 `att_add` / 生命值加成 `hp_add` / 吞噬倍率 `eat_rate`」目前**没有任何代码读**——`ApplyCarAttr` 是纯加法，倍率属性建好了但没接进公式。

**旧 key 已清（2026-12-09 用户确认）**：`car_atk` / `car_hp` / `monster_atk` 三行从表和映射表都删了。删之前先把 `Car_Core` / `Car_Level` 的 `AttType` 从 `car_atk` / `car_hp` 迁到 `att` / `hp`（两边引擎 key 一样，换 key 不改数值）。`monster_atk` 是建库时的占位，怪物攻击实际走 [MonsterSpawner.lua:100](Script/Blueprint/Prefabs/MonsterSpawner.lua#L100) 直接写 `UGCAttributeGroup_Base_Attack`，从没经过属性库。
⚠️ 删 key 前必须全工程 DataTable 扫一遍实际引用（`ue.find_assets_by_class('DataTable', root)` + `data_table_as_json()` 搜 key），不能只看 Lua——业务表里的 key 是数据不是代码。

**表只剩策划那 10 行**，`ATTRIBUTE_KEY_TO_ENGINE_KEY` 也只有 10 条，一一对应。

**多属性格式（2026-11-26 加）**：`AttType` 和 `AttValue` 都支持 `|` 分隔，按位置一一对应，例如 `att|car_exp` 对 `1|10`。`car_exp` 是保留 key，表示加战车经验、不进属性系统，判断走 `CarLevelConfig.IsExpAttr`。为此 `Struct_CarCore` / `Struct_CarLevel` 的 `AttValue` 从 int 改成了 string，`Car_Core.ExpPerItem` 列删掉。**改结构体字段类型会清空该列数据**，改完必须重填。

**PIE 实测（2026-11-26）**：服务端 `AddCarAttr('car_atk', 5)` 后 `Attack` 10→15，客户端复制到 15；未知 key 正确打警告。**客户端直接调 AddCarAttr 写不进去**（属性服务端权威），验证必须走 `target=ds`。属性集蓝图新增属性后 `reloadlua` 不够，要 stop + start。**2026-12-09 实测**：`att` / `hp` / `crit` / `crit_dmg` / `att_add` / `hp_add` / `hp_up` / `eat_rate` / `drop_rate` / `forge_dmg` 十个 key 全部能读到引擎属性并写入；表里 ValueType 读出来是数字（0=Absolute / 1=Percent），Category 读出来是中文。

不做层级、不做求和：战车攻击力就是战车身上 `Attack` 自己的值（跟策划「基础攻击力 × (1+加成)」的口径还没对上，接公式时要重做这一层）。

`HealthMax` 别在自定义组再建同名属性——踩过，导出 lua 里会出现两处同名 key。

新增属性三步：属性管理器建 key（`ue.ga_add_attr`）→ `ue.ga_export_lua()` → 表里加一行短名 → 映射表挂上引擎 key。表里有、映射表没挂的 key，配了不生效。

资产真实路径带 `/CarEat/` 前缀，`ue.load_object` 要用 `resolve_asset` 拿到的完整 load_path。

相关 [[ugc-attribute-manager-mcp]]、[[ugc-userdefinedenum-edit-via-mcp]]、[[careat-exp-orb-drop-global-message]]、[[careat-car-upgrade-recon-2026-11]]。
