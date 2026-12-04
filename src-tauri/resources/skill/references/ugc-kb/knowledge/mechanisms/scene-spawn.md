---
source_type: methodology
module: ugc-gameplay/mechanism
title: 刷怪机制（Spawner 三件套/控制模式/波次流程/自适应难度公式）
---

# 机制：scene-spawn（跨域知识 · 被 domain 的 references.mechanisms 引用，不抄）
> 需求词：刷怪 / 出怪 / 刷怪点 / 怪物刷新 / 出生套数值
>
> 触发档位与域归属（谁触发刷新 / 谁摆点位 / 谁配内容）见 `spawn-refresh-chain.md`，本文不重复。

> 场景生成/刷怪机制：刷怪三件套（怪物组表/刷怪点/刷怪管理器）、刷怪点控制模式、怪物类型配置、波次流程、运行时刷怪 API、选型决策。
> 引用方：怪物/物品/场景。解决"怪怎么刷、在哪刷、刷什么、按什么节奏刷"的选型问题。

---

## 1. 刷怪三件套（L1 总览）

```
刷怪 = 三件套组合（可只用一个）
├── 怪物组表（MobGroupTable）   → 表格数据驱动：怪物类别 + 概率 + 出生属性
├── 刷怪点（BP_UGCMobSpawner）   → 指定刷新位置 + 数量；可单独运作
└── 刷怪管理器（BP_UGCMobSpawnerManager）→ 构建波次流程，控制多个刷怪点
```

| 组件 | 类 | 作用 |
|------|-----|------|
| 怪物组表 | UE 表格资产（`CreateMobGroupTable` 创建） | 用表格数据驱动刷怪（怪物类别 + 概率 + 出生属性） |
| 刷怪点 | 继承 `BP_UGCMobSpawner` | 指定刷新位置 + 数量；可单独运作 |
| 刷怪管理器 | 继承 `BP_UGCMobSpawnerManager` | 构建波次流程，控制多个刷怪点 |

---

## 2. 刷怪点控制模式（枚举）

| 模式 | 说明 |
|------|------|
| 管理器控制 | 需管理器引用才刷怪 |
| 最大数量控制 | 存活 < 最大存活数量才刷；死一个补一个 |
| 无控制 | 自动刷怪，不受控 |

---

## 3. 刷怪点怪物类型配置（三种）

| 模式 | 说明 |
|------|------|
| 怪物蓝图 | 直接指定蓝图路径（`MobConfig.ConfigMode = 0`，`MobConfig.MobClass` 指定） |
| 怪物组表 | 用怪物组 ID（表格数据驱动） |
| 自定义 | 覆写 `CustomSpawnMob` 自定义生成逻辑 |

---

## 4. 刷怪管理器波次

启动方式（三选一）：
- 关卡加载自动启动
- 事件触发（GMP 事件）
- 手动调用 `StartSpawnerManager()`

波次按列表次序触发，每个波次可配：

| 波次配置项 | 说明 |
|-----------|------|
| 刷怪点 | 本波次驱动的刷怪点集合 |
| 覆盖怪物类型配置 | 覆盖刷怪点默认怪 |
| 波次开始条件 | `LastWaveEnd`（上一波结束）/ `AllMobDie`（全灭） |
| 延迟开始时间 | 波次间隔 |

---

## 5. 刷怪点 CDO 字段（BP_UGCMobSpawner 子蓝图）

> 子蓝图预置 CDO + 挂 Lua，所有场景实例自动继承。

