---
name: careat-car-movement-and-collision
description: 移速走角色属性、车盒不挡移动只有胶囊挡、碾压伤害=攻击力50%、贴坡 CarTilt；12-15 修怪不攻击/前方有怪开不动/侧边经过被撞到（均 PIE 验证）
metadata:
  node_type: memory
  type: project
  modified: 2026-12-21T00:48:20.000Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

## 移速不是 MaxWalkSpeed（2026-11-23 实测）
把 UGCPlayerPawn 蓝图 `STCharacterMovement.MaxWalkSpeed` 从 600 改到 20000（CDO 确认生效）后，PIE 里战车速度完全没变。STExtra 角色移速走角色属性：
- `DefaultSpeedValue`(标准速度)=479.5、`MaxSprintSpeed`(疾跑)=640、`MaxCrouchSpeed`=344.25、`MaxProneSpeed`=120。
- 乘区：`SpeedScale`、`UGCMoveSpeedScale`、`UGCGeneralMoveSpeedScale`（当前都 1.0）。
- 正确调法：Lua 服务端 `UGCPawnAttrSystem.SetSpeedScale(self, 倍数)`，或蓝图类默认值搜 `Default Speed Value` / `Max Sprint Speed`。
- 现有"加速"按钮走 `UGCAttributeSystem.SetGameAttributeValue(pawn, "UGCGeneralMoveSpeedScale", 旧值×1.8)`，是乘区，可叠加。
`CharacterMovement.MaxWalkSpeed` 在 ST 角色上基本是摆设。

## 变身胶囊半径：1 → 190（2026-11-24 已改）
原来 `BP_TransformCar` 在 Box 模式下 `SetCapsuleSize(1, BoxExtend.Z)`，胶囊只用于地面检测；车身碰撞是动态挂的 BoxComponent（半长 576×384×240，profile Pawn）。现在 Preset/Box 路径改用 `CONFIG_CAPSULE_RADIUS = 190`，怪会被胶囊挡住，不再穿进车体；碾压交给 `UpdateCarRam`，车盒本身对 Pawn 是 Overlap。下面 2026-11-23 的穿模结论是半径 1 时期的现象，留作背景。
UGC 怪物移动阻挡日志 `[GenericCharacterMoveBlock]` **只按角色胶囊判定**，实测近战怪从 900cm 走到 36cm（=怪胶囊 34 + 玩家胶囊 1）停在车盒内部。所以车 Box 对怪移动不生效。

2026-11-23 DS 实测补充：车盒对怪**部分**生效——从车头正前方来的怪停在 629（576+34），侧面来的停在 446（=行为树 `AttackDistance` 450，说明侧面没挡）。爪击要 450 内才放，正面永远够不到。修法：攻击距离提到 650+ 且技能范围 ≥700，或缩车盒。爪击每下只掉 10 血（玩家 50000），血条上看不出来。

## "走不动"是移动状态锁死，不是模型挡路（2026-11-23）
现场卡住点 (21156,29156,345)，25m 内最近的怪在 2364cm 外；车前 629cm 只有场景骨骼 `CH_Base_SK_2`。卡住时 MovementMode=Walking、在地面、输入未被忽略、速度 0；在 DS 上把主角抬高 300cm 落回原地后立刻满速开走（1.8s 走 11.5m）→ 一次落地/传送即可复位。
注意 `BP_TestMonster` 的 HitBox 是 QueryOnly + **Pawn=Ignore**，怪模型本来就不挡车。

**排查手法**：读 `CharacterMovement`（mode/onGround/Velocity/GetLastInputVector）；`GetOverlappingActorsWithPrimitiveComponent` 看胶囊和车 Box 各重叠了什么；用 `DSTeleportToLocationOrRotation` 抬一下验证是否复位。
⚠️ **不要用定时器循环 `AddMovementInput` 模拟摇杆**：输入会累积，车会加速飞出地图（本次开到 X=13 万把 PIE 会话搞崩）。要测让用户真手推。

