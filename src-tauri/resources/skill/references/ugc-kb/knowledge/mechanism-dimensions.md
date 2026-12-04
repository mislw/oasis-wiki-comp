---
source_type: methodology
module: ugc-gameplay/dimension
title: 玩法机制维度（需求拆解坐标系）
---

# 玩法机制维度

> 把「做一个 X 玩法」拆成机制维度的统一坐标系。需求来了先按维度拆解，再按维度查机制/能力。与 `ugc-capability-base.md`（引擎能力供给）互为表里。
> 维度来源：引擎官方 15 分类（inventory/combat/character/npc/vehicle/social/economy/ui/world/system/utility/input/deprecated/messaging/gameplay_tag）+ 玩法需求维度，去重融合。

## 一、维度清单（26 个）

覆盖图例：✅ 强（有专门机制/完整 API）· 🟡 中（底层能拼）

| # | 维度 | 定义 | 知识落位 | 覆盖 |
|---|------|------|---------|:---:|
| 1 | 战斗伤害 | 伤害/属性/Buff/技能/武器/抛体 | `damage` `attribute` `buff` `projectile` + `combat-skill` `weapon` | ✅ |
| 2 | 单位AI | 怪物/NPC/仇恨/巡逻/刷怪 | `monster` `pawn` + `scene-spawn` + **`spawn-refresh-chain`**（刷新触发档位/域归属） | ✅ |
| 3 | 经济物品 | 货币/商店/背包/掉落/拾取/邮件 | 底座 `UGCCommoditySystem` `UGCBackpackSystemV2` `UGCDropSystem` `UGCMailSystem` + `pickup`（拾取物） | ✅ |
| 4 | 成长养成 | 等级/经验/天赋树/装备/职业/**周期产出型养成（修炼/挂机）** | `attribute` + `TalentTreeComponent`（天赋树）+ 存档 + **`logic-placement` §4（周期 tick/锚点产出类养成的骨架与接触点）** | ✅ |
| 5 | 流程胜负 | 状态机/回合/波次/结算/排名/淘汰 | `gamemode` + `UGCLevelFlowSystem` `UGCRankSystem` | 🟡 |
| 6 | 场景布局 | 地形/刷怪点/资源点/出生点 | `scene` + `scene-spawn` + **`spawn-refresh-chain`**（点位层归属：摆点位归 scene、刷什么/何时刷归资产域与平台三档） | 🟡 |
| 7 | 建造生产 | 运行时建造/合成/配方 | `building`（地块+NavMesh）+ `craft`（合成）；参考 Planting/GoldHunter | ✅ |
| 8 | 社交竞争 | 聊天/好友/组队/匹配/排行 | `UGCMessageSystem`（聊天室）`UGCTeamSystem` `AddFriend` | ✅ |
| 9 | 随机概率 | 抽卡/掉落权重/概率池 | `random-pool`（UGCMathUtility + 奖池表） | ✅ |
| 10 | 数据驱动 | DataTable/配置表/公式 | `datatable` + `CFG_` | ✅ |
| 11 | 任务剧情 | 任务线/对话/剧情/成就 | `quest`（TaskManager）+ `ugc-workflow-ui/knowledge/dialog`（对话框框架）+ `UGCAchievementSystem` | 🟡 |
| 12 | 时间天气 | 昼夜/天气切换/时间推进 | `weather-time`（UGCWeatherSystem + UGCTimeSystem） | ✅ |
| 13 | 载具驾驶 | 上车/驾驶/血量/油量/座位 | `vehicle`（UGCVehicleSystem 4 库） | ✅ |
| 14 | 存档持久化 | 玩家数据/关卡解锁/天赋存档 | `archive`（UGCPlayerStateSystem） | ✅ |
| 15 | 世界玩法 | 缩圈/空投/电磁区/空袭/导航 | `world-play`（Circle/AirDrop/EMPZone/AirAttack/Navigation） | ✅ |
| 16 | 输入控制 | 按键绑定/输入注入/取值 | `input`（UGCInputSystem，GameplayTag 驱动） | ✅ |
| 17 | 消息事件 | 广播/监听/事件解耦 | `messaging`（UGCGenericMessageSystem） | ✅ |
| 18 | 移动运动 | 跳跃/移速/重力/冲刺/滑铲/冲量/物件挂接跟随（背挂/持旗/物挂人/旗挂身上不跟随） | `movement`（多段跳/跳高/重力/冲刺 NewTask，蒸馏 Farm）+ `movement` §4（挂接跟随三配置铁律：bReplicates/bReplicateMovement/Mobility=Movable 缺一客户端不跟随） | ✅ |
| 19 | 角色外观 | 换装/全身骨骼体/皮肤/时装 | `avatar`（`UGCPlayerPawnSystem.ChangeAvatarMesh` + `UGCCharAvatarShowcaseComp`） | ✅ |
| 20 | 宠物伙伴 | 宠物/捕捉/收集/小动物/跟随/出战 | **`gameplay-patterns/pet-system.md`（整机范式：捕捉管线复用/条件链/资质随机/复活/掉落策略族）** + 实体承载：`UGCGenericCharacterSystem`（怪物型宠物主承载，源码实证）+ `UGCSimpleCharacterSystem`（轻量小动物）+ `UGCCampSystem`（稀有度/友好阵营）+ LogicPartTags.FollowWaypoint（跟随） | ✅ |
| 21 | 玩家交易 | 玩家间物品交换/赠送 | ❌ 无专门 API，自建：`GetAllPlayerUGCCommodityList` + `CompensateUGCCommodity` + `RemoveItemV2` | 🟡 |
| 22 | 音效音乐 | 2D/3D 音效/BGM/车载音乐 | `audio`（UGCSoundManagerSystem 全套） | ✅ |
| 23 | 动画表情 | 蒙太奇/表情/舞蹈/Tween | `animation`（PlayAnimMontage + ShowcaseActor:PlayAnim + Tween） | ✅ |
| 24 | 体力限玩 | 每日刷新回满/次数限制/体力恢复/限玩闸门/**挂机收益与离线收益的周期·锚点产出** | **`gameplay-patterns/stamina.md`（整机范式）** + `logic-placement` §4 组装配方 + `achievement-rank §4` | ✅ |
| 25 | 副本承载 | 多副本并行/槽位分配/分线/房间/不串场/组队进本/复活清理 | **`gameplay-patterns/ectype-slot.md`（整机范式）** + `logic-placement §4.4`（TeleportTo+自管锚点表）+ `pawn-lifecycle §4.1`（复活语义） | ✅ |
| 26 | 特效挂点 | 粒子/VFX 挂角色挂点跟随/光环/受击武器技能特效 | `fx`（SpawnEmitterAttached 族 + AttachToComponent + PersistEffect + Socket 查询） | ✅ |

## 二、覆盖统计

- ✅ 强（22）：战斗伤害 / 单位AI / 经济物品 / 成长养成 / 社交竞争 / 随机概率 / 数据驱动 / 时间天气 / 载具驾驶 / 存档持久化 / 世界玩法 / 输入控制 / 消息事件 / 建造生产 / 角色外观 / 移动运动 / 音效音乐 / 动画表情 / 宠物伙伴 / 体力限玩 / 副本承载 / **特效挂点**
- 🟡 中（4）：流程胜负 / 场景布局 / 任务剧情 / 玩家交易

> 🟡 四项分两类：前三（流程胜负/场景布局/任务剧情）是「框架封装自建」；交易是「能力拼装自建」。拼装路径见 §五。（体力限玩/副本承载/宠物伙伴已升 ✅：整机范式入 `gameplay-patterns/`， ）

## 三、官方参考项目（8 个，可挖范式）

| 项目 | 对应玩法 | 可挖内容 |
|------|---------|---------|
| DefendOasis | 防守 | 波次管理器 + 自适应难度 |
| WarTycoon | 模拟经营 | 建造 + 合成 + 商人 + 载具 |
| HC_MagicGunPiShan | 抽卡 | 奖池表 + 权重抽取 |
| RPGDemo | RPG | 换房/匹配 + 主 UI |
| Template_TaskAndStory | 任务剧情 | TaskSystem（TaskSettlement 结算） |
| ContentExamples31 | 内容示例 | **天赋树组件** + 关卡解锁 + 单机结算 |
| XiuXianJiYuan | 修仙 RPG | 炼丹/天气/寿命/境界/排行/存档 |
| RE_RogueShooting | 肉鸽射击 | 结算 + 组队大厅 |

## 四、使用方式（需求拆解流程）

```
需求「做一个 X 玩法」
 → 按 26 维度拆解出所需维度
 → 每个维度查「知识落位」列 → 有机制/能力 → 直接组合
 → 命中 🟡 维度 → 底层拼装 + 参考项目范式
```

## 五、拼装路径（4 个 🟡 维度的框架方案）

> 🟡 不是「缺能力」，而是「缺框架封装」。以下每个维度给出「原子 → 框架」的拼装路径，需求命中 🟡 时直接套用。

### 5.1 流程胜负 → 通用状态机

**原子**：空壳 8 契约（`InitConfig`/`OnLoseCondition`/`OnWinCondition`/`ChangePhase`）+ 消息（`Game.GameStart`/`LevelFlow.LevelBegin`）+ `CreateLuaTimer`。

```lua
-- 通用状态机：阶段配置表 + 定时器驱动 + 空壳胜负出口
local PhaseConfig = { Waiting=5, Preparation=10, Battle=300, Settlement=10 } -- CFG_/DataTable
function UGCGameMode:ChangePhase(NewPhase)
  self.CurrentPhase = NewPhase
  self:OnPhaseEnter(NewPhase)       -- 各玩法覆写
  self.PhaseTimer = TimerSystem:CreateLuaTimer(PhaseConfig[NewPhase], false, function()
    self:OnPhaseTimeout(NewPhase)    -- 超时 → 推进下一阶段
  end)
end
-- 胜负统一走 OnLoseCondition/OnWinCondition（空壳已防重复 + 进 Settlement）
```

### 5.2 场景布局 → 批量摆放 + 程序化生成

**原子**：编辑器 `world.actor_spawn`（`editor-scripts.md` §6 刷怪点生成器同套路）+ GoldHunter PCG。

```python
# 批量摆放（编辑器侧）：网格生成 N 个物件
for r in range(rows):
  for c in range(cols):
    world.actor_spawn(ActorClass, FVector(x + c*gap, y + r*gap, z))
```
```lua
-- 程序化生成（运行时，GoldHunter PCG 范式）
local Room = ScriptGameplayStatics.SpawnActor(self, RoomClass, Loc, Rot, {}, self)
UGCNavigationSystem.AddDynamicNavAffect(self, "Mannequin", Bounds)
UGCNavigationSystem.AsyncIncrementalBuild(self, "Mannequin")  -- 生成后必须重建寻路
```

### 5.3 任务剧情 → 剧情链编排

**原子**：`quest`（TaskManager 任务线）+ `ugc-workflow-ui/knowledge/dialog`（对话框）+ `NewbieGuideAPI`（引导存档）+ DataTable。

```lua
-- 剧情链 = 数据表驱动的多段对话递归推进
function StoryManager:PlayDialog(DialogID)
  local Row = StoryTable[DialogID]  -- {Title, Content, NextID, ChoiceA/B}
  if not Row then return end
  DialogManager:ShowConfirmDialog(PC, Row.Title, Row.Content, function()
    self:PlayDialog(Row.NextID)  -- 选择后推进下一段
  end)
  -- NewbieGuideAPI.SetProgressSaver("Story", DialogID) -- 剧情进度存档
end
```

### 5.4 宠物伙伴 → 跟随 + 交互（已升 ✅：整机范式见 `gameplay-patterns/pet-system.md`，本节为轻量拟人化方案备选）

**原子**：`UGCFakePlayerSystem.SpawnFakePlayer`（AI 假人）+ 友好阵营（`UGCCampSystem`）+ `movement`（跟随）。

```lua
-- 宠物 = FakePlayer/小动物 + 友好阵营 + 定时器跟随
local Pet = UGCFakePlayerSystem.SpawnFakePlayer(PetKey, OwnerTeamID)
TimerSystem:CreateLuaTimer(0.1, true, function()
  if not UE.IsValid(Pet) or not UE.IsValid(Owner) then return end
  local Dir = OwnerLoc - PetLoc
  if Dir:Size() > FollowDistance then
    Pet:MoveTo(OwnerLoc - Dir:Normalize() * FollowDistance) -- 保持距离跟随
  end
end)
-- 交互：喂食走 craft/pickup，对话走 dialog
```

### 5.5 玩家交易 → 原子交易框架

**原子**：`GetAllPlayerUGCCommodityList`（读全人物品）+ `RemoveItemV2`（扣）+ `AddItemV2`/`CompensateUGCCommodity`（加）+ `ugc-workflow-ui/knowledge/dialog`（双方确认）。

```lua
-- 交易 = 发起 → 双方确认（dialog）→ 服务端原子扣加 → 防重复锁
function TradeManager:ExecTrade(A, B, AItems, BItems)
  if A.Trading or B.Trading then return false end  -- 防重复
  A.Trading, B.Trading = true, true
  for _, it in ipairs(AItems) do
    UGCBackpackSystemV2.RemoveItemV2(A, it.ItemID, it.Count)  -- A 扣
    UGCBackpackSystemV2.AddItemV2(B, it.ItemID, it.Count)   -- B 加
  end
  for _, it in ipairs(BItems) do                 -- 对称
    UGCBackpackSystemV2.RemoveItemV2(B, it.ItemID, it.Count)
    UGCBackpackSystemV2.AddItemV2(A, it.ItemID, it.Count)
  end
  A.Trading, B.Trading = false, false
  return true
end
-- 交易记录走 archive.md 存档；确认流程走 ugc-workflow-ui/knowledge/dialog.md
```

## 六、维护纪律

- 维度是稳定坐标系，不随玩法增删；新增机制/能力时**回填**到对应维度的「知识落位」。
- 维度清单与 `mechanisms/README.md`（机制清单）联动：机制是「原子」，维度是「原子分组」。
- **与 designer 机制类别表（designer 域机制类别表 §1.5（该域未随本包提供），23 类）成对同步**：标注侧（designer）与检索侧（本表）是同一坐标系的两端，一侧扩类另一侧必须跟进（对齐：体力限玩/副本承载成对补入；传送在两侧均为独立类别；特效挂点成对补入 fx.md/§1.5 特效类； ：挂接/跟随同步成对补入——§1.5 独立类别 + 维度 18 扩词，实证 CTF 持旗三配置缺失未被路由）。
- 引擎官方 15 分类是权威基线，新能力以 `ugclua_by_category` 实测分类为准。