| 字段 | 含义 |
|------|------|
| `MobConfig.ConfigMode` | 0=蓝图配置（MobClass 指定）；Custom=自定义（走 CustomSpawnMob） |
| `MobConfig.MobClass` | 怪物类型（ConfigMode=0 时） |
| `bNeedSpawnerManager` | ⚠️ **已废弃**（源码标注"请使用 SpawnerContrMode"）；False=独立运作，不依赖管理器 |
| `SpawnerContrMode` | 控制模式三值（见 §2）；独立运作档见 `spawn-refresh-chain.md` |
| `bUseNavMesh` | True=NavMesh 选点 |
| `Range` | 生成半径（cm） |
| `Height` | 高度范围（cm） |
| `RandomRotYaw` | 随机朝向 |
| `bTraceGround` | 贴地 |
| `MaxAliveCount` | 区域存活上限（需 `SpawnerContrMode = MaxCountLimit`） |
| `MinSpawnCount` / `MaxSpawnCount` | **总量**区间；设 0 = 不自动刷（等 Lua 调 `SpawnMob` 或管理器驱动） |
| `MobCountPerSpawn` | **单次**刷怪数量 |
| `SpawnCD` | **两批之间**的间隔（秒） |

> ⛔ **勘误（反射实证）**：本表原列 `CampID` 一行（"-1=Lua 动态设置阵营"）——**该字段不在刷怪点上**。
> `schema:UGCMobSpawner?filter=Camp` 返回空；阵营值实际来自**怪物组表的出生参数** `FUGCMobSpawnConfig.SpawnParam.CampID`
> （`UGCMobSpawner.cpp:64` 由 `InitializeActor` 读取 `SpawnConfig.SpawnParam.CampID` 后调 `SetGeneralCampID`）。
> 刷怪点自身改阵营须走 Lua 运行时，不要在刷怪点 CDO 上找这个字段。
>
> ⛔ **配这个 `CampID` 时别写 1**：角色/玩家阵营默认 = 1（队伍映射首队），怪配 1 ⇒ 同阵营 `Same` ⇒ 不索敌/打不出伤害，
> 且全程无报错（静默）。**怪阵营默认给 0**（显式写；与玩家天然异阵营，DA 默认关系 `Enemy`）。详见 monster 域 `camp-relation.md`。

---

## 6. 运行时刷怪 API（⭐ RAG 实测完整签名）

> 全部来自 `UGCGenericCharacterSystem`（旧 `UGCMobPawnSystem.SpawnMob` 已废弃）。均服务器端。

| API | 签名 | 返回 | 用途 |
|-----|------|------|------|
| ⭐ 单点刷怪 | `SpawnGenericCharacter(WorldContextObject, GenericCharacterClass, Location, Rotation)` | AActor | 指定位置刷 1 个怪 |
| 范围刷怪 | `RangeSpawnGenericCharacters(WorldContextObject, Class, Location, Rotation, Range, HeightRange, Count)` | table | 圆形范围刷 N 个 |
| ⭐ 定时循环刷怪（波次核心） | `RangeSpawnGenericCharactersOnTime(WorldContextObject, Class, Location, Rotation, Range, HeightRange, MinSpawnCountPerLoop, MaxSpawnCountPerLoop, LoopTimes, IntervalMinTime, IntervalMaxTime, FirstDelayTime, Callback, CallbackSelf)` | — | 每隔一段时间刷一波 |
| 怪物组单点 | `SpawnGenericCharacterByGroup(WorldContextObject, GroupID, Location, Rotation)` | AActor | 按怪物组表 ID 刷 |
| 怪物组范围 | `RangeSpawnGenericCharactersByGroup(WorldContextObject, GroupID, Location, Rotation, Range, HeightRange, Count)` | table | 怪物组范围刷 |
| 怪物组定时 | `RangeSpawnGenericCharactersByGroupOnTime(...)`（同 OnTime 参数） | — | 怪物组定时循环 |
| 强制杀怪 | `KillGenericCharacter(GenericCharacter)` | — | 强制杀死（清怪/重置） |

**刷怪点内部刷怪**：`BP_UGCMobSpawner` 基类方法（非全局 API），管理器走 `SpawnerGroup` + `TrySpawnMonster`（见 DefendOasis 官方模板 `BP_DOMonsterSpawnerManager`）。