## 2026-11-24 已落地的车盒碾压方案
- `BP_TransformCar` 的 Static/Preset 两条 Init 路径：车盒对 `ECC_Pawn` 改 Overlap（地形仍 Block），并把 `CarCollisionBox` / `CarBoxWorldExtent` 写到 Pawn，`RestoreMesh` 清空。
- 服务端 `UGCPlayerPawn:UpdateCarRam` 每 0.1s 用 `GetAllActorsOfClass(MobClass)` 遍历，按车体局部坐标判定盒内；车速≥250 时按单怪 1s 冷却 `UGCGameSystem.ApplyDamage`（15 + 速度×0.05）并推出车盒，低速只在穿透>300 时推出。
- 参数在 `UGCPlayerPawn.lua` 顶部 `CONFIG_RAM_*`。换模型时改 Buff 的 `BoxExtend`/`PresetBoxExtend` 即可，ram 逻辑读运行时尺寸。
- 坑（2026-11-24）：车上炮塔 `BP_CarTurretPawn` 继承怪物基类、带 `nSlot`，第一版碾压把它们当怪推出车体（`LimitY 384+40=424`，再 `+60` 正好落在 ±484），表现是炮塔散在车两侧。`UpdateCarRam` 必须跳过 `nSlot ~= nil`；已修，reloadlua 后把炮塔复位，DS 和客户端都保持在炮位。
- 待办/未验：行为树攻击距离已改 650、追击距离 1200（BP_TestMonster，2026-11-24 截图确认）。650 时怪中心离车头 40cm、离车身 232cm；但爪击打的是车中心半径 1 的玩家胶囊，需实测 650 能否掉血，不行把爪击范围提到 700+。车怪 `BP_Monster_Car.ChaseStopDistance` 仍 400，会停进车盒被推，要提到 800~1000。PIE/DS 还没跑，碾压伤害和炮的占比待调。

## 上坡没有姿态也没有动画（2026-11-26 现状）
- 车壳只挂 `SM_ST_VH_ArmedCar011_AI_z_Anim`，`AnimSingleNodeInstance` 单节点循环，速率 `Speed/200` 上限 6 倍（`UpdateCarAnimation`）；没有 idle/加速/坡度分支。
- 车身永远水平：`Movement.RotationRate` 的 Pitch/Roll 锁 0；`BP_Monster_Car` 每帧 `SetActorRotation` 也把 Pitch/Roll 写 0；`bOrientRotationToMovement` 只管 Yaw。胶囊 `bAlignToSlope` 没开，也不建议开（影响移动/跌落/碰撞）。
- 要「贴坡」最便宜的是纯视觉：转 `CarMeshComponent`（不要转 `MeshContainer`，引擎每帧可能覆盖），从车头/车尾向下 LineTrace 取地面法线算 Pitch、左右算 Roll，平滑插值、最大 25°，无命中回水平。坑：模型轴心不在底部会穿地（要补 Z 偏移）；炮塔挂点会跟着歪；`BuildCarParts` 重建前先归零；坡边射线打空要死区防抖。纯本地算、不复制。
- 真上坡动画要美术出坡道动画/混合空间，单节点播放器撑不住，得换 AnimBlueprint。

## 2026-12-01 贴坡已实现（用户确认效果对）
逻辑在公共模块 `Script/Common/CarTilt.lua`（`CarTilt.Update(Pawn, Mesh, DeltaTime, tbOption)`，全局表风格同 ExpOrbDrop，`tbOption` 可按车型覆盖间隔/限幅/跟随速度/基准 yaw），`UGCPlayerPawn:UpdateCarTilt` 只是一行转调，方便以后别的车型直接复用。只在 `IsLocallyControlled` 的 tick 里跑，纯本地表现、不复制：车壳中心前后 ±500cm、左右 ±250cm 各打一条向下射线（`ECC_WorldStatic`），高差 `math.atan(高差/间距)` 得 pitch/roll，限幅 `CONFIG_CAR_TILT_MAX_ANGLE=25`，按 `CONFIG_CAR_TILT_SMOOTH=5` 插值，直接写 `CarMeshComponent:K2_SetRelativeRotation{Pitch=-p, Roll=-r, Yaw=180}`（车壳相对车头转了 180 度，pitch/roll 都要取反）。射线打空那一侧保持上一次的目标值，防止坡边抖。参数全在 GlobalConfig 的 `CONFIG_CAR_TILT_*`。
两个坑：① 组件上没有 `K2_GetRelativeRotation`，基准旋转只能读 `Mesh.RelativeRotation` 属性；② 脚本运行在 Lua 5.3，**没有 `math.atan2`**，用 `math.atan(高差/间距)`（间距恒正所以够用）。两个错误都是每帧抛 Lua 异常、表现就是"完全没生效"，排查先搜客户端日志 `[LuaException]`。核心 Pawn 改动只能 restartclient，不能 reloadlua。
没覆盖的：车痕的左右/前后偏移仍是水平面计算。

