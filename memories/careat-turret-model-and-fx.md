---
name: careat-turret-model-and-fx
description: SBT/PT_A/PT_B/PT_C 骨骼与混合（PT02/PT03）、TurretAssetConfig.lua 统一、连射 bAttacking 常驻与 ApplyAimRecoil 后坐修复；飞行/命中特效按类型、EffectList、PlayMuzzleFx、SBT 命名
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：careat-turret-model-sbt

车上炮塔 `BP_CarTurretPawn` 的模型在 2026-12-03 从 PT（炮塔）换成 SBT（哨兵塔1/2/3），设计器里的 `Car_Turret` 表 Type=1 本来就叫"哨兵塔"。

- 模型：`Mesh/SBT/SK_UGC_SBT_A|B|C`，档位 1/2/3 = 低级/中级/高级。
- 攻击动画：`Anim/SBT/UGC_SBT_Attack_A|B|C`。
- 朝向动画表 `CONFIG_TURRET_DIR_ANIM`：SBT 是 F/FU/FD + B/BU/BD + R/RU/RD + L/LU/LD（**没有 PT 的 RE/REU/RED 斜前那组，用 B 顶替**）。实际只有 'F' 会被用到——炮塔是靠转整个 Actor 指向目标、再转 M_barrel01 骨骼调俯仰，和第一个 PT 炮塔同一套机制；朝向动画只在开火后复位用。
- 骨骼常数（实测，1 倍模型）：`M_barrel01` 转轴在原点正上方 58，炮口骨骼到转轴 92，前后偏移 0。PT 原来是 5 / 84 / 87。换模型一定要重量这组，不然炮弹从炮口外飞出来。
- SBT 骨架骨骼：Root_SBT_A / body / M_barrel / M_barrel01 / M_barrel02 / 炮口骨骼（`M_barrel03`）。
- **炮管轴线不是 M_barrel01 → M_barrel02**：这两根之间是斜连杆，F 姿势里朝上约 50 度；真正的炮管是 M_barrel02 → 炮口骨骼，F 姿势里基本水平（约 +2 度）。2026-12-03 照抄 PT 的写法用 M_barrel01→M_barrel02 量角度，结果所有炮塔都低头 60 度。改成量 M_barrel02→炮口骨骼后就对了，炮口回拉（BP_TurretShell 的 CONFIG_MUZZLE_BONE）也要用炮口骨骼。
- 展示台 `TurretPanel` 的 `CONFIG_SHOWCASE_TURRET_MESH` 同步换成 SBT，否则升界面和车上看到的模型不一致。
- Lua 里写死的模型/动画路径都要进 `ReferenceAssetList.txt`，见 [[ugc-lua-get-class-and-softpath]]。

量骨骼的正确姿势：`world.actor_spawn` 一个 `/Script/Engine.SkeletalMeshActor`，`comp.SetSkeletalMesh(mesh)`，用 `comp.get_socket_location('M_barrel01')` 读位置（`get_bone_transform` 其实是 AnimSequence 的接口，参数不是骨骼名），读完 try/finally 里删掉那个 Actor。`get_bone_transform` 走不通别死磕。

## 2026-12-08 普通炮塔（Type=1）接 PT 资源包
- Type=1 用 PT：`Mesh/PT/SK_UGC_PT_A`（只有 A 一档，三档共用），没有攻击动画，朝向动画 12 向但没有 B/BD/BU，用 RE/REU/RED 顶。
- **PT 炮管朝模型 +Y，和哨兵塔同向**，不需要 `TurretYawByType` 覆盖（默认 -90），`fPitchSign` 不用配。12-08 下午我两次判错：先说"不用覆盖"没量骨骼，再说"朝 -Y"加了 `[1]=90` 和 `fPitchSign=-1`，其实是 `fPitchSign=-1` 把 PoseMesh 上的炮管翻到了身后（TurretMesh 上炮口在前 +130，PoseMesh 上变成 -116）。用户贴的 PT 资产预览图炮管就是朝 +Y 的。验证办法：`T.PoseMesh:GetBoneLocationByName('M_barrel01',0)` 和炮口骨骼的差投影到 actor 前向，fwd 必须为正（正确时 fwd=123、up=33，fAimPitch=15）。别只看 actor/组件朝向。
- PT 骨架只有 5 根：Root_PT_A / body / M_barrel / M_barrel01 / M_barrel02，没有 SBT 的炮口骨骼。俯仰参考线走 `M_barrel01 -> M_barrel02`（`szPitchFromBone/szPitchToBone`），`fPivotForward = 5*scale`，`fBarrelLength = 87*scale`。`fPitchSign` 字段保留给朝 -Y 的类型（喷火塔类）。
- 炮口骨骼 `szMuzzleBone = 'M_barrel02'`，`fPivotUp = 84 * TurretScale`。
- 炮位扇区中心和车头坐标系自洽：实测 L_hang2/R_hang2（车头）在角色前方 +418/-510 之外，炮塔位置和朝向 1:1 对上 CarModelConfig 的 fArcCenter（车头右 30、车尾右 150、车头左 -30），所以"车尾炮位朝后"是配置，不是模型反。
- 车壳 `Q_Pk` 的 SkeletalMeshComponent 相对角色 relYaw = -180（CarModelConfig MeshTransform Yaw=180），但挂点位置仍在角色 +X 前方，改朝向时别拿车壳组件角度反推。