**怪物属性设置**（出生时套数值）：
```lua
UGCAttributeSystem.SetGameAttributeValue(Mob, UGCNativeGameAttributeType.Character_HealthMax, FixedHealth)
UGCAttributeSystem.SetGameAttributeValue(Mob, UGCNativeGameAttributeType.Character_Health, FixedHealth)
```

**消息**：`Messages.UGC.MobSpawner.AllMobDie`（全灭，回调 MobPawn）/ `Messages.UGC.MobPawn.PostBeKilled`（怪物死亡，回调 MobPawn,Killer）。

### 6.1 ⭐ 波次数值公式（自适应难度，源自 DefendOasis 官方模板）

```lua
-- 每只怪出生时，按当前波次 + 玩家强度自适应套数值
local PlayerNum = math.max(1, UGCGameSystem.GetPlayerNum(true))
local FixedHealth = (BaseHealth + TotalPlayerAttack / PlayerNum + TotalSkillLevel) * (1 + CurrentRound * HealthParam)
local FixedAttack = BaseAttack * (1 + CurrentRound * AttackParam)
UGCAttributeSystem.SetGameAttributeValue(Mob, UGCNativeGameAttributeType.Character_HealthMax, FixedHealth)
UGCAttributeSystem.SetGameAttributeValue(Mob, UGCNativeGameAttributeType.Character_Health, FixedHealth)
```

> 说明：`HealthParam`/`AttackParam` 是每种怪的血量/攻击成长系数（如 1.0 = 每波翻倍），`CurrentRound` 是当前波次。这就是"自适应难度"的官方实现。

> ⚠️ **废弃 API**：`UGCMobPawnSystem.SpawnMob / RangeSpawnMobs / SpawnMobByMobGroup` 已 deprecated，提示改用 `UGCGenericCharacterSystem.SpawnGenericCharacter`。

---

## 7. 选型决策树

```
刷怪规模与编排复杂度？
├─ 单个/少量怪，无固定点位 → 全局 API SpawnGenericCharacter（最简）
├─ 固定点位批量，独立运作 → 刷怪点（BP_UGCMobSpawner 子蓝图 + CDO + 场景摆实例）
├─ 多种怪按概率/属性驱动 → 怪物组表（MobGroupTable）
└─ 波次流程（一波接一波/全灭再刷）→ 刷怪管理器（BP_UGCMobSpawnerManager）
```

**关键机制（实测蒸馏）**：刷怪点蓝图 CDO 的 `MobClass` 通常为 **None**——**刷哪种怪在场景实例层逐个配置**（`world.actor_spawn` 后对实例写），管理器无 MobConfig。**量产多怪 = 摆多个 spawner 实例各配各的怪，不是建多个 spawner 蓝图**。

---

## 8. 环境前置（缺一不可）

- NavMesh 烘焙（怪物寻路/刷怪选点依赖）
- AIWorldVolume
- GameMode 配 `ESS_Navigation` / `ESS_MonsterCrowdMove` 组件

---

## 9. 避坑速查

| 坑 | ❌ 错误 | ✅ 正确 |
|----|---------|---------|
| 刷怪 API | 用 `UGCMobPawnSystem.SpawnMob` | `UGCGenericCharacterSystem.SpawnGenericCharacter`（旧 API 已废弃） |
| 最大数量控制 | 最大存活数量 ≥ 最小生成数量 | 最大存活数量需 **<** 最小生成数量 |
| 量产多怪 | 建 N 个 spawner 蓝图 | 建 1 个 spawner 蓝图 + 摆 N 个实例各配各的 MobClass |
| 路点巡逻 | 直接勾选 | 路点功能未完成 UGC 化，需继承刷怪点 + 加 `STSpawnerWayPoint` 组件 |
| 刷怪点 CDO MobClass | 期望 CDO 里有怪 | CDO 通常 None，怪在场景实例层配 |

---

## 刷物点 Actor 的防重复刷守卫（Template_SpawnItem 官方范式， ）