### 炮塔不跟车壳倾斜（2026-12-01 已修）
炮塔 `BP_CarTurretPawn` 是服务端 `UGCActorComponentUtility.AttachToActor(Turret, Pawn, KeepWorld)` 挂在 Pawn 根组件（名字也是 CollisionCylinder）上的独立 Actor，贴坡只转 `CarMeshComponent`，炮塔保持水平，坡上看着和车身脱节。
修法：客户端 `UGCPlayerPawn:RefreshTurretTiltAttach`（在 `IsLocallyControlled` tick 里、`UpdateCarTilt` 之后调，内部 0.5s 节流）把炮塔用 `Turret:K2_AttachToComponent(Mesh, nil, KeepWorld×3, false)` 改挂到车壳组件，车壳一转炮塔跟着转。服务端附着逻辑不动；别的玩家客户端车壳本来就不倾斜，不用处理。
坑：① `GetAllActorsOfClass` 是全世界范围，多人局必须 `Turret:GetOwner()==self` 过滤，否则把别人的炮塔挂到自己车上；② 查父级：组件用 `Root:GetAttachParent()`（**没有** `K2_` 前缀，`K2_GetAttachParent` 是 nil），Actor 用 `T:GetAttachParentActor()`、`T:GetOwner()`；③ 实测挂到车壳后车壳 pitch+20 炮塔立刻跟着偏，恢复即回正。

### 炮塔改挂车壳的连锁问题（2026-12-01 全部回退）
贴坡方案原本想把炮塔一起挂到 `CarMeshComponent` 上跟着倾斜，结果踩了一串坑，最后整段回退，炮塔仍挂 Pawn 根组件：
1. **位置/爆炸点全乱**：车壳组件 15 倍缩放 + 相对 180° 朝向，挂上去后炮口、爆炸位置都偏。
2. **炮口反向**：`nSlot>0` 的炮塔用 `K2_SetActorRelativeRotation` 写相对角，父级转了 180° 后整排反了。当时补了个 `GetAttachParentYaw()`（读 `Parent.RelativeRotation.Yaw`）。
3. **车一转向炮塔转两倍（最坑）**：这个绑定的 `SceneComponent.RelativeRotation` 读出来不是相对角，实测等于父级世界角（车 yaw -87 时它返回 -87）。于是相对角 = 中心 + 转动角 + 车 yaw，世界角 = 中心 + 转动角 + 2×车 yaw。表现是"车一转向炮塔跟着乱甩"、炮管永远对不准目标。实测两帧：车 yaw 变 28°，炮塔世界角变 56°，正好 2 倍。
修法：不再补父级角度，直接 `K2_SetActorRelativeRotation(扇区中心 + 转动角)`（炮塔挂在 Pawn 根组件上，相对角自然带着车身转）。验证公式 `worldYaw == pawnYaw + 扇区中心 + fShowYaw`，六座实测误差 0；车 yaw -5 时 T5 世界角 55 = -5+30+30。
结论：**炮塔和挂件不要挂到 `CarMeshComponent` 下面**；`RelativeRotation` 字段也别拿来算父级相对角，要算就用两个 `K2_GetComponentRotation()` 相减。

### 炮塔跟随倾斜：改炮塔自己的朝向（2026-12-02 实现后按用户要求回退）
试过不换挂载、直接改炮塔世界旋转：`BP_CarTurretPawn:GetCarDeckRotation` 取车壳 `K2_GetComponentRotation()` 的 `GetUpVector` 当法线，把车头投到平面得前向，炮位朝向 = 前向绕法线转（扇区中心 + fShowYaw），再由三轴反推欧拉角写入 `K2_SetActorRotation`；平地结果和原来的 `MakeRotator(0,0,θ)` 一致，客户端/DS 都无 Lua 异常。
- 未完成验证：只拿到一张俯视平地截图（炮塔水平属正常），没在坡上实测方向，用户随后要求整段回退，代码已 `git checkout` 还原。
- 结论：方案本身没证伪，但也**没有坡上实测结论**；以后要重做可以直接照这个思路，先加 `[DeckDbg]` 日志（车壳上向量 + 最终角度）再上坡验证。
- 残留风险提醒：炮塔位置不跟车壳走（绕脚底转），大坡上前/后炮位会和车面有几十厘米贴合差；服务端开火仍按水平算，客户端炮口火光会偏。