## 2026-12-16 PT_B（2 档模型）炮管"又反了"
- 新加 Type=1 Tier=2：模型 `Mesh/PT/SK_UGC_PT_B`，动画 `Anim/PT/PT02/SK_UGC_PT_B_<F/FU/FD/RE/REU/RED/R/RU/RD/L/LU/LD>`，攻击动画 `Anim/PT/UGC_PT_Attack_B_Anim`，子弹 `P_CG035UGCM_Turret_PT_B_01`、命中 `P_CG035UGCM_Turret_PT_B_03`。模型朝向和 PT_A 一样不用 `TurretYaw` 覆盖、不用 `fPitchSign`。
- **坑在骨骼参考线**：PT_B 的 `M_barrel01 -> M_barrel02` 在 F 姿势里是竖着朝上的（实测仰角 124.218°），不是沿水平炮管。原代码直接把骨骼仰角当炮管仰角，idle 15° 时算出 delta≈-109°，把整个炮头连同护盾拧到朝下/趴下，看起来像炮管反了。用户说"之前也遇到过"指的是 12-08 那次，但根因不同（这次不是 fPitchSign）。
- 修法：`TurretBoneByType[1].fPitchZeroByTier = { [2] = 124.2 }`，`UpdateBarrelPitch` 里 `fAnimPitch = atan(...) - fPitchZero`。验证：重启 PIE 后 6 个炮塔护盾竖直、炮管水平朝各自扇区；设 `fDebugPitch=45` 仍能正常抬高不翻。热重载（reloadlua）只能更新部分已生成炮塔实例，验证这类改动必须重启 PIE。

## 2026-12-16 PT_B 接 AimOffset 方向动画（PT02）
- 用户要的不只是 12 向切换，资源里前/后/左/右/上/下 15 条（F/FU/FD/R/RU/RD/L/LU/LD/LE/RE/REU/RED + 正负 180 两个 RE 样本）都在一个 `AimOffsetBlendSpace` 里：`Anim/PT/PT02/PT02`（PT01/PT03 也有同名混合空间，分别对应 A/C 档，还没接）。采样点 X=±180/±90/0，Y=±60/0（上为正、下为负）。
- **X 轴要取负**：混合空间 X 正方向是让炮管往模型左侧转，而 Actor 的 +yaw 是往右转，直接传 `fShowYaw` 会左右镜像（停火后看起来偏到反方向/像回位）。正确写法 `SetBlendSpaceInput(Vector.New(-(self.fShowYaw or 0), fCur, 0))`。
- 俯仰 Y 轴本身是好的，直接传 `fShowPitch`；实测基础姿势炮管仰角约 16.3°，输入 Y=+60 仰角变 76.0°、Y=-30 变 -13.9°，近似 1:1 偏移（仰角 ≈ 16.3 + Y）。2026-12-16 曾误判"pitch 无效"，其实是测试方法问题：手动调 `Inst:SetBlendSpaceInput` 会被每帧 `UpdateBarrelPitch` 覆盖掉，测俯仰要设 `fDebugPitch` 走正式分支。
- 用法（只在客户端）：`Comp:SetAnimInstanceClass(AnimSingleNodeInstance)` → `Comp:SetAnimation(BS, true)` → 每帧 `Comp:GetAnimInstance():SetBlendSpaceInput(...)`。`SkeletalMeshComponent.SetBlendSpaceInput` 是 nil，要走 AnimInstance。混的是 PoseMesh 显示的那份，TurretMesh 仍隐藏只算动画。
- 代码：`TurretAimBlendByType[1][2]` 配路径；`bAimBlend=true` 时 `ApplyTurretRotation` 里 Actor 只摆炮位基准角（不整体转），`UpdateBarrelPitch` 里把 `-fShowYaw/fShowPitch` 写进混合空间后直接 CopyPose 返回（不再拧 `M_barrel01` 骨骼，fPitchZero 那条路只在攻击动画期间和没混合空间的档位用）。开攻击动画 `PlayAnimation` 会把实例切回序列帧，结束后 `StartAimBlend` 重新 SetAnimation(BS)。`OnRep_bHasTarget` 不能覆盖混合空间。
- 服务端 `bAimBlend` 永远是 false，仍按旧逻辑整体转 Actor，所以出膛方向/弹道数学不受影响。
- 验证方法（不靠截图）：`PoseMesh:GetBoneLocationByName('M_barrel02'/'M_barrel03', 1)`，坐标看起来是姿势本地空间；`atan(dx, dy)` 取负就是相对 Actor 前向的水平角，`atan(dz, 水平距离)` 是仰角。修正后实测 6 个真实炮塔停火状态：VISyaw=-77.0/23.5/-54.3/68.4/-3.9/-28.3 对 fTurretYaw=-76.1/24.4/-53.8/67.5/-4.3/-29.1，VISelev 也等于 16.3+fAimPitch。手动 `PlayAttack()` 期间 `bAttacking=true` 前向姿势，结束后回到混合空间且方向和俯仰仍是最后瞄准值。UGC Lua 没有 `math.atan2`，用 `math.atan(y, x)`。

