---
name: careat-carcannon-autotarget-damage
description: 战车炮/头部炮台/车怪/刷怪点/寻路；12-10 主炮 0.5s CD、攻击力100%、纯抛物线；怪物索敌/命中按胶囊、模型只放大 Mesh（Elite_4 缩放 15× 胶囊仍 90/24）
metadata:
  node_type: memory
  type: project
  modified: 2026-12-21T00:48:20.000Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

## 战车炮击（玩家主动技能）
资产 `Asset/Blueprint/Prefabs/Skills/Skill_CarCannon`：
- 索敌：`CastSkill` 加 `PESkillTask_SelectTargets`（0–0.1s，Fan 3000/**60°**/MaxNum1/距离排序(SortType=1)/CampFilter14，2026-11-24 由 90° 收窄到 60°，和炮弹扇区一致）；只为技能侧选目标，炮弹追踪不依赖它。
- 改 Fan 参数：`pskill_get_task('CastSkill', 1, 0).Picker.Angle.Value = 60.0` 只改内存不标脏，`SaveAssets` 空转；可靠做法见 [[ugc-editor-cache-and-refresh]]（`tobject_iterator` 找实例 → 改值 → `modify()` → `save_package()`）。2026-11-24 已按此落盘，重载复核 Angle=60/MaxNum=1/SortType=1/Radius=3000/CampFilter=14。
- 开火：`PESkillTask_LaunchProjectile` 0.1–0.5s，`Dir=SelfForward`，`DamageValueWrapper` 常数 50。
- **出膛点在技能资产的 `LaunchStartPos`**：`PESkillTransformOffset{TransformSourceType=0(技能释放者自身), Offset=...}`，施法者（Pawn）本地空间 cm（X 车头/Y 右/Z 上）。12-03 已从车头 (150,0,50) 改到车顶主炮 Q_pao 炮口 **(326.5, -9.5, 423.2)**，PIE 实测首帧弹体 Y/Z 与炮口一致、X 差 83cm（飞行 0.03s）。
  - 算法：PIE 里取 `Pawn.MainTurretComp` 的 `GetForward/Right/UpVector` × `K2_GetComponentScale`(15)，Q_pao 网格本地炮口 = 顶点最前端截面中心 `(-23.906, 0.51, 11.07)`（`get_raw_mesh().get_vertex_positions()` 取 x 最小面），换算到世界再减 Pawn 位置/转回 Pawn 本地。
  - 这个偏移跟车型的 MainTurret 绑死：换模型、改 `MainTurret.Offset/Scale/挂点骨骼` 都要按上面的方法重测。
  - 改法：`call_toolset('UGCAskQ.UGCObjectToolset','SetProperties', InstancePath=Task路径, ValuesJson={"LaunchStartPos":{...location{x,y,z}...}})`，再 `asset.save_package()`；直接给 `task.LaunchStartPos = ...` 会被 Complex property 守卫拦。
  - 车壳骨骼有插槽 `fire`（bone joint10），但车壳是 Buff 运行时动态建的独立 SkeletalMeshComponent，技能 socket 选择器取不到。
- 改技能参数：`ue_py` 的 `pskill_open_skill_asset` + `pskill_set_task_property` → `UGCAskQAssetToolset.SaveAssets`。

## CarCannonShell 两种模式（`Script/Blueprint/Prefabs/Projectiles/CarCannonShell.lua`，已登记 UGCLuaBindFiles.txt）
- **技能弹模式**：首帧 `AlignToCarForward()` 把 Velocity 压成车头方向（Z 归零），飞 150cm 后按正前方 60° 扇区自己索敌并追踪（2026-11-24 起，不再直线）。
- **追踪模式**（`bTrackTarget=true` + `CachedTarget`）：服务器 ReceiveTick 改 `ProjectileMovement.Velocity`；直飞 150cm 后，瞄准偏差增益 1.8/s + 横向加速度上限 1500cm/s² + 平滑逼近 3/s + 距离渐入 200cm + 目标速度 0.8 倍提前量；索敌半径 4000、扇区 `SectorArc=60`（基于炮弹当前水平飞行方向）。防绕圈：发射时只锁一次最近目标，距离 ≤400cm 直接对准（TrackProximitySnap）。**不要用 `PESkillTask_TraceTarget`**（它吸附施法者朝向，开炮时车不能转向）。
- 不打尸体：`IsAlive()` 在此绑定里是 nil，要用 `Health > 0`；目标死亡就清锁重寻，没活怪就直线飞走。尸体存留是怪物模板原生行为，没有可调字段。

