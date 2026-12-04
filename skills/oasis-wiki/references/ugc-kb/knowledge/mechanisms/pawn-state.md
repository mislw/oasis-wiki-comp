---
source_type: methodology
module: ugc-gameplay/mechanism
title: 状态互斥机制（ApplyTagGroup/全局关系表/PawnState 层级/计数模型）
---

# 机制：pawn-state
> 需求词：状态 / 互斥 / 眩晕 / 变身状态 / 状态切换 / 打断

> 引用方：技能/Buff/怪物AI。解决"状态互斥怎么配/怎么在运行时操作"的问题。
> 状态存储在 `PersistBaseComponent`（角色侧实例为 `PersistClientStateComponent`）的 `CurrentDynamicState` 中。
> ⚠️ 编辑器实证 + 官方 Wiki（状态互斥_AI_Guide）双重裁决重写：`State.*` Tag 树不存在、`FBuffInfo` 不存在（真名 `FPEBuffInfo`）、`ApplyTagGroup` 四字段 schema 实锤。旧版 `State.*`/`GrantTags` 体系作废。
> 查询 Actor 状态：`UGCPersistEffectSystem.HasDynamicState`（Lua 全局，见运行时 API 表）；`UGCGameplayTagSystem.ActorHasTag` 在 UGC API 库中不存在勿用。
>
> ⭐ 写入形态规范单源：agent-profiles/skills/ugc-basic-editor-ops/knowledge/property-write-toolset.md（ObjectToolset 优先，含标量）。

---

## 真值速览（编辑器 schema 实证）

| 实体 | 真值 |
|------|------|
| Tag 层级 | `PawnState.*`（来源 `PawnStateTags.ini`）；`State.*` **不存在** |
| 技能互斥载体 | 技能 CDO 直属 `ApplyTagGroup : FGameplayTagGroups`；技能时间轴 Task `PESkillTask_DynamicStateChange` 的 `TagGroups` |
| Buff 互斥载体 | Buff CDO `BuffInfo : FPEBuffInfo` → 内含 `ApplyTagGroup`（EditDefaultsOnly，CDO 上设置） |
| 全局关系表 | `UDynamicStateTagRelationshipMapping`（DataAsset）`PETagRelationships` 数组 |
| 关系表挂载点 | `PersistBaseComponent.TagRelationshipMappingAsset` / `TagRelationshipOverride`（追加覆盖） |
| 关系条目 struct | `FDynamicStateTagRelationship`：`Tag` / `TagsToInterrupt` / `TagsToDisable` |
| 内置状态枚举 | `EPawnState`（55 项：Stun=32 / Frozen=45 / CastingSkill=49 / Dead=20…）；↔ Tag 映射 `UGCGameplayTag2StateMapping`（官方 Wiki 转述位于 DefaultGame.ini，trunk Survive/Config 未复现——**枚举值以 schema 实证为准**，映射细节按需查编辑器侧 ini） |

## PawnState.* 真实层级（常用子树）

| 子树 | 示例 | 说明 |
|------|------|------|
| `PawnState.Action.*` | MeleeAttack / Jump / Sprint / SwitchWeapon / Pick / UseConsumables / Vault / HoldGrenade / HoldWeapon / Battle / Build / PlayEmote | 动作占用型状态 |
| `PawnState.Movement.*` | Walking / Swimming / Flying | 移动状态 |
| `PawnState.Gun.*` | GunFire / GunADS / GunRelod(注意拼写) | 枪械状态 |
| `PawnState.Pose.*` | Stand / Crouch / Prone | 姿态 |
| `PawnState.Vehicle.*` | DriveVehicle / InVehicle / LeanOutVehicle | 载具 |
| `PawnState.ActivatingSkill.*` | Casting / Charging / Selecting / LostTomb | 玩法技能 2.0 激活态 |
| `PawnState.ActivatingPassiveSkill` | — | 被动技能激活 |
| `PawnState.Buff.*` | Invincible(无敌) / UnDetectable(不可追踪) / UnPerceptionable(不可感知) / Shielded / Poison | Buff 挂载态 |
| `PawnState.AddtiveState.*` | CreatingWeapon / HitBack / HitFly | 附加状态 |
| `PawnState.Dying` / `PawnState.Dead` / `PawnState.SwitchPP` | — | 濒死 / 死亡 / 切视角 |
| `PawnState.Debuff.*` | Dizzy(眩晕) / DisableHealing(禁疗) | CC 负面 |