相关：[[careat-turret-shell-fx]]、[[careat-carcannon-autotarget-damage]]

## 2026-12-17 PT_C/PT03 与混合动画常驻修复
- 资产配置已统一收敛到 `Script/GameConfigs/TurretAssetConfig.lua`（按 `[Type][Tier]`，含 `MeshByTypeTier`、`AimBlendByTypeTier`、`BoneByTypeTier`、`MuzzleFxByTypeTier`、`ShellFxByTypeTier`、`ImpactFxByTypeTier`、`DirAnimByType` 等），`BP_CarTurretPawn`、`BP_TurretShell`、`TurretPanel` 不再各自手写路径。新增 Lua 已登记 `UGCLuaBindFiles.txt`。
- PT_C（Type=1 Tier=3，Car_Turret ID=7/Quality=4，物品 1014，图标 `Icon_UGC_PT_C`）：模型 `Mesh/PT/SK_UGC_PT_C`，攻击动画 `Anim/PT/UGC_PT_Attack_C_Anim`，AimOffset `Anim/PT/PT03/PT03`，炮口闪光 `P_CG035UGCM_Turret_PT_C_01`，飞行 `/Game/UGC/Arts/Turret/Effect/Turret/Particle/P_Turret_PT_C_01`，命中 `P_CG035UGCM_Turret_PT_C_03`。
- PT_C 骨骼必须覆盖：`BoneByTypeTier[1][3] = { szMuzzleBone='M_barrel03', szPitchFromBone='M_barrel02', szPitchToBone='M_barrel03', fPivotForward=0, fPivotUp=62, fBarrelLength=125, fPitchSign=1, fPitchZeroByTier={ [3]=19.3 } }`。不覆盖时攻击动画中炮管翻到后下（`02→03` 仰角 -76°）；覆盖后攻击中 34.36°、停火 34.15°。PT03 15 样本（X=±180/±90/0,Y=±60/0）与 PT02 一致。
- **8 向混合被攻击动画盖掉的根因**：`bAimBlend and not bAttacking` 时混合才生效，而攻击动画 `UGC_PT_Attack_B/C_Anim` 长 1.533s > 冷却 1s，连射时每次 `OnRep_nFireCount` 重置攻击计时，`bAttacking` 永远 true → 混合空间从不进入。
- **现规则**：有 `AimBlend` 的档位 `PlayAttack` 不切序列帧、不置 `bAttacking`；混合空间常驻，每帧 `SetBlendSpaceInput(Vector.New(-(fShowYaw or 0), fShowPitch, 0))` 后 `CopyPoseFromSkeletalComponent`，开火只在 Pose 上叠 `ApplyAimRecoil(DeltaTime)`（0.18s、4°、绕 `AssetCfg.BarrelBone` X 轴）。无混合档位（PT_A/SBT/HJT）仍走攻击序列帧。`OnRep_bHasTarget` 不覆盖混合姿势；`OnRep_nFireCount` 仍 `PlayMuzzleFx`。
- 验证方法（客户端探针）：`Pos:GetBoneLocationByName(from/to,1)` 量 `visYaw=-math.deg(math.atan(dx,dy))`、`visElev=math.deg(math.atan(dz, sqrt(dx²+dy²)))`（无 `math.atan2`）。连射 4 发（每 1s `PlayAttack()`）全程 `bAimBlend=true`、`bAttacking=nil`、`visYaw=45.0/elev=49.57`；开火后 0.1s 后坐到 `46.5/50.81`、随后回落。DS 下发 `fTurretYaw=45/fAimPitch=30/bHasTarget=true`（不写 `LockedTarget`）同样进入混合。
- 测试注入坑：`VIM:AddVirtualItem` 必须 `target:'ds'` 才进 DS 库存，客户端调用只影响本地；不要往 DS 炮塔 Actor 写 `LockedTarget`（会超时/异常），只写复制字段 `fTurretYaw/fAimPitch/bHasTarget`。