## 头部炮台（2026-11-16 从战车炮击拆出，已提交 7dfa1726e）
`UGCPlayerPawn:FireHeadShell` 直接 `UGCProjectileSystemV2.CreateProjectile` 生成同一颗 CarCannonShell，出膛方向=车头方向，打 `bTrackTarget=true` + `CachedTarget` 走追踪；与技能冷却解耦。炮口 `GetHeadMuzzleLocation`=角色位置+前 110+上 105（DS 没车壳，只能按数值算）。

## 2026-11-23 "主动技能打不到怪"
日志实证：炮弹出生 Z=395.4（车原点 ~345 + LaunchStartPos.Z=50），测试怪 actor Z 仅 190~212、头顶 ~275；`AlignToCarForward` 把 Z 速度归零后整条弹道在怪头顶 1.2m 飞 100m 后销毁，0 伤害。根因=炮口按车中心算 + 直线弹没有垂直瞄准。
修法（2026-11-24 已改代码，待 PIE 验证）：技能弹不再直线飞，改成和炮塔同款**正前方 60°（±30°）扇区索敌**——`CarCannonShell` 新加 `SectorArc=60`，首帧仍 `AlignToCarForward` 对齐车头，飞过 150cm 后按当前飞行方向在 ±30°、4000 内找最近活怪（排除炮塔：它继承怪物模板、带 `nSlot` 字段），锁定后走原有追踪把人字高差补回来；没目标时每 `AcquireInterval=0.3s` 重扫一次。头部炮弹 `bTrackTarget=true` 的目标死亡后重扫也变成 60° 扇区（原来是 360°）。

## 自伤过滤（PIE 验证过）
`ProjectileActionEffect_RangeDamage_0` 的爆炸筛选要**同时**配 legacy `Filters`(ArrayProperty) 和 `FilterContainer`，各加 `UniversalProjectileFilter_Camp(FilterCamp=Same, bInvertFilter=true)`。只配 FilterContainer 没用，实际走 legacy。

## 怪物侧公共坑
- **`UGCNativeGameAttributeType` 在 CarEat 工程 Lua 里是 nil**（RedCliff 有引用），用它读属性会 LuaException 并把伤害吞成 0。用 `self.Health.InnerDataProp` 或字符串 `"Health"`。
- 本工程 Lua **没有 `math.atan2`**，要用自实现（基于单参 `math.atan`），否则每帧刷 nil 报错。
- 运行时怪物系统每帧把 Mesh 缩放重置成 1、把 `MaxWalkSpeed` 重置回模板值；缩放要在 Lua 每帧强制，速度要写 `UGCGeneralMoveSpeedScale` 乘区。
- 怪物行为树可在运行时被系统重新指上，清空 `BehaviorControlComp.BehaviorTreePath` 无效；脚本控车怪要让 `Controller.BrainComponent:StopLogic()` 停脑（BeginPlay + 1s 各一次）。
- 生成的弹必须用 `UGCProjectileSystemV2.CreateProjectile`；裸 `SpawnActor` 刷 PESkillProjectileBase 缺 launch 初始化会出生即销毁。
- `BP_TestMonster.lua` 的 `PostOverrideDamage` 把伤害钳到"血量-1"（打不死），3s 回满血，专门用来测弹道。

## 车怪（BP_Monster_Car）
- 现成怪物模板**不能直接挂载具骨骼**：模板按模型包围盒对齐胶囊，车模原点在车身中部 → 必埋地；运行时改胶囊/偏移/位置都被系统压回。要坐骑怪得等"原点在车轮平面"的专用资产。
- 可用做法：actor yaw 可以改且客户端同步；转向 90°/s；开火用 `CreateProjectile` 直线弹 + 按预判点瞄准；车头偏差 ≤5° 才开火。
- 数值配置表模式（照 StarFleet）：自定义表 `Asset/Data/Table/Monster/Monster`（`Struct_Monster`）→ `UGCGameState.lua` 整表加载 `tbMonsterConfig` → 蓝图只挂 `nMonsterID`。坑：给旧实例新加变量会存 0 覆盖 CDO；建表要用 `AssetToolset.CreateAssetWithFactory`（`factory.Struct=` 被 MCPPropertyGuard 拦）。
- 刷怪点用官方 `BP_UGCMobSpawner`，运行模式 `SpawnerContrMode=MaxCountLimit`（`bNeedSpawnerManager` 已废弃）。