> 词尾以 `gameplay_tag_list` 现查为准（Walking vs Walk 级别差异官方文档间也有出入）；`PawnState.Gun.GunRelod`/`FriendlyApha` 是引擎侧真实拼写。

> 禁止凭记忆编 Tag——先查：`ue.gameplay_tag_list(parent='PawnState.Debuff')`；中文注释搜索 `gameplay_tag_list('眩晕', recurse=True)`；没有就 `gameplay_tag_add` 新建。

## 预埋状态全表（官方 Wiki 30 项， 补录）

> 依据 `wiki/cjugcwiki/技能/Buff/属性/伤害/UGC角色预埋状态、属性说明.md:47-78`。与上面"常用子树"表互为补充——此表是**官方对外承诺的完整名单**，写死引用这些名字安全；子树表里引擎侧多出的项（如 `ActivatingSkill.*` 细分、`AddtiveState.*`）仍以 `gameplay_tag_list` 现查为准。

| Tag | 语义 | Tag | 语义 |
|---|---|---|---|
| `PawnState.Action.HoldGrenade` | 持有手雷 | `PawnState.Movement.Flying` | 飞行 |
| `PawnState.Action.HoldWeapon` | 持有武器 | `PawnState.Movement.Swimming` | 游泳 |
| `PawnState.Action.Jump` | 跳跃 | `PawnState.Movement.Walking` | 行走 |
| `PawnState.Action.MeleeAttack` | 近战攻击 | `PawnState.Pose.Crouch` | 蹲 |
| `PawnState.Action.Pick` | 拾取 | `PawnState.Pose.Prone` | 趴 |
| `PawnState.Action.Sprint` | 冲刺 | `PawnState.Pose.Stand` | 站 |
| `PawnState.Action.SwitchWeapon` | 切换武器 | `PawnState.SwitchPP` | 切换视角 |
| `PawnState.Action.UseConsumeables` | 使用消耗品（引擎拼写） | `PawnState.Vehicle.DriveVehicle` | 驾驶 |
| `PawnState.Action.Vault` | 攀爬 | `PawnState.Vehicle.InVehicle` | 在车上 |
| `PawnState.ActivatingSkill` | 主动技能激活 | `PawnState.Vehicle.LeanOutVehicle` | 载具探头 |
| `PawnState.Dead` | 死亡 | `PawnState.Buff.Invincible` | 无敌（无法造成伤害/被击退） |
| `PawnState.Dying` | 濒死 | `PawnState.Buff.UnDetectable` | 不可追踪（抛体追踪不到） |
| `PawnState.Gun.GunADS` | 瞄准 | `PawnState.Buff.UnPerceptionable` | 不可感知（怪物感知不到） |
| `PawnState.Gun.GunFire` | 开火 | `PawnState.Debuff.DisableHealing` | 禁疗 |
| `PawnState.Gun.GunRelod` | 换弹（引擎拼写） | `PawnState.Debuff.Dizzy` | 眩晕（无法移动/放技能/用武器） |

## 树状禁用范式（禁父 = 禁整组）

`PawnState.*` 是树结构，`HasDynamicState` 支持**父节点匹配**（查 `PawnState.Movement` 时处于 Walking 也返回 true），利用这一点做"组级门控"：

```lua
-- 例：禁止一切移动（Walk/Swim/Fly 全禁）——禁父节点即可，不必枚举三个子态
UGCPersistEffectSystem.SetDynamicStateDisabled(Actor, 'PawnState.Movement', true, true) -- bInterrupt=true 同时打断已有移动
-- 解禁：
UGCPersistEffectSystem.SetDynamicStateDisabled(Actor, 'PawnState.Movement', false)
```

| 想禁的组 | 禁用的父节点 | 备注 |
|---|---|---|
| 全部移动 | `PawnState.Movement` | Walk/Swim/Fly 整组 |
| 全部枪械动作 | `PawnState.Gun` | 开火/瞄准/换弹整组 |
| 全部动作类 | `PawnState.Action` | 跳/冲刺/拾取/换弹…整组 |
| 全部载具 | `PawnState.Vehicle` | 驾驶/乘坐/探头整组 |