### 炮塔贴坡最终方案：只转客户端 PoseMesh（2026-12-02 落地，用户确认"现在对了"）
`BP_CarTurretPawn:ApplyDeckTilt`（客户端 Tick 里、`UpdateBarrelPitch` 之后调）：炮塔 Actor、挂载、服务端索敌开火全不动，只把显示用的 `PoseMesh` 绕车壳中心转"车壳倾斜增量"（车壳世界旋转 vs 同 yaw 水平旋转的两组轴换基），位置 = 车壳中心 + 增量×(TurretMesh 位置−中心)，朝向由前/上轴反推欧拉角写 `K2_SetWorldRotation`。倾斜 <0.05° 时复位 PoseMesh 相对变换；别人的车没有 `tbCarTiltState` 直接跳过。
- 验证：强制 15°/8° 和真实坡 pitch -14.4 时 6 座 PoseMesh 上向量与车壳上向量 dot=1.0000，离车面高度不变，0 个 Lua 异常。调试开关 `CONFIG_TURRET_DECK_DEBUG`（`[DeckDbg]` 日志）。
- 坑：UE 欧拉角反推 roll 用 `atan(Dot(Z,右), Dot(Z,上))`，不带负号。用户曾看到"平地也翘起来"是测试时的强制倾斜钩子没撤，不是方案问题。
- 未处理：炮管仰角叠了坡度（上坡车头炮多抬）；服务端弹道仍按水平炮口。`UGCPlayerPawn:RefreshTurretTiltAttach` 是废弃旧方案，没被调用。

## 新车模尺寸和碾压数值（2026-12-01 实测）
换完车模后 DS 实测：`CarMeshComponent` 世界包围盒半尺寸 **1181 × 562 × 373**（车长约 23.6 米、宽 11.2 米、高 7.5 米），组件缩放仍是 15；`CarCollisionBox` / `CarBoxWorldExtent` 半尺寸 **1152 × 768 × 480**。老车盒是 576×384×240，新的正好两倍。
- **车盒比模型宽**：Y 768 vs 模型 562，左右各多出约 2 米，怪还没贴到车体就被算进车盒，观感像"隔空掉血"。
- **碾压伤害** = `15 + 速度 × 0.05`（`CONFIG_RAM_DAMAGE_*`），单怪 1 秒冷却。实测：300cm/s → 30，480（常态）→ 39，1180（加速中）→ 74，1918（加速峰值）→ 111。怪物 100 血，低速碰三下、加速一下就没。
- **"看着变慢"**：移速还是角色属性里的 cm/s 没动（常态 479.5），车长翻倍后过一辆车身的视觉时间也翻倍。要恢复原来的观感得把 `DefaultSpeedValue`/`MaxSprintSpeed` 一起翻倍，或者把模型和车盒缩回旧尺寸（两者都要连带改炮塔缩放 1.5、特效世界尺寸、车盒 BoxExtend）。

## 车体碾压重新开启（2026-12-03）
按用户要求把 `UGCPlayerPawn:ReceiveTick` 里注释掉的服务端 `UpdateCarRam` 恢复调用。伤害公式从 `15 + 速度×0.05`（并按车体大小归一）改成 **攻击力 × `RamDamageRatio`（0.5）**，攻击力取 `UGCAttributeSystem.GetGameAttributeValue(pawn, "Attack")`；速度阈值仍是 `RamMinSpeed=250`，单怪冷却 `RamCooldown=1.0`。加速技能 `Skill_CarBoost:StartBoostDamage` 的 30 点替代伤害已注释停用，避免和碾压叠加。
注意：实际落地伤害还会经过 `UGCGlobalDamageCalculation` 按目标 SignalHP 百分比乘 1~1.8，所以最终不是严格 50%。**未跑 PIE 验证。**