## 寻路（要做追击时的清单）
官方要求四件套：①`NavMeshBoundsVolume` 覆盖战斗区 ②`AI World Volume`（一图一个）③UGCGameMode ComponentManager 加 `ESS_Navigation` + `ESS_MonsterCrowdMove` ④DataManager 加 `GMDataSource_Navigation`，`Nav Data Path` 指向 `Navmesh/<map>.navmesh`（留空 → DS `LoadFromFile failed Ret:-3`）。
- **两个 Volume 必须编辑器面板手拖**：`ue_py actor_spawn` 出来的体积没有画刷几何，构建导航 `numTiles:0`。
- 流程：手放体积 → 工具栏「构建」→ 生成 `Navmesh/UGCmap.navmesh`（tiles>0 才写盘）→ 指路径 → 重启 PIE。
- CarEat 2026-11-11 曾配齐又回退，现地图无导航体积（[[careat-scene-map-ownership]]）。赤壁/星穹的追击都靠行为树，没有纯代码追先前例。

## 车上炮塔的扇区判定要按车心算（2026-12-01 已修）
`BP_CarTurretPawn:FindTarget` 原来用炮塔自己的位置算目标角度，炮塔装在车体外沿、离车心约 500cm，正前方近处的怪会被视差挤出前后两个扇区（车心算 -3°，炮塔算 52.9°，两边都超 ±30）→ 谁都打不到。修法：扇区归属和距离判定分开，角度用车主 `GetCarOwner()` 的位置算（车心 6×60 严丝合缝），距离仍用炮塔位置。
只改归属还不够：瞄准是从炮塔自己位置对着目标，扇区边缘的近目标需要的转角会超半张角，所以转向夹紧值加了 `CONFIG_TURRET_SWING_EXTRA = 25`（半张角 30 + 25 = 55）。实测：把满血怪瞬移到车前 900cm，前右炮塔（center 30）立刻 FindTarget 命中并把 fTurretYaw 转到 +50；车正前方 0° 只归一塔，够用不再有空洞。
排查手法：DS 没有 `GetLocalPlayerPawn`，用 `UGCGameSystem.GetGameState()` 当 world context 枚举炮塔，再从炮塔 `GetCarOwner()` 拿车。
⚠️ `BP_CarTurretPawn` 改完 `reloadlua` 偶尔会把已有实例的方法派发搞坏：每次 tick 报 `attempt to perform arithmetic on a userdata value (local 'self')`，`GetSectorConfig` 报 index boolean，炮塔整个失灵。遇到就停 PIE 重开，别继续在同一个会话里 reload。

## 怪不追车：导航目标太高（2026-12-01 定位，2026-12-02 已修）
导航四件套已由黄哥 11-30 配齐（`df618648e`：BT_Monster/BB_Monster + `Navmesh/UGCmap.navmesh` 25 tiles，DS 加载成功）。`MonsterSpawner` 2000cm 内把玩家写进黑板 `Target`，`BT_Monster` 攻击分支 `[Generic]导航移动到` 直接用 `Target` 当终点。
根因：换车模后 `BP_TransformCar` 用 `PresetBoxExtend.Z=480` 当胶囊半高，玩家原点离地 480cm（地面≈100，原点 Z≈582）。DS 实测目标点 Z=190/290/345 能走、Z=390/440/670 移动距离 0，阈值在离地约 250~290cm；`BTTask_Generic_NavMoveTo` 没有投影高度参数，终点投不到导航网格就静默失败。
修法（12-02 已落地 `Script/Blueprint/Buff/BP_TransformCar.lua`）：胶囊改独立常量 `CONFIG_CAPSULE_HALF_HEIGHT=240`（半径 240，必须 ≥ 半高否则引擎夹紧），原点降到离地 240；网格 `RelativeLocation.Z` 补 `PresetBoxExtend.Z-240`（-370→-130）、相机 `Offset.Z` 补同样的 240（90→330），车身和视角世界位置不变。碾压/炮塔/贴坡按车壳或相对量算，不受影响；头部炮口 `GetHeadMuzzleLocation` 和技能出膛点跟着低 240（仍高于地面怪，追踪弹能打，视觉上更靠车体中部）。
验证（DS + 客户端）：actorZ 582→342、胶囊 240/240（双端一致）、车壳包围盒 originZ≈454 extentZ=373.1 不变；直接写 `Target` 后怪 1s 走 263cm、2.5s 走 704cm 后被玩家胶囊挡住（1000 - 半径 240 - 怪 34）。
测试手法：`SpawnMonster(1002, 车旁, rot)` + 自建 TargetPoint 写 `SpawnPoint` + `Target` + `IsInitState=false`；**六座炮塔 6×60° 覆盖全周**会把测试怪秒掉，测试时给怪 `M.nSlot=0` 让炮塔当同类跳过。直接 `SpawnMonster` 不设 `SpawnPoint` 时怪不追（BT 需要回城点）。
`BP_TestMonster1` 会动是巡逻，`BP_TestMonster` 只在脱战回出生点时走动，都不是追击。