---

## 附录：careat-turret-shell-fx

炮塔炮弹 `BP_TurretShell` 的特效分两处，别放错：

- **飞行（发射）特效**：BP 上的 `ParticleSystem` 组件，Lua 在 `SetupVisual()` 里 `SetTemplate`，按炮塔类型 `nTurretType` 取 `CONFIG_SHELL_FX`，没配再按 `nTier` 落回旧的三档 `P_Turret_PT_A/B/C_01`。类型由炮塔 `FireShell` 传，`nTurretType` 已加进炮塔的复制字段。
- **命中爆炸**：不在 Lua 里生成，走蓝图 CDO 的 `EffectList[0]`（`EventCondition=ApplyOnImpact`）→ `Effects[0]` 的 `ProjectileActionEffect_Particle.ParticleTemplate`。DS 播、客户端也能看到（日志里是 `Emitter_xx.ParticleSystemComponent0 ActivateSystem`）。原来沿用 M202 的 `ParticleScale=0.4`，换 CG035 原生特效后太小看不清，2026-12-03 已改成 1.0。

当前用的是黄色档：飞行 `P_CG035UGCM_Turret_SBT_A_Yellow_01`、命中 `..._A_Yellow_02`（A 档黄色是唯一 `_01`/`_02` 成对的黄色套，C 档只有 `_02`）。

- **炮口开火闪光**（2026-12-03 补）：`BP_CarTurretPawn:PlayMuzzleFx()`，客户端在 `OnRep_nFireCount` 里每发调一次（开火那一刻，不是动画通知）。粒子组件用 `SpawnEmitterAttached` 挂在 PoseMesh 的炮口骨骼上，只建一次，每发 `Activate(true)`，`UpdateMuzzleFx` 里 0.12 秒后 `Deactivate`。**不要每发 `SpawnEmitterAtLocation` 新建**：这个引擎里 `bAutoDestroy=true` 不生效，车开走后原地会留下一串闪光残影。资源表 `CONFIG_TURRET_MUZZLE_FX` 目前填「哨兵塔开火特效1」= `P_CG035UGCM_Turret_SBT_A_01`，缩放 1.5（同目录还有 `_A_02`、`_C_02`、`SBT_Hit_01` 受击可换）。带颜色后缀的 `_01`/`_02` 是光弹/爆炸，不带颜色的是开火/受击这类。

**数值位置**：2026-12-03 起炮塔可调数值收在 `GlobalConfig` 的「战车炮塔」段，全部 PascalCase 命名（`TurretYaw`/`TurretShellSpeed`/`TurretBurstInterval` 这种，不用 `CONFIG_` 前缀）；炮塔脚本只留模型绑定数据（骨骼名、轴高 58、炮管长 92）和资源表（档位模型/动画/特效路径）。每类型的射界/半径/伤害倍率/冷却/连发次数在 `Car_Turret` 表。

**连射**：打几发由表列 `BurstCount` 决定（2026-12-03 新增；1 号炮塔=1 单发，2 号哨兵塔=30），`GlobalConfig.TurretBurstInterval=0.08` 只控制一梭内每发间隔。`GetShellDamage` 返回**一梭总量**＝攻击力×`SkillValue`%，`FireShell` 里除以 `GetBurstCount()` 摊到每发；`PlayAttack` 连发时按 0.08 压动画，单发按原速播一遍。哨兵塔现有 `UGC_SBT_Attack_*` 是 2.0 秒单发动画，连发压到 0.08 秒等于 25 倍速，必须让美术出短动画，否则只有糊影。

