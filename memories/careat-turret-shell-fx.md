---
name: careat-turret-shell-fx
description: CarEat 炮塔炮弹特效链路：飞行特效按类型取、命中爆炸在 EffectList，CG035 SBT 资产命名规则
metadata:
  node_type: memory
  type: project
  originSessionId: b6e6d2de-b576-4a93-8236-6049181ab52a
  modified: 2026-12-03T08:41:46.899Z
---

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