⚠️ 与四字段的配合：树状禁用走"运行时 API 禁用"通道（`SetDynamicStateDisabled`）；若走 Buff/技能的 `DisableTag` 四字段，`DisableTag: ['PawnState.Movement']` 同样按父节点匹配拦"拥有这些 Tag 的技能/Buff"，但**不拦引擎内建行为**——禁引擎内建移动行为用运行时 API 或官方预埋语义（Dizzy 等）。

> 配套角色侧蓝图事件：进入/离开这些状态可覆写 `UGC_EnterPawnStateEvent / UGC_LeavePawnStateEvent`（→ `pawn-blueprint-events.md`）。

## EPawnState 枚举全表（54 值，编辑器反射确权 ）

> ⚠️ 这是 **C++ 枚举 EPawnState**（int 值），与上面的 **GameplayTag `PawnState.*` 树**是两套并存机制：Tag 树用于 HasDynamicState/禁用/互斥；枚举用于 `UGC_EnterPawnStateEvent` 等蓝图事件的参数判断。两套语义对应但不同名（枚举 Shoveling=滑铲、Tag 树无此项）。**写事件分支用枚举，写状态门控用 Tag。**

| 值 | 枚举名 | 语义 | 值 | 枚举名 | 语义 |
|---|---|---|---|---|---|
| 0 | Move | 移动中 | 28 | SwitchPP | 切换视角中 |
| 1 | Sprint | 冲刺中 | 29 | PlayEmote | 表情动作中 |
| 2 | Shoveling | 滑铲中 | 30 | MagicDance | 魔力舞中 |
| 3 | ProneMove | 匍匐移动中 | 31 | Build | 建造中 |
| 4 | Stand | 站立中 | 32 | Stun | 晕眩中 |
| 5 | Crouch | 蹲伏中 | 33 | Zombie | 异变中 |
| 6 | Prone | 匍匐中 | 34 | DetectPaintDecal | 检测喷漆 |
| 7 | Jump | 跳跃中 | 35 | Imprisonment | 监禁中 |
| 8 | GunFire | 枪械开火中 | 36 | StunBurnNag | — |
| 9 | GunReload | 枪械换弹中 | 37 | GiftCanGive | 可以给予礼物 |
| 10 | GunADS | 枪械瞄准中 | 38 | GiftGiving | 给予礼物中 |
| 11 | GunBolt | 枪械拉栓中 | 39 | GiftReceiving | 接收礼物中 |
| 12 | Picth | 侧身中（引擎拼写） | 40 | Revival | 重生中 |
| 13 | SwitchWeapon | 切换武器中 | 41 | AirAttackLocator | 空袭定位仪 |
| 14 | Pick | 拾取中 | 42 | ControlUnmannedVehicle | 控制无人车中 |
| 15 | MeleeAttack | 近战攻击中 | 43 | BattleDance | 斗舞中 |
| 16 | HoldGrenade | 握持投掷物中 | 44 | OperatingMachine | 操作机枪中 |
| 17 | Save | 救助队友 | 45 | Frozen | 冻结中 |
| 18 | UseConsumables | 使用消耗品 | 46 | RemoteControlPawn | 遥控 Pawn |
| 19 | Dying | 正在被淘汰 | 47 | WeaponAccPrepare | 聚能步枪聚能准备 |
| 20 | Dead | 已被淘汰 | 48 | Interacting | 交互中 |
| 21 | DriveVehicle | 驾驶载具中 | 49 | CastingSkill | 使用技能中 |
| 22 | InVehicle | 在载具中 | 50 | Carring | 背负中（引擎拼写） |
| 23 | LeanOutVehicle | 载具探身中 | 51 | CustomFlying | 自定义飞行 |
| 24 | Swim | 游泳中 | 52 | DoubleVault | 合作攀爬 |
| 25 | InParachute | 跳伞中 | 53 | FastDraw | 快速拔枪状态 |
| 26 | Vault | 攀爬中 | 54 | __MAX | State 数量 |
| 27 | InPlane | 在飞机上 | | | |