## 车体尺寸中心 CarRig（2026-12-01 P0 落地）
换车模最难的是"每个功能都手填厘米数"，于是加了一个公共模块 `Script/Common/CarRig.lua`（已登记 UGCLuaBindFiles.txt），只干一件事：从 `CarMeshComponent` 量出这台车的半尺寸。
- `CarRig.Get(Pawn)` 返回 `HalfLen / HalfWidth / HalfHeight`（世界厘米）、`Scale`（组件缩放）、`BaseYaw`、`ForwardSign`（车壳前向与车头方向点积）、`SizeRatio`（相对标定车的尺寸倍率）。按车壳缓存，车壳重建自动重算。
- **尺寸怎么量（2026-12-01 定稿）**：`CarMeshComponent` 是 **SkeletalMeshComponent**，资产 `Mesh.SkeletalMesh`（`/CarEat/Asset/CustomGridBody/SM/Q_Pk`，名字叫 SM 但其实是骨骼网格）。取 `Mesh.SkeletalMesh.ExtendedBounds.BoxExtent`（78.73 × 37.45 × 24.88）× `Mesh:K2_GetComponentScale()`（15）= **1181 × 562 × 373**，和转向无关。
  - ❌ `KismetSystemLibrary.GetComponentBounds` 给的是**世界轴对齐 AABB**：车斜 45° 时量出 1347 × 887，不能当车体尺寸用；而且这个 Lud 绑定的输出参数只认 `GetComponentBounds(Mesh, nil, nil, nil)` 取返回值（`BuildCarParts` 就这么写），传表进去抛 `FetchPropertyValue Failed ... SphereRadius/Origin`，`pcall` 后拿到 nil，表现是整个 CarRig 静默失效。现在只当拿不到网格资产时的兜底。
- **Common 模块必须 `require`**：只在 `UGCLuaBindFiles.txt` 登记不够，消费方文件头要写 `require("Script.Common.CarRig")`（`UGCPlayerPawn.lua`、`Skill_CarBoost.lua` 都已加）。漏了的表现是 `try to index CarRig which does not exist in mt` + `LuaPCallFailed ... ReceiveTick`。
- 消费端全部改成比例：贴坡 0.42 车长 / 0.44 车宽；车痕 -0.36 车长 / 0.39 车宽；加速特效 0.44 / -0.47 / ±0.25 / 高 0.15、0.12，世界缩放乘 `SizeRatio`；车盒 = 包围盒 × `CONFIG_RAM_BOX_SCALE_*`（运行 `SetBoxExtent` 覆盖 Buff 手填的 BoxExtend，按角色缩放除回去）；碾压伤害按 `REF_HALF_LEN / HalfLen` 归一。
- 比例以 1181×562×373 的标定车（`CarRig.REF_*`）换算，换算后和原来的厘米数基本一致（车痕 -425/219，特效 -555/140…），以后换车模只有骨骼名和极少数例外要动。
- 没量到车壳时各单位回落到 GlobalConfig 的厘米兜底值。

## 胶囊半高与玩家原点（2026-12-02 改；2026-12-10 已改按车型配，见文末）
车盒分支不再用 `PresetBoxExtend.Z` 当胶囊半高，改 `CONFIG_CAPSULE_HALF_HEIGHT=240`、半径 240，原点离地 240（旧车水平）。网格相对 Z 和相机 `Offset.Z` 各补 +240，保持车身/视角世界位置不变；原因和验证见 [[careat-carcannon-autotarget-damage]] 的"怪不追车"。以后改胶囊高度只需同步这一个常量，两处补偿都按 `PresetBoxExtend.Z-240` 算。

## 怪打不到车的实测链条（2026-12-02）
怪物的 BT/技能归黄哥，我们只改车侧，但排查结论要记清楚，避免重复挖：
- `MonsterBase.CheckRetreat` 每 0.5s 按黑板 `AttackDistance`（实测 400）把怪停住；车心到怪心 3D 400 时怪就站定。
- BT 攻击分支的 `Generic_CheckDistance` 是 `TestDistance=0` + `OverlapAgentAndGoal=True` + `IgnoreZOffset=True`，即要求**怪胶囊和玩家胶囊水平重叠**（≈240+20=260）。停在 335~378 的怪永远不满足 → `BTTask_CastMainSkill` 一次都不跑。
- 把 `TestDistance` 临时改 200（只改内存，已还原 0）→ 怪每秒都施法（`LastAttackTime` 每秒递增），但场上 0 支箭、车血不掉。
- 放开 `SetMovementStopped` 让怪继续走，怪能贴到车心水平 **196**（因为胶囊是球：球心离地 240、怪重心 Z≈167，该高度水平半径只剩 √(240²-175²)≈164），此时 CheckDistance 通过、照样每秒施法，仍然 0 箭 0 伤害。
- 车侧受伤链路正常：`UGCGameSystem.ApplyDamage(车, 100)` 血量 50000→49900。
- 结论：**技能放不出来（`Skill_Monster_1002` 是 `PESkillTask_LaunchProjectile` 打 `Projectile_Monster_Arrow`，激活后不生成箭）属于怪物侧**，黄哥处理；车侧能改的只有碰撞形状和给怪的判定口径。
- 炮塔胶囊 `respPawn=Block`（6 座，离车心 229~553，Z 在怪头顶），所以不是炮塔挡住怪；`MonsterBase` 的停走才是主因。