## 炮塔贴地高度 / 包围盒绑定坑（2026-12-02 实测）
- 炮塔身上有两个 SkeletalMeshComponent：怪物模板自带的 `Mesh`(CharacterMesh0，**没有网格资产，包围盒返回 0**) 和真正的炮塔模型 `TurretMesh`。
- `KismetSystemLibrary.GetComponentBounds(Comp, false)` / `GetActorBounds(Actor, false)` 在这套 Lua 绑定里会把布尔塞到输出参数位，抛 `LuaExtend_FetchValue ... couldn't read [boolean:false]`；DS 每建一座炮塔刷两条异常。正确写法是 `GetComponentBounds(Comp, nil, nil, nil)` / `GetActorBounds(Actor, nil, nil)` 取返回值（CharacterMesh0 返回 extent 0 自动跳过，TurretMesh 给真值）。
- 千万别改成"胶囊半高"方案：炮塔胶囊半高 132（缩放 1.5 时），会把炮塔整体压低约 143cm（实测 Z 从 396 掉到 253，一眼穿模）。
- 实测坐标（车原点 Z=582.1）：挂点骨骼 L_hang4 Z=425.2，炮塔 Actor Z≈396；六座 Z ≈ 396/396/422/429/378/378；TurretMesh 包围盒原点 Z=537.8、半高 151.1（相对 Actor 底部 -9.8cm）。

## 炮位扇区可自动算（2026-12-02）
实测挂点方位（相对车头）：**157.4 / -155.4 / 86.3 / -94.6 / 25.5 / -26.2**，和配置的 150/-150/90/-90/30/-30 差 4~7 度（配置是按 6×60 均分手填的，行为已验证，保留）。
`UGCPlayerPawn:GetPlatformSlotSector` 现在只在槽位**没填 `fArcCenter`** 时走 `CalcPlatformSlotArcCenter`（车心→挂点骨骼方位，按车壳缓存），换车型可以不填角度只填骨骼名。炮塔缩放 = `CONFIG_PLATFORM_TURRET_SCALE × CarRig.SizeRatio`，`fUp` 修正也乘尺寸倍率。

## 2026-12-09 ~ 12-10 主炮最终形态：0.5s CD、攻击力 100%、纯抛物线
- 12-09 核对出四个问题：① `Skill_CarCannon` 的 `cd.recovery_time=0`，能连发；② `LaunchParams.DamageValueWrapper.Value=50` 写死，不跟攻击力；③ 爆炸半径 1000cm，是炮塔（150）的 6 倍多；④ 出膛点 `LaunchStartPos` 固定在 Pawn 本地空间，不跟车壳贴坡倾斜。
- 已改：CD **0.5s** 并加冷却显示；伤害 **攻击力 ×100%**（实测 `SkillAttack 10.0` 对应 Attack=10）；爆炸半径 **500cm**（用户口径"5 米"）。
- 12-09 仍经常打空（60° 扇区追踪也追不稳）。12-10 定案改成**不索敌、纯抛物线**：`CarCannonShell` 的 `ApplyBallistic()` 出膛后打开 `GravityScale=1.0`，按 `LaunchPitch=-5°` 修正方向，之后不再改 Velocity；落点约 2330cm。
- 12-10 用户反馈"路径上有怪也打不到，只能打落点"。服务端实测**直接命中是能伤血的**（`OnImpact` 后立刻结算 `SkillAttack 10.0`），问题在弹体碰撞球太小，擦身而过不算撞上，只有落地爆炸稳定吃伤害。结论是放大弹体碰撞球；**是否已经改到蓝图里没核实**（`CarCannonShell.lua` 里没有碰撞设置，可能在 uasset）。
- 物理参数都在 `Script/Blueprint/Prefabs/Projectiles/CarCannonShell.lua` 顶部：`ShellMeshScale=4`、`GravityScale=1.0`、`LaunchPitch=-5`。

