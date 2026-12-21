---
name: careat-exp-orb-drop-global-message
description: 击杀掉球→磁吸→背包→吞噬→升级加属性全链路；12-18 起掉落改走 Stage_MonsterSpawner、MonsterDrop 注销、背包 ID 读 UGCObjectMapping
metadata:
  node_type: memory
  type: project
  originSessionId: 3a137e73-4598-4a3b-bb7f-aef3187aa217
  modified: 2026-12-21T00:48:20.000Z
---

> **2026-12-18 起已变更**：怪物掉落不再读 `MonsterDrop`（旧 `ListenMonsterKilled` 逻辑在 `UGCGameMode.lua` 已注释注销），改由 `Stage_MonsterSpawner` 刷怪点表按 `StageID+PointID` 驱动；动力核进 V2 背包读 `UGCObjectMapping`（`CarLevelConfig.GetBackpackItemID`，物品 8310000/1/2），不再写死 ID；`Car_Core` / `Car_Level` 改每级增量（`Car_Level` 108 行，车型名来自 LevelName）。详见 [[careat-drop-spawner-and-core-id-2026-12]]、[[careat-car-model-upgrade-2026-12]]。下文 2026-11-26 的口径（单行 Car_Core、10 行 Car_Level、MonsterDrop 掉落）为历史记录。

CarEat 的经验球 2026-11-26 定了口径统一叫「动力核」，玩家可见的物品名叫「初级动力核」（保留「初级」前缀，以后好加中级/高级）；代码标识符仍是 `ExpOrb*` 不改。整条链路 2026-11-26 核过代码 + MCP 查表（最后提交 53c1500bd「接入经验球与临时升级属性」，之后的清理改动未提交）。

**链路（都在代码里，能跑）：**
- 掉落派发：`Script/Blueprint/UGCGameMode.lua` 的 `ListenMonsterKilled`，服务端监听 `UGCGenericMessageSystem.Messages.UGC.MobPawn.PostBeKilled`，过滤 `nSlot ~= nil` 的车上炮塔。**掉落数量读 `MonsterDrop` 数据表**（`DropItemMgr.GetExpOrbDropCount` → `GetMonsterDrops`：每行独立摇 `Probability`，100 必掉；表里没配这个怪就不掉），再调 `ExpOrbDrop:NotifyMonsterDie(MobPawn, Loc, nCount)`。原来的 `DropItemConfig` 组配置和 `GlobalConfig.ExpOrbCountPerKill` 兜底都已停用（文件保留没删）；**`DropItemMgr.DropMonster` 也不调用**——地面拾取物那套撤掉，动力核统一走光球，避免同一个怪掉双份。
- 表现：`Script/Common/ExpOrbDrop.lua` 只做广播（`EncodeItems` 把 `[{ItemID,Count}]` 编成 `"8310000:3,..."`，RPC 只传字符串）；实际生成在 `UGCPlayerController:ClientRPC_KillDropExpOrbs`，每个客户端各自 `SpawnEmitterAtLocation` 按列表逐颗生成（`ExpOrbFxPath`），每颗球记着自己的 `ItemID`，是纯特效组件，不是实体 Actor。**所有动力核共用同一套粒子，视觉上不区分物品。**
- 磁吸：`UpdateExpOrbs` 每帧（Dt 写死 0.02）：生成 1s（`ExpOrbMagnetDelay`）后**不限半径**直接飞向战车，≤120（`ExpOrbPickupRange`）吸取；加速 5200 / 上限 4000（2026-12-03 从「700 半径磁吸 + 加速 2600/上限 2000」改的，`ExpOrbMagnetRange` 已删）；同帧吸到的先按 ItemID 汇总，编码成 `"ItemID:Count,..."` 调一次 `ServerRPC_CollectWreck`。
- 进背包：`ServerRPC_CollectWreck(szPayload)` 收 `"ItemID:Count,..."` 编码（`ExpOrbDrop:DecodeItems`），逐条 `UGCBackpackSystemV2.AddItemV2(pawn, ItemID, Count)`（第一参传 Pawn，实测对）。2026-11-26 起不再写死单一 `ExpOrbItemID`，掉落表配几种物品就入几种。**RPC 参数传 string 是可行的**，已实测。
- 吞噬：主界面 `SkillIcon_Absorb`（`MainUI` 每 0.2s 轮询背包数量、红点、置灰）→ `ServerRPC_AbsorbWreck` → `AbsorbExpOrbs()`；背包内 `ExpOrb_1.lua` 的 `OnUseV2` 也调同一函数。`AbsorbExpOrbs` 遍历 `Car_Core` 表所有 ItemID 全量 `RemoveItemV2`，再按 `tbAttr` 逐条结算：`car_exp` 当经验，其余 key 调 `AddCarAttr`。
- 经验/等级：`AddCarExp` 逐级扣 `NeedExp`，每升级一次加该级 `tbAttr`；`nCarLevel`/`nCarExp` 服务端复制，`MainUI` 0.2s 刷新经验条 / Lv / 阶级（每 9 级一阶）/ 攻击力。
- 属性：`AddCarAttr` → `ApplyCarAttr`，基础值首次 `GetGameAttributeValue` 记录，之后一律写「基础 + 加成」。