场景摆放的刷物点 BeginPlay 刷物时，**客户端实例必须自毁**，杜绝双端重复刷：

```lua
function SpawnActor:ReceiveBeginPlay()
  if not self:HasAuthority() then
    self:K2_DestroyActor()   -- 客户端实例自毁（Actor 复制到双端，刷物只留 server 一份执行）
    return
  end
  local ItemList = DropItemConfig.GetDropItems(DropItemConfig.ItemKey.RandomItem, self.DropItemGroup)
  UGCDropItemMgr.SpawnItems(ItemList, self:K2_GetActorLocation(), self:K2_GetActorRotation(), 0)
end
```

> 适用于：一切"场景 Actor 在 BeginPlay 做服务器专属动作"的场景（刷物/刷怪点/区域初始化）。怪物 Spawner 三件套同理受此约束。

---

## 假人玩家系统（UGCFakePlayerSystem， 源码 33 行全读）

```lua
-- 生成假人（服务器；⚠️ 不是"生成 pawn"——本质是注册 AIPlayerKey + 入队缓存，
-- pawn 由 GameMode 的 AIProbe 数据管线/AIController 生成，AIProbe 需在编辑器 GameMode DataManager 中配置）
local AIKey = UGCFakePlayerSystem.GetRandomAIPlayerKey()  -- 内部 = ScriptGameplayStatics.GetRandomAIPlayerKey()
UGCFakePlayerSystem.SpawnFakePlayer(AIKey, TeamID)     -- TeamID 可选；内部 SetAITeamIDCache + GameMode:NotifyNewAIPlayerEnter
-- 销毁
UGCFakePlayerSystem.DestroyFakePlayer(AIKey)        -- 内部 = UGCBlueprintFunctionLibrary.DestroyFakePlayer(GameMode, key)
```

- 用途：单人调试陪玩 / 凑局测试 / 队伍平衡实验（team-camp.md 的 GetAIPlayerKeysByTeamID 返回的就是假人队列）；
- 前置：GameMode DataManager 的 **AIProbe 数据**里配置 AIController——没配置只注册 Key 不出人；
- 假人与真人共用队伍 API（六族 GetXxxByTeamID 返回里两者分列）。

## 定时刷新点范式（补录，源 CG030 表现层蒸馏）

"点位定时刷新可见物"的两种节奏（与刷怪三件套正交——那是刷 AI，这是刷**表现/物件**）：

| 模式 | 做法 | 细节 |
|---|---|---|
| 延迟刷新 | 物件状态机内 `PESkill PreDelay` + `SwitchState(Pending)`——预延迟后切到可交互态 | 主干点位表驱动（每点位独立时长）；UGC 用 `SetTimer`/`CreateLuaTimer` + 状态变量等价实现 |
| 倒计时刷新 | 体素数字材质显示剩余秒 + **Tick 降频 → 变化瞬间加速**（平时 1s 一跳，最后 3s 高频） | 主干语义：平时低频省成本、临点提情绪；UGC 用 Timer 间隔切换实现 |

- 与 `network.md` 的"延迟触发"区分：那边管**同步形态**（晚到的状态怎么补），本节管**刷新节奏**（什么时候亮出来）。
- 刷新对象若是拾取物 → `pickup.md`（SpawnPickupWrapper + 防重复刷守卫见本篇上方 Template_SpawnItem 节）。
- Timer 治理（循环刷新点的句柄销毁）→ `performance-tick.md`。

`[待验证]`：体素数字材质字段在 UGC 蓝图组件列表是否可见（编辑器搜数字材质/TextRender 对照）。

## 关联机制

- `attribute`：出生时套数值（SetGameAttributeValue）
- `damage`：刷出的怪参与伤害结算
- `buff`：怪物身上的 Buff
- `buff`：怪物 AI 状态互斥
- `gameplay-tag`：怪物组表/掉落可能用 Tag