## 胶囊做不出车身形状（2026-12-02 结论）
胶囊水平方向只有半径一个数，半径不能大于半高。现在的 240/240 就是个球，贴地有效半径只剩 ~164，怪能钻到车底；要贴车身只能用车盒。用圆柱（半径 240、半高 500、原点抬高到 500 再补网格/相机）也只能在车心保住 240，相对 11.8m 的半车长仍远远不够。
若把 `CarCollisionBox` 对 `ECC_Pawn` 改成 Block：怪会停在车身外沿，但 ① 六座炮塔本身是 Pawn、胶囊对 Pawn 是 Block，会被车盒挡住/推出去，得让炮塔胶囊对 Pawn Ignore；② 怪的"能打"判定必须改成按车体距离（CarRig 的半尺寸）算，否则从车头外沿更打不到——这部分归黄哥。

## 车体防穿模：车盒不挡移动，只有胶囊挡（2026-12-04 试过后回退）
- 关键结论：`CarCollisionBox` 只是挂在胶囊下的 BoxComponent，**CharacterMovement 只扫胶囊**，盒子就算对 WorldStatic 设 Block 也不挡车。所以车头/车尾会插进集装箱，实际最近距离由半径 240 的胶囊决定。车盒对怪是 Overlap，也不挡怪。
- 试过的方案（已按用户要求回退，代码已还原）：`UGCPlayerPawn:UpdateCarBodyBlock` 每帧按 `CarBoxWorldExtent` 往车头/车尾/左右打 `LineTraceSingleForObjects(ECC_WorldStatic)`，两个高度，命中面 `|Normal.Z|` 小于阈值才当墙，按穿透 `K2_SetActorLocation` 顶出来，单帧上限 80cm，本地控制端 + 服务端都跑。参数 `CarBodyBlock*` 曾加在 GlobalConfig「车体防穿模」段，已一起删掉。
- 回退原因：用户看过效果后决定不要（"算了你回退先吧"），没给具体原因；要重做可以直接照上面的思路，先开 `CarBodyBlockDebug` 日志确认射线命中。
- 资产侧确认：`DO_ShippingContainer_2` 是 `QueryAndPhysics + BlockAll + CTF_UseComplexAsSimple`，射线能命中；蓝图 Buff 的 `BoxExtent/PresetBoxExtend` 会被车型配置和运行时 `CarRig` 连盖两层。
- 未覆盖：怪（Pawn）仍能进车体；要挡怪得把车盒对 Pawn 改 Block 并让六座炮塔胶囊对 Pawn Ignore，还会影响怪的"能打"判定，归到另一档。

## 车壳组件是 15 倍缩放（2026-12-01 踩到）
`CarMeshComponent` 的组件缩放是 **15**（"2 倍车模"只是相对旧车壳，别当成 2）。挂在它下面的东西再乘 15：加速特效原来给 0.9/1.4，实际是 13.5/21 倍，直接把车糊成一团白光。以后给特效缩放一律按「世界尺寸」写，生成时 `fRel = fWorld / Mesh:K2_GetComponentScale().X`（`Skill_CarBoost:SpawnBoostFx` 已这么改，车头 2.5、车尾 3.0）。位置偏移本来就走 `GetCarPartRelativeLocation`（内部已除父缩放），不用另外处理。加速那两条白色长条是车尾 `P_CG037UGC_VehSkill_Sprint_01` 自带左右两道条带，不是车痕（车痕材质是深色 `MI_CarTireMark_Black`）。