> 💡 `ControlUnmannedVehicle(42)`/`RemoteControlPawn(46)` 枚举存在 ≠ 遥控载具 API 可用（→ `vehicle.md` §9 边界）；`CustomFlying(51)` 对应自定义飞行移动（→ `movement.md` GMP 范式）。

## 互斥语义（打断 vs 禁用 vs 同时存在）

| 关系 | 含义 |
|------|------|
| **打断（Interrupt）** | A 打断 B：激活 A 时若处于 B，**立刻打断 B 的进行及行为**（如技能打断蹲→立刻站起来） |
| **禁用（Disable）** | A 禁用 B：激活 A 时**无法激活** B。**禁用不包含打断**（UGC36 修改）——已处于 B 不会被打断 |
| 未配关系 | **同时存在**（可一边移动一边放技能） |

**互斥配置限制矩阵**（和平固有状态之间不能互配）：

| | 和平基础状态 | 技能 | UGC自定义 |
|-|------------|------|----------|
| 和平基础状态 | ❌ | ✅ | ✅ |
| 技能 | ✅ | ✅ | ✅ |
| UGC自定义 | ✅ | ✅ | ✅ |

## 四字段语义（schema ToolTip 原文）

| 字段 | 中文显示名 | ToolTip 语义 |
|------|-----------|-------------|
| `BlockTag` | 阻碍Tag | 当角色身上有这些 Tag 时**技能不能激活，Buff 不能挂载**（挂载前拦截） |
| `ActiveTag` | 附加Tag | 激活技能或挂载 Buff 后**加给角色**附加这些 Tag |
| `InterruptTag` | 打断Tag | 激活技能或挂载 Buff 后**中断**附加了这些 Tag 的技能/Buff（清已有） |
| `DisableTag` | 禁用Tag | 激活技能或挂载 Buff 后**无法使用**拥有这些 Tag 的技能/Buff（拦后续） |

> CC 效果（眩晕等）通常 **InterruptTag + DisableTag 都要配**——禁用不包含打断，只禁不清已有效果。

## 配置示例（编辑器 Python）