**表（2026-11-26 MCP 实测，当天改为多属性格式）：**
- `Car_Core` 只有 1 行 `Core_1`：ItemID=8310000、`AttType=car_atk|car_exp`、`AttValue=1|10`、Remark=初级动力核。原来的 `ExpPerItem` 列已删，经验改由 `car_exp` 配。
- `Car_Level` 10 行（每级一行，行名 `Level_1`..`Level_10`）：NeedExp 100/300/600/1000/1500/2100/2800/3600/4500/0（10 级 0 = 满级）；`AttType=car_atk|car_hp`，`AttValue=10|1200` … `55|3000`；RewardID 全 0。原来是每级 Attack/Hp 两行，2026-11-26 合并成一行多属性。
- **`AttType` / `AttValue` 都支持 `|` 分隔多个，按位置一一对应**（`car_atk|car_exp` 对 `1|10`），两个结构体的 `AttValue` 因此从 int 改成了 string（改类型会把该列数据清空，必须重填）。
- `MonsterDrop`（`Asset/Data/Table/Drop/MonsterDrop`，结构体 `Struct_MonsterDrop`）：怪物掉落表，一行一条。字段 `MonsterID` / `ItemID` / `Count` / `Probability`(0-100，100 必掉)。2026-11-26 建，当前两行：1001→8310000×3、1002→8310000×5。多个物品就给同一个 MonsterID 多写几行。`MonsterID` 要和 `Monster` 表的 `MonsterID` 对上（代码靠 BP 类名反查 MonsterID）。
- `AttributeConfig` 提供属性显示名/值类型。读表缓存都在 `Script/GameConfigs/CarLevelConfig.lua`，改表要重开 PIE。

**遗留缺口：**
1. 等级属性是「累加」不是「覆盖」：开局加 1 级值，升级再加新级值，2 级实际 Attack=10+15+（吞的核数）、HealthMax=1200+1400，而表里写的是每级总值的口径。要策划确认口径，改点在 `ApplyCarAttr`。
2. `RewardID` 读进来了但没有发放方。
3. 地面没有实体拾取物：经验球只是客户端粒子，官方拾取系统捡不到，其他玩家看到的是各自生成的一套。
4. `UpdateExpOrbs` 的 Dt 写死 0.02，帧率变化会让漂浮/磁吸手感漂移。
5. 所有动力核共用 `ExpOrbFxPath` 一套粒子，掉中级核和掉初级核看起来一样；要区分得在表里加粒子路径列，再让 `ClientRPC_KillDropExpOrbs` 按 ItemID 取不同资产。

**2026-11-26 端到端实测（DS + 客户端）：** 在 DS 上 `GM:SpawnMonster(1001, ...)` 后 `UGCGameSystem.ApplyDamage(Mob, 9999, PC, Pawn, nil)`，3 秒后服务端收到 `CollectWreck Count=2` + `Count=1`（球分两帧吸到，按 ID 汇总后各发一次），背包 +3，与表里 `1001 -> 8310000:3` 一致，客户端 `ExpOrbs` 清空。注意：直接 `SetGameAttributeValue(Mob,'Health',0)` **不会**触发掉血死亡，必须走 `ApplyDamage`。

**必须记住的坑：**
- 怪物 Lua 的 `BPDie` 只覆盖 `UGCGameSystem.ApplyDamage` 直伤击杀；技能弹道（BP_TurretShell / CarCannonShell）打死怪走属性归零路径，日志顺序 `PostTakeDamage → PostBeKilled → SetAttrValue Health=0`，完全不调 `BPDie`。所以击杀逻辑必须挂全局 `PostBeKilled`，回调签名 `(MobPawn, KillerController)`。
- 物品配置有两份：物品蓝图 CDO（`Asset/Blueprint/Prefabs/Items/ExpOrb_1`）和 `Asset/Data/Table/UGCBattleItem` 的行，改一处不同步；表页签开久了显示旧快照，改完必须两边对齐并重开 PIE（实测 `MaxNumberOfStacks` 两边都改 9999 才是 1 格 ×200）。
- 蓝图 CDO 可以用 MCP 直接读写：`ue.load_object(ue.find_class('Class'), '<path>.Xxx_C')` 得到 UClass，再 `get_cdo()` → `get_property('ItemName')` / `set_property('ItemName', v)` → `save_package()`。注意 `Consumable` 在 CDO 上反射名不叫这个（读会报 unable to find property），`ItemName`/`ItemID`/`MaxNumberOfStacks` 能正常读写。
- 监听靠 GameMode 的 `ReceiveBeginPlay`，热重载不重跑生命周期，改完必须重开一局 PIE 才生效。

相关 [[careat-carcannon-autotarget-damage]]、[[ugc-pie-verification-pitfalls]]、[[careat-main-flow-status]]。