## 2026-12-09/10 碰撞最终状态：胶囊按车型配，怪的问题在攻击距离
- 胶囊已从全局 240 改成 `CarModelConfig` 每车型一行：1 阶皮卡 `Capsule={Radius=500,HalfHeight=500}`，2 阶缩小车 `250/250`。GlobalConfig 的 `CarCapsule*` 只做兜底。上面"240"的结论已是旧值。
- 12-09 试过"车盒挡墙/射线防穿模"第二版（`CarBodyBlock.lua`）仍回退并整个删除；12-10 用户自己解决了穿膜，明确说"穿膜的问题我解决了"，剩下的是**怪碰到车后来回抽搐**。别再从头重做防穿模。
- 抽搐/不攻击的实测链条（12-10，服务端数据）：狼黑板 `AttackDistance=400`，车胶囊半径 500 + 狼胶囊 140 = 635，怪物理上只能靠到 635，永远差 235 到不了攻击距离 → 一直顶车壳、速度掉 0、挡-滑-再走。把 `AttackDistance` 临时改 700 后怪在 635 就停住（停走逻辑没问题），但技能 `PESkillTask_TakeDamage` 仍然 `GetSelectTargetActor Num=0` 选不到车，不结算伤害。**这属于怪物侧（技能目标选取/仇恨链），归黄哥**，车侧能改的只有胶囊尺寸和判定口径。
- 12-10 试过的 `CarMonsterPassThrough` / `CarPush*` / 减速缓冲（`ChaseDecelerateDist`）全部按用户要求回退；`BP_Monster_Car.ChaseStopDistance` 也恢复 400。当前工作区只剩 `CarModelConfig` 的胶囊配置。

## 2026-12-15 怪不攻击根因与修复（PIE 已验证）
- 根因：`BT_Monster` 攻击分支 `Generic_NavMoveTo` 的 StopRadius 引用 `AttackDistance` 且 `StopRadiusIncludesAgentRadius=True`，怪停在 AttackDistance+怪胶囊半径+寻路容差（Normal_5：1000+210+~16≈1226）；而 CastMainSkill 的 CheckDistance(OverlapAgentAndGoal=True) 判定阈值只有 AttackDistance+怪胶囊半径（≈1210），永远差十几厘米，怪围在 1226 不施法。把怪挪到 1200 内才会攻击（Normal_5 每 2s 111；Elite_4 每几秒 11，射程上限约 1450，1500 打不到）。
- 修复：① `/CarEat/Asset/AI/Monster/BT_Monster` 攻击分支 NavMoveTo 的 `StopRadiusIncludesAgentRadius` 改为 False；② `MonsterBase.UpdateAttackDistance`（随 CheckRetreat 每 0.2s）按目标车 `CarBoxWorldExtent` 朝向算车心到车盒表面的射线距离 + 怪胶囊半径 + `MonsterStopGap(10)` 写回黑板 `AttackDistance`，并受玩家胶囊最小距离和 `MonsterAttackStopMax(1410)` 约束；两个常量加在 GlobalConfig「怪物」段。
- 效果（PIE 实测）：Normal_5 停在车壳外沿：侧面/斜角 d≈842（atk 844）、车头 1381（atk 1401）；Elite_4 车头停在 1408（atk 1410）；停下稳定攻击掉血，车移动后重新追到新表面距离，无抽搐、静止时 CarRam 不误推。
- 已知取舍：Elite_4 技能 1450 能打、1500 打不到，上限 1410 让它停在车头外 1410（胶囊边缘仍与车头重叠约 1.8m）；要贴齐需把 Elite_4 技能选目标范围提到 1600+。其余怪默认 AttackDistance=400，当前 7 关只用 Normal_5/Elite_4；以后启用别的怪要先确认技能射程 ≥ 停靠距离。