## 工程约定
本工程资产挂载在 `/CarEat/Asset/...`（不是 `/Game/...`）；Python 环境只有 `unreal_engine as ue`，没有 `unreal`，`skeleton_*`/`pskill_*` 是 UObject 方法。

## 2026-12-15 主炮平飞对齐炮口（车型全尺寸后二次修正，最终版）
- 车型 1~12 统一全尺寸后（车心离地 500、炮塔底座离地 481），旧的 `FlightHeight=280` 平飞高度比车顶炮塔低，客户端视觉又用旧炮口偏移 Pawn+176 在 0.05s 内追到 Z=382，观感就是"从车底开炮 + 炮弹拐弯"。
- 实测全尺寸车炮口：`MainTurretComp`（Q_pao 网格 min-x 顶点 (-23.906,0.51,11.07) × 15 缩放）相对 Pawn 车心 **(前 326.5, 右 -9.5, 上 165.4)**；世界高度约车心+165.4（离地 ~665）。12-03 旧记录里的 z=423.2 口径作废。
- 已改 `Skill_CarCannon` 资产：`LaunchStartPos.Offset.location` 和 SpawnParticle `AttachPos.Offset.location` 都设成 (326.5,-9.5,165.4)（Toolset SetProperties 改 CDO 后 `save_package`）。
- 已改 `CarCannonShell.lua`：删 `FlightHeight/CollisionForward`，加 `MuzzleForward=326.5 / MuzzleRight=-9.5 / MuzzleUp=165.4`；`ApplyBallistic` 首帧把服务端弹体放到 `GetMuzzlePoint`（与技能出生点、客户端视觉起点完全一致），`ProjectileGravityScale=0`、纯水平 18000cm/s 直线飞 7000；服务端 `ReceiveBeginPlay` 调 `EnlargeHitBox` 把 `Box` 设为 `{X=15,Y=40,Z=210}` 向下补怪胶囊命中高度（普通怪 1005 胶囊半高 280/半径 210、顶离地约 560；碰撞盒底离地约 456，横向容差约 220，和旧低位轨迹相当）。1001~1004 小怪胶囊半高 52，旧轨迹本来也打不到。
- PIE 验证：炮口 Emitter 世界坐标 = 期望炮口 rel Pawn (326.5,-9.5,165.4)；服务端/客户端弹体 Z 恒 768 直线飞（不再拐弯）；对 1005 路径直接命中掉血（60→20）。
- 以后再改 `CarModelConfig` 车型尺寸或 `MainTurret` 挂点/偏移，要重算炮口并同步 Skill LaunchStartPos、SpawnParticle AttachPos、CarCannonShell 三个常量（运行时用 `MainTurretComp` 的 F/R/U ×15 投影到 Pawn 本地）。

---

## 附录：careat-monster-capsule-vs-mesh-scale

结论：炮塔索敌（`BP_CarTurret` / `BP_CarTurretPawn` 的 `FindTarget`）、炮弹追踪（`CarCannonShell` / `BP_TurretShell`）、伤害命中都基于 `K2_GetActorLocation()`（= CapsuleComponent 中心）和胶囊碰撞。模型大小只由 Mesh 的 `RelativeScale3D` 决定，胶囊尺寸是组件属性，不会跟着缩放。

典型例子 Elite_4：Mesh 缩放 15×，胶囊仍是半高 90 / 半径 24，瞄准点落在脚下，炮弹从身体穿过。

**Why:** 2026-12-08 用户发现大模型怪锁的是脚下小胶囊，查代码确认索敌/命中链路没有读模型包围盒。

**How to apply:** 修法三种：① 蓝图里直接改 CapsuleComponent 半高/半径，按 (新半高-旧半高) 上移 Mesh 相对 Z 让脚底贴地；② `MonsterBase` 里按 Mesh bounds 统一自动同步胶囊+偏移（适合多只怪都放大）；③ 不靠 Mesh 缩放，换原尺寸模型。注意 `BP_Monster_Car:EnforceMeshScale` 注释提到怪物系统运行时可能重置 Mesh 缩放，改蓝图缩放前先在 PIE 确认运行时实际缩放值。相关 [[careat-carcannon-autotarget-damage]]。