```python
# ⭐ 写法（新规范）：Tag 容器/数组直赋被 Strict 守卫拦，一律走 ObjectToolset
from toolset_proxy import ToolsetProxy
obj_ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')

# ① 技能 CDO 直属 ApplyTagGroup（❌ 旧：x.ApplyTagGroup.BlockTag = ['PawnState.Dying'] 等四行数组直赋）
obj_ts.SetProperties(InstancePath=x.get_path_name(),
  ValuesJson='{"ApplyTagGroup": {"BlockTag": ["PawnState.Dying"],'
        ' "ActiveTag": ["PawnState.ActivatingSkill.Casting"],'
        ' "InterruptTag": ["PawnState.Action.MeleeAttack"],'
        ' "DisableTag": ["PawnState.Action.SwitchWeapon"]}}')

# ② Buff CDO：BuffInfo.ApplyTagGroup（FPEBuffInfo，EditDefaultsOnly → CDO 上设置；改完 save_package() 不 compile）
obj_ts.SetProperties(InstancePath=buff_cdo.get_path_name(),
  ValuesJson='{"BuffInfo": {"ApplyTagGroup": {"BlockTag": ["PawnState.Dying"]}}}')
# ❌ 旧：buff_cdo.BuffInfo.ApplyTagGroup.BlockTag = ['PawnState.Dying']

# ③ 技能时间轴 Task（PESkillTask_DynamicStateChange，DisplayName"动态状态变化"）
track  = json.loads(ue.pskill_add_task_track('CastSkill'))['track_index']
section = json.loads(ue.pskill_add_task_section('CastSkill', track, 'PESkillTask_DynamicStateChange', 0.0, 2.0))['section_index']
task = ue.pskill_get_task('CastSkill', track, section)
# ❌ 旧（低层 set_field 路径，绕过 Toolset 全部校验，已非默认写法）：
#  tag = ue.UScriptStruct(ue.find_struct('GameplayTag')); tag.TagName = 'PawnState.Action.Sprint'
#  task.TagGroups.DisableTag.set_field('GameplayTags', [tag])
# ✅ 新：Tag 容器直接写 TagName 字符串数组（一次原子写）
obj_ts.SetProperties(InstancePath=task.get_path_name(),
  ValuesJson='{"TagGroups": {"DisableTag": ["PawnState.Action.Sprint"]}}')
# ⚠️ Tag 必须已注册，否则整个属性被拒并收到 ToolsetWarning（tag 树查询走 ue.gameplay_tag_list）
# ⚠️ 该 Task 因阻碍Tag/拥有Tag导致 Apply 失败时会调 DeActivateSkill（打断技能本身）
# ⚠️ LifeModeMutex_NotDeactivated：不支持"Task不还原"生命周期

# ④ 全局关系表（DataAsset，对该角色所有技能/Buff 生效——慎用）
asset = ue.load_object('DynamicStateTagRelationshipMapping',
            '/Game/UGC/UGCGame/Skill/TagRelationShip/DA_UGCTagMappingTemplate')
# ❌ 旧（TArray<Struct> 快照 append + 整体赋回，Strict 守卫拦）：
#  item = ue.UScriptStruct(ue.find_struct('DynamicStateTagRelationship'))
#  item.Tag = 'PawnState.Debuff.Dizzy'; item.TagsToInterrupt = [...]; item.TagsToDisable = [...]
#  rels = list(asset.PETagRelationships); rels.append(item); asset.PETagRelationships = rels
# ✅ 新：数组全量替换——先 GetProperties 回读既有条目，再把「旧条目 + 本条」一次写回
obj_ts.SetProperties(InstancePath=asset.get_path_name(),
  ValuesJson='{"PETagRelationships": ['
        '{"Tag": "PawnState.Debuff.Dizzy",'
        ' "TagsToInterrupt": ["PawnState.ActivatingSkill", "PawnState.Action.MeleeAttack"],'
        ' "TagsToDisable": ["PawnState.Action", "PawnState.ActivatingSkill"]}]}')
# ⚠️ 全量替换语义：不带上既有条目 = 丢数据；追加多条必须先回读再拼接
asset.get_outer().save_package()     # save_package 是 UPackage 对象方法
# 角色侧挂载（对象引用，同样走 ObjectToolset 写）：
#  persist_comp.TagRelationshipMappingAsset = mapping_asset
#  或 persist_comp.TagRelationshipOverride = [单条]（EditDefaultsOnly，在预设表基础上追加覆盖）
# ⚠️ 字段名以 ue_read queries=["schema:DynamicStateTagRelationshipMapping?level=full"] 为准
```

> 默认预设表：`/Game/BluePrints/Core/DefaultDynamicStateRelationship`——未配置时自动加载。
> 查已存盘 DataAsset 路径用 `ue.resolve_asset('资产名')` 拿 load_path，禁止猜路径。

## 运行时 API（Lua）

**⚠️ 两套 API 不能混用**：`UGCPersistEffectSystem` 用 GameplayTag 字符串；`UGCPlayerPawnSystem` 用 `EPawnState` 枚举（`EPawnState.Sprint`）。技能轨道条件 `PESkillCondition_ActorHasState` 走 GameplayTag（`'PawnState.Pose.Stand'`）。

**UGCPlayerPawnSystem（枚举制，快捷状态操作）**：

```lua
UGCPlayerPawnSystem.HasPawnState(PlayerPawn, EPawnState.Sprint)     -- 查询（双端）
UGCPlayerPawnSystem.EnterPawnState(PlayerPawn, EPawnState.CastingSkill) -- 进入
UGCPlayerPawnSystem.LeavePawnState(PlayerPawn, EPawnState.CastingSkill) -- 离开
UGCPlayerPawnSystem.DisabledPawnState(PlayerPawn, EPawnState.Jump, true) -- 禁用（仅服务器）
UGCPlayerPawnSystem.SetIsInvincible(PlayerPawn, true)          -- 无敌（仅服务器）
```

**UGCPersistEffectSystem（Tag 制）**——计数模型：多次 `EnterDynamicState` 同一 Tag **累积计数**；`LeaveDynamicState` 默认移除 1 次计数（`bLeaveAll=true` 清全部）；计数归 0 才真正离开（Leave 事件也归 0 后才触发）。