## 2026-12-15 前方有怪就开不动：怪胶囊物理挡车（PIE 验证后已修）
- 根因：CharacterMovement 只扫玩家根胶囊（1 阶 r=500），怪的根胶囊对 Pawn=Block（Normal_5 r=210、Elite_4 r=405），怪扎堆在车前时车被物理挡停（接触距离 710/905）。车盒 `CarCollisionBox` 对 Pawn 只是 Overlap，不参与阻挡；碾压推怪靠服务端 `UpdateCarRam` 的带扫掠 `K2_SetActorLocation`，前面怪被后面怪扫掠挡住推不动，车速掉到 `<RamMinSpeed(400)` 后 `bRam` 失效、伤害停 → 顶死死锁。用户截图日志（11:24）：31.083 最后一次 CarRam Speed=543，之后无 CarRam 伤害，3.4s 后玩家被围死。
- 修复：`UGCPlayerPawn:UpdateCarMoveIgnore`（ReceiveTick 里 0.2s 节流，双端跑）扫描 `MonsterBaseClassPath` 全部怪（跳过 `nSlot` 炮塔），对玩家 `CapsuleComponent:IgnoreActorWhenMoving(Monster, true)`，5s 清理失效引用。只影响车主动移动：怪怪仍互挡，怪自己移动仍被车胶囊挡，推离和伤害继续走 `UpdateCarRam`。核心 Pawn 改动必须重启 PIE，reloadlua 会把旧的属性委托打崩 DS。
- 验证（全新 PIE，DS 快照）：把一只 Normal_5 放在车头正前 800cm 且锁住 CarRam 不推不伤，车从 20830 直行穿过怪中心 21630 到 22204，速度按 207→340→502→691→851→1000 正常加速（md 最低 20，与怪完全重叠），无任何减速，停在 22201 是 2 秒自动油门到点刹车。`IgnoreActorWhenMoving` 在 DS/客户端 Lua 都能调。
- 取舍：车不再被怪挡，但怪也不再能给车当"墙"；若以后想让怪有实体阻挡感，只能在车侧自己做软阻挡（减速/推怪）而不是靠引擎碰撞。

## 2026-12-15 侧边经过被撞到：矩形外扩判定 + 进入方向算错（PIE 验证已修）
- 实测尺寸：车盒本体 1181×562（等于车模包围盒），普通狼胶囊 r=210（模型包围盒约 384×352×343），巨型狼人胶囊 r=405（模型约 706×553×631）；怪胶囊并不比模型大，问题在判定算法。
- 原逻辑把车盒按 `fRadius` 同时往外扩成长方形（LimitSide=562+210=772），四个角最多少算/多算 √2 倍；而且撞入方向用「进盒前一帧位置相对车盒内框的外推方向」配 50° 锥，车直行时侧边的怪从膨胀后的前角进入会被当成正面撞上 → 侧边经过也掉血（设计本意是侧边只推不伤）。旧代码在 ly=742（离车侧 180cm，胶囊贴到车侧）直行经过必然 bHit=true。
- 修复（`UGCPlayerPawn:UpdateCarRam`）：内盒边界 `BoxFront/BoxRear/BoxSide`（含前后余量），接触判定改为怪中心到内盒最近点的圆角距离 `fEdgeDist <= fRadius`；`bHit` 用接触点法线（nearest point 往外方向）与行进方向点积 ≥ cos50°；推出方向和穿透深度按圆角法线算，中心已进内盒的仍按最浅面推出。参数没动。
- PIE 验证：正面放 Normal_5 照常掉血（CarRam 日志 Damage 3.0→5.0）；侧面 ly=742 放一只，车 1000 速经过把它横向推开 127cm、血仍是 100、`bHit=false`、无 CarRam 伤害日志。玩家血上限用 `UGCNativeGameAttributeType.Character_HealthMax/Character_Health` 才改得动（字符串 "Health" set 会被夹回）。

相关 [[careat-camera-and-view]]、[[careat-chariot-parts-design]]、[[careat-wanderburg-collision-reference]]、[[careat-car-model-config]]。

## 2026-12-23 碰撞/碾参数重调（Codex）
- 参数：`RamDamageRatio=1.0`、`RamMinSpeed=400`、`RamRampTime=0.2`、`RamHitAngle=60`、`RamBoostRatio=4.0`、`RamInterval=0.1`、`RamCooldown=0.9`。
- 速度档：400→0.5、600→1.0、900→1.8、1200→2.5、1500→3.1。
- 震屏 `RamShakeStrength=19/0.14`；侧撞 `SideTime=0.24`、`SideGap=260`；推挤 `PushScale={1,0.52,0}`。
- 开局出生位 `CarStartOffsets` 4 个、双向 `IgnoreActorWhenMoving` 不互撞，见 [[careat-matchmaking-and-start-slots-2026-12]]。
- 12-24 换车延迟 `CarModelSwitchDelay` 0.3 → 0.10，回弹 0.24（[[careat-spawner-and-performance-2026-12-23]]）。