CG035 炮塔特效命名：`P_CG035UGCM_Turret_<类型>_<档位>_<颜色>_<序号>`，`SBT`=哨兵塔，`_01`=飞行光弹、`_02`=命中爆炸（掉落物那种常驻球用的是 `_02`）；颜色缺省那套就是红色。2026-12-03 起哨兵塔单独占 `Car_Turret` 表 **Type=2**（CD 0.5s、射界 60°、半径 1200、`SkillValue=2400`＝整梭，除以 30 发后每发 80% 攻击力；单体，不配 `TurretExplosion[2]`）。`PlatformTurretType=2` 在 GlobalConfig，UGCPlayerPawn 生成炮塔时写进 `Turret.nTurretType`；Type=1 仍是策划表里的"炮塔"（单发 200% 范围、爆炸 300）。

改 `EffectList` 里的对象属性不能直接赋值（Complex property 守卫），要走 `call_toolset("UGCAskQ.UGCObjectToolset","SetProperties",{InstancePath, ValuesJson})`，对象路径形如 `/<pkg>/BP_X.Default__BP_X_C:ProjectileActionEffect_Particle_0`。

**种类接进装备界面（2026-12-03）**：`UGCPlayerPawn` 加了按炮位存的 `tbPlatformTurretType`，和档位一起用 `"tier:type,..."` 串同步；入口 `InstallPlatformTurret(slot, tier, type)`，服务端校验 type 必须在 `Car_Turret` 表里，已有的炮塔走 `SetTurretType` 清缓存重取（射界/半径/倍率/冷却）。`TurretPanel` 的 5 张卡改成按表里 Type 升序生成（最多 5 张，没有的卡收起），卡上只有图标+剩余数量，名字/描述没接，右边详情面板还是 WBP 静态占位；安装固定档位 1。开局默认种类仍由 `GlobalConfig.PlatformTurretType=2`（哨兵塔）决定，所以新 PIE 六个炮位默认全是哨兵塔——想默认 1 号炮塔就把这个值改成 1。两种种类目前共用同一套 SBT 模型（表 Blueprint 列没用），看起来一样但数值不同。

**装备界面其它部分（2026-12-03 补）**：
- 图标走 `Car_Turret` 表的 `Icon` 列，`/Game/UGC/Arts/Turret/Icon/Icon_UGC_<PT|SBT>_A`（同目录还有 BNT/HJT/JGT/PHT/QHT/SDT 和 `_Mall` 变体可直接用）。卡片和 6 个炮位图标都按种类取，槽位没配图时用种类色染通用图标。
- 右侧详情 `RefreshDetail()` 按选中的种类刷：名字、`AttValue`、`Range`、`SkillValue/BurstCount`（每发百分比）、`Des` 占位符（`TurretConfig.GetDesc`）。"5阶"角标和详情配图还是 WBP 静态的。
- **卡面图标要和卡底抢层级**：`Image_Card_N`（TP_CardBgN 底色）和 `Image_TurretIcon_N` 在 WBP 里同为 ZOrder 0，纯背景卡上图标会被卡底盖住（第 2 张卡看不到哨兵塔图标，第 1 张却正常，纯看绘制顺序）。`RefreshCardCounts` 里给图标 `imageIcon.Slot:SetZOrder(2)` 才稳定显示。
- 中间展示台的车：`TurretPanel:ApplyShowcaseCar` 用 `CarModelConfig` 默认车型（皮卡 Q_Pk）换车壳，**必须再播 `szAnim`**（`SetAnimInstanceClass(AnimSingleNodeInstance)` + `PlayAnimation`），否则显示摊平的原始网格；资源异步加载可能第一次拿不到，`TryShowcaseAnim` 在 Tick 里重试。整车用 `ShowcaseCarDrop`（厘米）往下挪来对齐面板中心。
- 一键安装：把选中种类往空炮位上装，按剩余数本地扣减（服务端回包前的循环保护）；一键合成仍是占位。

Lua 字符串里写死的特效路径必须登记 `ReferenceAssetList.txt`，否则手机包丢资源（见 [[ugc-lua-get-class-and-softpath]]）。

相关：[[careat-carcannon-autotarget-damage]]、[[careat-hurt-smoke-particle]]

## 2026-12-22~28 补充
- 炮塔整体缩放 `PlatformTurretScale` 1.5 → 2.25；`TurretScale` 是另一层缩放，别混。
- 12-23 加激光、火箭命中特效（按类型）；12-28 提交「添加炮塔攻击音效」。
- 12-21 后炮塔 ID/品质配置见 [[careat-turret-gacha-loop]]、[[careat-turret-add-type-sop]]。