| 操作 | API |
|------|-----|
| 进入状态（累积计数） | `UGCPersistEffectSystem.EnterDynamicState(Actor, TagName)` |
| 离开状态（默认移除 1 次） | `UGCPersistEffectSystem.LeaveDynamicState(Actor, TagName, bLeaveAll?)` |
| 打断状态（移除全部计数+抛打断事件） | `UGCPersistEffectSystem.InterruptDynamicState(Actor, TagName)` |
| 禁用/解除（bInterrupt=true 时同时打断） | `UGCPersistEffectSystem.SetDynamicStateDisabled(Actor, TagName, bDisabled, bInterrupt?)` |
| 重置禁用计数 | `UGCPersistEffectSystem.ResetDynamicStateDisabled(Actor, TagName)` |
| 状态组检查/应用 | `UAEClosure_PersistEffectSkillStaticFunction.CanApplyTagGroups / TryApplyTagGroups / TryUnapplyTagGroups(Actor, TagGroups)` |

**组件方法查询**（`PersistComp = Actor:GetPersistBasecomponent()`）：

| API | 说明 |
|-----|------|
| `PersistComp:HasDynamicState(Tag)` | 拥有查询，**支持父节点匹配**（查 A.B.C 时 A 也返回 true） |
| `PersistComp:HasDynamicStateExact(Tag)` | 精确查询（不支持父匹配） |
| `PersistComp:IsDynamicStateDisabled(Tag)` | 是否被禁用 |
| `PersistComp:GetDynamicStateCount(Tag, false)` | 状态计数 |

**打断 vs 离开的语义区别**：打断=外部被动移除，技能监听 Tag 打断会触发技能中断施法；离开=主动移除，一般不中断施法。

**状态事件委托**（`AddInstance` 监听）：

```lua
PersistComp.DynamicStateEnterHandle:AddInstance(self.OnStateEnter, self)    -- (PersistComp, DynamicState)
PersistComp.DynamicStateLeaveHandle:AddInstance(self.OnStateLeave, self)    -- 计数归 0 后才触发
PersistComp.DynamicStateInterruptedHandle:AddInstance(self.OnStateInterrupted, self)
PersistComp.DynamicStateDisabledChangedHandle:AddInstance(self.OnDisabledChanged, self) -- (PersistComp, State, bNewDisabled)
```

> ⚠️ 状态默认同步到客户端（客户端可查询）；使用 FastReplicate——**热更可能导致 Tag 顺序错乱，需配置热更白名单**。
> ⚠️ 若某些 PawnState 的互斥未配置却生效——主干逻辑写死的（PawnState 枚举互斥写死在主干，Tag 映射见 `DefaultGame.ini: UGCGameplayTag2StateMapping`）。

## 避坑

| ❌ | ✅ |
|----|----|
| 编造 `State.*` Tag（树不存在） | 用 `PawnState.*` 真实树，先 list 后写 |
| `FBuffInfo.GrantTags/InterruptTags/BlockTags`（struct 不存在） | 技能 CDO `ApplyTagGroup` / Buff `BuffInfo.ApplyTagGroup`（FPEBuffInfo）四字段 |
| 认为"禁用包含打断" | UGC36 起**禁用不含打断**，CC 要 InterruptTag+DisableTag 都配 |
| Leave 当打断用（技能不中断） | 打断用 `InterruptDynamicState`（抛打断事件）；主动结束用 Leave |
| 多次 Enter 后一次 Leave 就以为离开了 | 计数模型：Enter/Leave 成对或 `bLeaveAll=true` |
| 全局关系表当单技能开关用（影响全角色全部技能） | 单技能需求用自身 ApplyTagGroup |
| 关系表/条件数组 append 后不赋回 | TArray 快照整体赋回（editor-ops common-pitfalls） |
| 编造 DataAsset 路径 | `ue.resolve_asset('名')` 反查 load_path |

## 关联机制

- `blackboard-selection`：PawnState/Tag 作为"状态型数据载体"的选型定位（vs BT 黑板/Rep 变量）
- `pawn-blueprint-events`：状态进出的角色蓝图事件入口（UGC_EnterPawnStateEvent / UGC_LeavePawnStateEvent）
