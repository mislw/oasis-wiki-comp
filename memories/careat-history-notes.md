---
name: careat-history-notes
description: 闪电塔技能原型、炮塔基类方案、火箭塔 Type4、炮塔技能设计稿、展示台 SceneCapture 原型、战车五部位、11 月养成对照、吞吞堡垒碰撞参考、主界面旧规格、场景图归属、刷怪点丢失事故
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：careat-turret-lightning-skill

> **2026-12-17 已被正式实现取代**：闪电塔正式为 Type=5、物品 1019、Car_Turret 行 ID 10，参数与特效口径见 [[careat-turret-add-type-sop]] 顶部「2026-12-17~20 现状」；下文是 12-04 的原型记录。

2026-12-04 做的原型（未开 PIE、未提交）：照星穹「武器做成技能、播动画时按时间点出伤害」的机制，把 CarEat 闪电塔（Type=4）做成一条技能。

**资产**：`/CarEat/Asset/Blueprint/Prefabs/Skills/Turret/Skill_Turret_Lightning`（由 `Skill_CarTurret` 复制，父类 `PESkillTemplate_Base_C`，槽位 `Skill.Slot.Slot0`，CD 2s）
- 状态：`Normal`（入口，无 Sequence）+ `CastSkill`（1.2s，有 Sequence）
- 三条任务轨（都是 `MovieScenePESkillTaskTrack`，没有动画轨）：
  - `PESkillTask_SelectTargets` 0–1.2s，Sphere 选择器，Interval 0.2
  - `PESkillTask_Lua` 0.3–0.45s，`ActivateFunction.FunctionName = 'DoDamage'`
  - `PESkillTask_SpawnParticle` 0.3–0.6s，`P_Turret_SDT_A_01`，`SpawnTarget = SelectTarget`

**脚本**：`Script/Blueprint/Prefabs/Skills/Turret/Skill_Turret_Lightning.lua`
- `DoDamage`：仅服务端；伤害取 owner 的 `GetShellDamage()`（战车攻击力 × 表倍率）；对选中目标逐个 `ApplyDamage`，然后最多再链 4 跳、每跳搜索半径 600，排除自己（`M.nSlot == nil`）和已打过的目标。
- 每跳调 `UGCGameState:MulticastRPC_PlayLightningBeam(Prev, M)` 画电弧。

**表现**：`Script/Blueprint/UGCGameState.lua` 末尾的 `MulticastRPC_PlayLightningBeam`，客户端在 `Prev` 位置 +100Z 生成 Beam 粒子 `P_Turret_SDT_C_02`，按两点距离/角度设旋转，`BeamTarget = {X=距离,Y=0,Z=0}`。

**登记**：`UGCLuaBindFiles.txt` 已加技能 Lua；`ReferenceAssetList.txt` 已加 `P_Turret_SDT_A_01`、`P_Turret_SDT_C_02`。

**已知缺口**：
- SDT 塔只有 Idle 动画（`.../Anim/SDT/UGC_SDT_Idle_A/B/C`），没有攻击动画，所以没有动画轨——「播动画的同时出伤害」要等美术。
- 技能还没挂到炮塔（需要 `InitialPersistEffect` 或 `UGCGameState` 侧 `UGCPersistEffectSystem.AddSkillByClass`）。
- 现有闪电塔的正式实现仍是炮弹链：`FireShell` 写 `nChainLeft/fChainRadius/tbChainHit`，`BP_TurretShell:ReceiveOnImpactBP` 调 `TryChain` 从爆点再发一颗（见 `D:\tools\careat-docs\炮塔新增与接表流程.md` 第 7 节）。技能版是并行的第二条路，用来验证「塔 = 蓝图 + 技能」这个方向。

**Why**：用户想确认星穹那套「技能驱动武器」能不能搬到塔上，并且倾向用它替掉塔里的手写开火逻辑。
**How to apply**：继续这个原型时先决定挂载方式（蓝图 `InitialPersistEffect` 还是运行时 `AddSkillByClass`），再开 PIE 验电弧/伤害；编辑器预览看不到炮塔模型和电弧，原因见 [[ugc-skill-editor-preview-limits]]。

相关 [[careat-turret-base-class-plan]]、[[careat-turret-add-type-sop]]、[[skill-editor-state-machine-pitfalls]]。

---

## 附录：careat-turret-base-class-plan

2026-12-04 定案：炮塔从「一个 Pawn 管七种塔」改成「一种塔一个蓝图（整塔资产）+ 公共 Lua 基类」，照赤壁「一种塔一个蓝图 + 对应技能」的做法。用户明确要求先做基类、后续按它扩展；但当场说了「你先别动」，所以一行代码没改。

**为什么要改**：现在 `BP_CarTurretPawn`（父类 `BP_UGC_GenericMobPawn_Base_C`，Lua 1310 行）一个类服务 7 种塔，模型/动画/朝向/特效全靠 `TurretMeshPathsByType`、`TurretDirAnimByType`、`TurretYawByType`、`TurretMuzzleFx` 这类表按 `nTurretType` 分支；车上的炮位只存一个 int。后果：塔没有"实体"，模型是 Lua 运行时 `SetTurretType` 挂的，离开运行时在编辑器里什么都不是；专属参数越加越乱（喷火塔已经开了 `TurretFlameXxx` 全局名的坏头）。见 [[careat-turret-add-type-sop]]。

**目标结构**：
- 蓝图：每个塔一个蓝图，自带 SkeletalMesh + AnimBP + `InitialPersistEffect`（技能），参数用蓝图变量/DataAsset。新塔做法 = 复制一个塔蓝图换网格换参数 → 表加一行。
- Lua：`Script/Common/TurretBase.lua` 放公共逻辑——转向/甲板倾斜/炮管俯仰、索敌、锁定、开火节拍、模型动画特效、复制字段；子类只提供 profile 表（模型/动画/朝向/特效路径）和钩子（`OnFire`、`UpdateSpecial`、`IsFlameTurret` 之类）。

**两条硬约束**：
1. 通用数值（射界/索敌半径/CD/倍率/连发数）继续走 `Car_Turret` 表按 Type 读，别搬进蓝图，否则调一次平衡要开 7 个蓝图。
2. 公共逻辑必须抽基类，不能复制 7 份；否则后期最痛。

**技术坑（动手前先记住）**：
- `BP_CarTurretPawn.lua` 里 `ReceiveBeginPlay`、`ReceiveTick` 用了 `BP_CarTurretPawn.SuperClass.xxx(self)`（第 235、369-370 行）。纯 Lua 基类模块没有 `SuperClass`，所以子类壳要自己先调 `ClassName.SuperClass.xxx(self)`，再调 `Base.xxx(self)`，基类里不能留 SuperClass 调用。
- UGC Lua 绑定可能只枚举返回表的 key，不能依赖 `setmetatable({}, {__index=Base})`。子类要用 `for k, v in pairs(Base) do T[k] = v end` 复制函数，再覆盖自己的。
- 迁移顺序：闪电塔先做样板（它本来就在原型阶段，顺手验基类）→ PIE 验证 → 再逐个迁 1/2/3 号塔。老类在样板跑通前保持原样，避免没验证就动三种在用的塔。

**Why**：用户要的是后期加塔、换模型、挂技能都别再改同一个大脚本，也别让没验证的重构把 1/2/3 号塔搞坏。
**How to apply**：接到"做基类/重构炮塔"的任务时，先按上面的蓝图+Lua 分工做闪电塔样板，改完必须 PIE 验证转向/开火/喷火/动画四项，再谈迁移老塔。

相关 [[careat-turret-add-type-sop]]、[[careat-turret-lightning-skill]]。

---

## 附录：careat-rocket-turret-type4

2026-12-06 火箭塔按 [[careat-turret-add-type-sop]] 的「按类型分支」流程接入完成，PIE 验证通过：装炮、索敌、锁定、发射火箭弹、落点范围伤害、三档模型切换全部正常，Lua 零报错。**剩一件事没做：炮管连续瞄准**（用户明确要求「肯定也是需要炮管瞄准的呢」），明天接着修。改动都还在工作区未提交，由用户本人提交推送。

**改了哪些文件**：`BP_CarTurretPawn.lua`（模型/攻击动画/12 向动画/炮口骨骼/几何量/炮口特效/`IsRocketTurret`/`GetAimPoseKey`/`GetAimGeometry`）、`BP_TurretShell.lua`（尾焰特效 + `BindMuzzle` 改用炮塔自己的炮口骨骼）、`GlobalConfig.lua`（`TurretExplosion[4]=350`）、`TurretPanel.lua`（`ShowcaseTurretMeshByType[4]`）、`Car_Turret.uasset`（新行 4）；另含炮塔槽位拆到 `Script/Common/PlatformTurret.lua` 的重构。

**表行 4**：Name 火箭塔 / Type 4 / Quality 1 / Range 90 / Radius 1400 / AttValue 10000 / SkillValue 300 / SkillCD 2.5 / BurstCount 1 / Icon `/Game/UGC/Arts/Turret/Icon/Icon_UGC_HJT_A`，范围半径在 `TurretExplosion` 不在表里。

**资源**（根 `/Game/UGC/UGCMobile/Increase/CG035/Turret/Arts_Player/`）：模型 `Mesh/HJT/SK_UGC_HJT_A|B|C`；攻击动画 `Anim/HJT/UGC_HJT_Attack_A|B|C`；12 向动画 `Anim/HJT/HJT01|02|03/`，键名统一 F/FU/FD/R/RU/RD/L/LU/LD/B/BU/BD，B、C 档的 B/BU/BD 换成 RE/REU/RED，B 档 FU 用 `Skeleton_FU`；特效 `Arts_Effect/Particle/P_CG035UGCM_Turret_HJT_A_01`（开火，缩放 4）、`_02`（尾焰，缩放 6）、`_03`（攻击动画 notify）。

**HJT 骨架实测（1 倍模型）**：三档都只有 8~10 根骨骼，`Root → body → M_barrel → 各侧管`；**三档都有 `M_barrel`**（A 索引 2、B 索引 3、C 索引 2），所有炮管都挂在它下面，绕模型 X 轴转 = 俯仰，它是连续瞄准唯一正确的转轴。两侧管座 Z≈109、Y≈-8。

**两个待修点**：
1. 俯仰现在是贴片方案：`UpdateBarrelPitch` 火箭分支只按 `GetAimPoseKey()` 播 F/FU/FD 三档姿势（阈值 `TurretPoseUpAngle=20`、`TurretPoseDownAngle=-5`），不转骨骼。首版照 SBT 写骨骼补偿，HJT 没那些骨骼名，刷 `Invalid Bone Name` 就整段跳过了。修法：拷完姿势后量 `M_barrel` 与炮口连线的当前俯仰，差值绕模型 X 轴 `SetBoneRotationByName('M_barrel', ...)`（同 SBT 分支 `:557-567` 写法，量炮管方向那条线）；改完三档姿势可去掉或只留 F。注意 PoseableMesh 的 SetBoneRotationByName 只能在 tick 里调，tick 外批量调触发 Ensure 卡死客户端。
2. 炮口骨骼（A 档独有中心顶端骨骼，`BP_CarTurretPawn.lua:210` 字面量）在 B、C 档骨架里**不存在**（`skeleton_find_bone_index` 验证：A=3、B=-1、C=-1），2/3 档炮口闪光和 `BP_TurretShell:BindMuzzle` 会退化，需要按档位覆盖炮口骨骼。

**调参位置**：几何量 `TurretBoneByType[4]`（fPivotForward 20 / fPivotUp 109 / fBarrelLength 55，均 ×TurretScale）；俯仰范围/转速/初始角在 GlobalConfig `TurretPitchMin/Max/Rate/Idle`；瞄准/停火角 `TurretAimAngle/TurretStopAngle`、锁定 `TurretLockTime`。

**验证注意**：炮位 1 扇区 center=150°、arc=60（左前），靶子要按 `GetSectorConfig()` 方向生成；客户端用 `UGCActorComponentUtility.GetAllActorsOfClass` 找炮塔；`GetBoneLocationByName` 只有 `PoseableMeshComponent` 有。相关：[[careat-turret-model-sbt]]、[[careat-turret-shell-fx]]、[[careat-turret-add-type-sop]]、[[careat-turret-base-class-plan]]。

---

## 附录：careat-turret-skill-spec-2026-11

CarEat（吞噬战车）炮塔技能设计稿，2026-11-30 用户贴表定下来的，按这张表一塔一塔实现。伤害统一按「战车攻击力 × 倍率」算，不是固定值。

**数值以腾讯在线文档为准**：用户说策划后面会把这张表补进腾讯文档，到时候直接用 tencent-docs MCP 查线上最新，不要拿下面这份快照当真（快照只保证 2026-11-30 是对的）。文档入口见 [[careat-tuning-doc]]。

## 炮塔（7 种，每列都可配）

| ID | 类型 | 冷却 | 射界角度 | 索敌半径 | 效果 | 可配参数 |
|---|---|---|---|---|---|---|
| 1 | 炮塔 | 1s | 120° | 1500 | 发射一枚蓝色炮弹，造成攻击力×200% 的范围伤害（爆炸半径 300） | 范围伤害倍率、爆炸半径 |
| 2 | 哨兵塔 | 0.5s | 60° | 1200 | 连续发射 30 发机枪子弹，每发造成攻击力×80% 单体伤害 | 连续发射次数、子弹伤害 |
| 3 | 喷火塔 | 1s | 60° | 1000 | 喷火 5s，每秒对喷火范围内敌人造成攻击力×150%（30° 扇形，半径 800） | 喷火时间、喷火扇形角度、喷火持续时间 |
| 4 | 闪电塔 | 2s | 360° | 2000 | 链式闪电，最多弹射 4 次，每次造成攻击力×400% 伤害 | 弹射次数、伤害倍率 |
| 5 | 火箭塔 | 2s | 360° | 2000 | 连发 3 枚导弹（间隔 0.2s），每枚造成攻击力×400% 范围伤害（爆炸半径 300） | 发射导弹数量、伤害倍率 |
| 6 | 冰能塔 | 1s | 360° | 1500 | 冰能光球，攻击力×200% 单体伤害 + 降移速 20%，持续 3s | 伤害倍率、降移速百分比、减速持续时间 |
| 7 | 激光塔 | 3s | 120° | 1500 | 发射宽 300、半径 1500、持续 5s 的激光，每秒对路径上敌人造成攻击力×300% 伤害 | 持续时间、激光宽度、伤害倍率 |

## 阵列核心

战车装载某类炮塔数量 ≥3 个时激活对应核心。

**火箭塔核心（5 级）**
1. 每 30s 投 1 枚核弹，攻击力×5000% 范围伤害（爆炸半径 600）
2. 爆炸半径 +20%
3. 爆炸后留 5s 辐射区域，每秒对区域内敌人造成攻击力×1000%
4. 伤害倍率提升为 7000%
5. 额外再投 1 枚核弹

**闪电塔核心（5 级）**
1. 每 30s 召唤雷云（半径 800），持续 10s，每 2s 对范围内每个敌人落雷，造成攻击力×5000%
2. 雷击伤害 +20%
3. 雷击间隔降到 1s
4. 雷云范围 +30%
5. 雷云会移动并自动寻找目标攻击

## 落地注意

- 已有的炮塔挂载/索敌是 [[careat-chariot-parts-design]] 里那套：6 个装载位、每座 60° 扇区、`GetCarPartConfig` 取配置；技能要挂在这套之上，不要另起一套索敌。
- 「冷却时间 / 射界角度 / 索敌半径」正是那边遗留的缺口——炮位表没有类型列、`nTier` 没赋值也没复制，接技能之前得先补。
- 技能实例走独立技能资产的套路（参考 [[careat-boost-skill]] 的 `Skill_CarBoost`），参数进 `GlobalConfig`。
- 伤害倍率要跟 `Car_Atk` 属性走（[[careat-attribute-library]]），不要写死数值。

相关 [[careat-carcannon-autotarget-damage]]、[[careat-main-flow-status]]。

---

## 附录：careat-turret-showcase-scenecapture

炮塔面板中间红框做成"英雄展示"式 3D 战车展示台，2026-11-30 起做原型，2026-12-01 继续。

**已落地的资产链**（都在 CarEat 项目内）：
- `Asset/UI/TurretShowcase/BP_TurretShowcase`：CarMesh（SkeletalMeshComponent，SM_ST_VH_ArmedCar011_AI_z）+ Turret_1..6（SkeletalMeshComponent）+ KeyLight（PointLight）+ Capture（SceneCaptureComponent2D，TextureTarget=RT_TurretShowcase，PrimitiveRenderMode=2 仅显示列表，Fog 显示标志已关，曝光 Min/MaxBrightness 钉 1.0）
- `Asset/UI/TurretPanel/RT_TurretShowcase`（700x508，与展示框 658x478 同比例）+ `MI_TurretShowcase`（父材质 AvatarCaptureMatV3，参数 NoAlpha/GammaCorrection/SqrtFactor）
- TurretPanel.uasset 加了 Image_Showcase（贴 MI，ZOrder -1）、Image_Backdrop（-2）、Button_ShowcaseDrag（透明按钮，ZOrder -1）
- `Script/UI/TurretPanel/TurretPanel.lua` 里 SetupShowcase/SpawnShowcase/RefreshShowcaseTurrets/UpdateShowcaseRotate 全流程已接

**已验证的运行时事实**：
1. 用 `GameplayStatics.GetAllActorsOfClass(pc, cls):Get(1)`（返回 TArray 包装，用 `:Num()`/`:Get(i)`）可以拿到运行时的展示台 actor，再取 `actor.Capture` / `actor.KeyLight`。
2. `UImage:GetDynamicMaterial()` 能拿到 MID，`SetScalarParameterValue` 立即生效 → 调材质参数不用重启客户端。
3. **Lua 直接改 `PointLightComponent.Intensity` 不生效**（组件没有 MarkRenderStateDirty 绑定），必须改蓝图资产再重启客户端。
4. 真实炮塔挂载：炮塔相对 Pawn = (Slot.fForward, Slot.fRight, Slot.fUp - 88)，即 z=50-88=-38。展示台 CarMesh 相对 (0,0,-160)、缩放 1.2，与玩家 Pawn 一致，炮塔数值可直接照抄。
5. **颜色问题已经查清，是误判**。面板里那台锈红色战车是 `Image_Backdrop` 的美术底图（全屏 1920x1080 宣传画），不是捕获画面；把 Image_Backdrop 关掉后才看到真实捕获内容。捕获本身颜色是对的：`RTF_RGBA8 + CaptureSource=2(FinalColorLDR) + MI GammaCorrection=2.2` 出来的车，和游戏主视角里的车一致（这车的真实外观就是浅紫灰，不是红锈）。
6. RT 参数经验：`NoAlpha=1` → 捕获区域不透明，背景是 RT 的 ClearColor（纯黑）；`NoAlpha=0` → 半透明，会透出后面的底图/世界，看起来发白。`SqrtFactor=1` 会把中间调大幅提亮（sqrt），显得发灰。
7. ShowOnlyActors + PrimitiveRenderMode=2 生效：在 Lua 里直接赋值 `Capture.ShowOnlyActors = {Actor}` 没问题，世界地形不会进捕获（日志没有 pcall 失败）。
8. 炮塔网格的白/奶白+青色就是它本身的材质（UI 槽位图标也是这个配色），不是渲染错误。
9. 真实数据（PIE 实测）：Pawn 世界 Z=342.2，CarMesh 组件世界 Z=94.2、缩放 1.2 → 车壳相对 Pawn 是 **-248**，不是展示台 BP 里用的 -160；炮塔相对 Pawn 是 z=-38（50-88）。所以展示台车壳应改成 -248 才能和真实车对齐。
9b. **2026-12-01 复查补正**：真车 CarMeshComponent 挂在 `MeshContainer` 下，相对 MeshContainer 是 (0,0,-160)、**Yaw -180**；MeshContainer 本身相对 Pawn 是 -88，所以车壳相对 Pawn 合计 -248。展示台 CarMesh 是 Yaw 0 → 车头车尾反了，前炮位(+X 110)落到车尾，这是"挂载位置不对"的主因。展示台应改 CarMesh=(0,0,-248)、Yaw -180；Turret_1..6 的 (fForward,fRight,-38)、Yaw -90 与真车一致不用动。Pawn 胶囊半高 240、半径 190。
10. 日志里每帧刷 `LDR render to scene color because View.bIsSceneCapture`，属正常提示，不是错误。
11. **2026-12-14 补正**：`CaptureSource=2(FinalColorLDR)` 现在对任何材质（含 /Engine/DefaultMaterial）都输出纯白，Raw RT 整块白，不是材质也不是打光问题；改 `CaptureSource=0` + `AutoExposureBias=-1.5` 后画面恢复正常。KEYLIGHT 强度 0/800/1500 截图完全没区别（车壳走自发光材质）。细节见 [[careat-turretpanel-art-rebind-2026-12]]。

**当前卡点**：炮塔挂载位置（展示台车壳 z 用错成 -160，应为 -248；炮塔网格组件本身是否还需要额外偏移未验证）。背景需要去掉/换掉（用户 12-01 说可以换简单背景）。

**交接提示**：用户 2026-12-01 上午说"先停一下，让另一个大哥来做"，工程内本轮没有新增写入；资产备份在 `%TEMP%\careat_bak_20261201\`。

**观察通道**：PIE 客户端可能出现在第二块显示器（x>2560）。用 Temp 下 `list_all.ps1` 找 `PIEPlayer_T1_10001` 窗口拿 hwnd，再用 `capture_hwnd.ps1` 截图，`crop.ps1` 放大面板区域。`UGCPlayerController:ReceiveBeginPlay` 是"客户端进游戏"的日志标志（每次重启日志会轮转成新文件）。

相关：[[careat-main-flow-status]]、[[ugc-pie-verification-pitfalls]]、[[ugc-editor-cache-and-refresh]]

---

## 附录：careat-chariot-parts-design

CarEat（吞噬战车）按设计图要做五部位可替换：炮塔 / 炮塔平台 / 头部装置 / 车体 / 引擎。2026-11-13 定的做法：

- **部件全部纯 Lua 运行时建**，不在蓝图里摆组件。原因：车壳本身就是变身 Buff 在 `InitPresetMesh` 里动态创建的 SkeletalMeshComponent，蓝图组件在 Pawn 空间、和带旋转缩放的车壳空间对不齐；档位一变炮位数量也变（1→4）。
- 挂点按车壳包围盒算，换车模型自动跟随；全部可 diff、可版本管理，不进二进制资产。
- 对外接口保持稳定：`GetCarPartMount / GetCarPartMountLocation / GetCarPartMountRotation`、`GetPlatformSlotCount`、`GetHeadStar`。配置统一走 `GetCarPartConfig(nPartType, nLevel)`，`CarPartType = { Platform=1, Head=2, Turret=3, Body=4, Engine=5 }`；字段名按未来表列名（Mesh/BaseMesh/Scale/Yaw/OffsetForward/OffsetRight/OffsetUp/SizeX/SizeY/SizeZ/MountName），以后换 DataTable 只改函数内部。
- **2026-11-16 用户决定先不建表**：`Script/GameConfigs/CarPartConfig.lua` 删除，参数全部内联成 `UGCPlayerPawn.lua` 顶部 `CONFIG_PLATFORM_* / CONFIG_HEAD_*` 常量（与文件原有 CONFIG_ 风格一致），后续要进表再抽。
- **已知短板**：`nPlatformTier` / `nHeadStar` 目前只在 Pawn 实例上改，靠 `ServerRPC → 多播` 通知客户端，中途进房的玩家看不到别人车的档位。正规做法是改成 Lua 复制变量 + `OnRep`，写法见 [[ugc-lua-replicated-properties]]。
- **2026-11-19 平台炮塔射界口径（用户口述）**：平台在车壳上、炮架下；6 个装载位（前 2 / 侧 2 / 后 2），每座炮塔索敌射界约 60°，6×60 覆盖 360°；**射界角度和索敌半径都要可配**，方便策划调。规划文档：`planning/car-platform-turret-sectors-2026-11-19.md`。
- **2026-11-19 当天已实现又整体回退（重要）**：`UpdatePlatformTurrets` / 扇区索敌 / 转向夹紧 / 平台贴车顶（fUp=128）/ `bReplicateMovement=false` / `HealthBarWidgetClass=nil` 都做过并 PIE 验过，但炮塔头顶仍有 "None 100/100" 血条与名牌（BeginPlay 改属性来不及，要改 CDO），用户要求先回退。`UGCPlayerPawn.lua` 已 `git checkout` 回 HEAD，实现代码与资产备份在 `C:\Users\Administrator\.codex\tmp\careat-platform-turret-20261119\`。未跟踪的新文件 `BP_TurretShell.lua`、`Skill_CarTurret.lua`、`Script/Blueprint/Prefabs/Turret/` 仍留在工程里（不再被调用）。
- **2026-11-19 单炮塔落地（用户已确认位置正确）**：只挂一座 `BP_CarTurretPawn` 到车壳左前，服务端 `SpawnActor` + `UGCActorComponentUtility.AttachToActor`（KeepRelative），之后炮塔只写相对旋转、不写世界位置，跟车不再延迟；`DisableMoveSmooth()` 关掉 SimulateSyncSmooth / VelocitySimulatorSmooth / CrowdAgent 的 Tick。**调参入口**：`Script/Blueprint/UGCPlayerPawn.lua` 顶部 `CONFIG_PLATFORM_TURRET_LOCAL = { fForward = 60, fRight = -40, fUp = 50 }`（单位厘米，fUp 是与胶囊中心的差，实际相对 Z = fUp - 88）；另外 `CONFIG_PLATFORM_TURRET_ARC/RANGE` 是射界与索敌半径。改完必须重启 PIE（核心 Pawn，reloadlua 不可靠）。
- **2026-11-19 六炮塔落地（当前状态，已验证）**：`CONFIG_PLATFORM_TURRET_SLOT` 6 条，位置 前 110 / 中 -45 / 后 -235（横向 ±55 / ±64，fUp=50，运行时加 `GetCapsuleZOffset()`=-88 得相对 Z=-38），扇区中心 -30/30/-90/90/-150/150 各 60°。服务端 `UpdatePlatformTurrets` → `CreatePlatformTurret`（SpawnActor + AttachToActor + 一次 SetActorRelativeLocation），客户端只写相对旋转。**同期修的两个表现坑**：① 动画只靠 `OnRep_bHasTarget` 切换，复制被合并/漏掉就永久停在 F 瞄准姿势 → 客户端 Tick 加 `CheckIdlePose()` 兜底回 Idle；② `UnlockTarget` 里 `fTurretYaw` 归零，没目标时炮塔回正扇区中心。**教训**：改这个核心 Pawn 用 `reloadlua` 会让 DS 的 `ReceiveTick` 每帧抛 "arithmetic on userdata"，刷两万多条错误，必须 stop/start PIE。
- 遗留：`nTier` 从未赋值 → 6 座全 1 档模型、伤害恒 15、`CONFIG_TURRET_DAMAGE` 三档没生效；炮位表没有"类型"列，`nTier` 也不是复制变量（客户端看不到），换炮塔/接档位前要先补这三条。
- 历史：M134 重机枪炮台实验接入过又被用户要求整体回退，备份在 `C:\Users\Administrator\.codex\tmp\careat-revert\`（`CarPartConfig.pre.lua` 是回退后配置，炮台原版在 `edits.txt`）。最终头部炮台方案见 [[careat-carcannon-autotarget-damage]]。

- **2026-12-01 换 Q_Pk 模型 + 骨骼挂炮塔（当前状态，用户已确认朝向和高度）**：默认车壳换成新皮卡 `Q_Pk`（`BP_TransformCar` CDO：TransformSkeletalMesh=Q_Pk，MeshRelativeTransform 平移 Z -320、yaw 180、scale 15=车模 2 倍，PresetBoxExtend 1152/768/480；车痕参数 -520/300）。炮塔按骨架挂点骨骼摆：**hang4 在车尾、hang2 在车头**（车模原生朝向和车头相反），**L_/R_ 和车身左右是镜像的**（L_hang4 实际在车身右侧）。炮塔缩放 `CONFIG_PLATFORM_TURRET_SCALE=1.5`，`fUp` 上下修正：车尾 -40、中间 0、车头 -50。
  - 扇区要按**实际方位**配：车头 ±30、两侧 ±90、车尾 ±150（正 = 车身右侧）。炮管朝向已经由 `BP_CarTurretPawn` 的 `CONFIG_TURRET_YAW=-90`（模型炮管朝 +Y）保证=actor +X，**不要再加 180**。
  - **对齐口径**：`KismetSystemLibrary.GetComponentBounds(网格组件,false)` 取网格包围盒底边，让底边=骨骼Z+fUp；**不能用 GetActorBounds**，Actor 盒含胶囊，胶囊底比模型底低 121cm（1.5 倍时），看起来整个炮塔悬空。
  - **坑**：`tostring(SkeletalMesh)` 只给 `userdata: 0x...`，`FindCarMeshComponent`/`HideCharacterMeshes` 必须用 `UE.GetName(SkeletalMesh)` 匹配 `CONFIG_CAR_MESH_NAME`，否则车壳永远找不到、炮塔不生成。详见 [[ugc-lua-get-class-and-softpath]]。
  - **热改陷阱**：用 DS `doluastring` 改 `CONFIG_PLATFORM_TURRET_SLOT` 再重建炮塔，只影响服务端；客户端的炮塔用的是自己的 GlobalConfig 副本，会一直显示旧扇区，看起来"朝向反了"。改配置必须 stop/start PIE 两边一起生效。
  - `BP_CarTurretPawn.lua` 和核心 Pawn 一样**不能 reloadlua**：热载后 DS 每帧报 `attempt to perform arithmetic on a userdata value (local 'self')`，必须 stop/start。客户端约 2 分钟加载，DS 日志搜 `CreatePlatformTurret Spawned` 确认 6 座都建出来。

- **2026-12-03 车顶主炮塔 Q_pao 落地（已 PIE 验证）**：车型配置 `CarModelConfig.Models[1].MainTurret = { szMesh = '/CarEat/Asset/CustomGridBody/Q_pao.Q_pao', szBone = 'A_hang', Offset, Rotation, Scale = 1 }`。`UGCPlayerPawn:UpdateMainTurret` 每帧检查，车壳有效后 `STExtraGameplayStatics.DynamicCreateComponents` 建 StaticMeshComponent，`K2_AttachToComponent` 挂到车壳 `A_hang` 骨骼，相对变换清零、相对缩放 1（跟随车壳 15 倍）。**纯表现件、双端各自本地建**，不走 Actor 复制；NoCollision；车壳失效/换车型时 `DestroyMainTurret`，`szMainTurretFailed` 防止资源缺失刷屏。Q_pao 是 StaticMesh（无插槽），骨架里 A_hang 在模型中心顶部（模型坐标 Z≈30.7，车壳包围盒顶 Z≈47），PIE 里主炮坐在驾驶室车顶、炮管朝车头。位置不对只改 MainTurret 的 Offset/Rotation/Scale，不用动逻辑。
- **预览坑**：编辑器里临时 spawn StaticMeshActor 挂到 SkeletalMeshComponent 骨骼前必须 `SetMobility(2)`（Movable），否则 attach 静默失败；`ue.scene_capture` 在本工程拿不到 `editor_set_view_location` 改过的画面（始终返回同一张缓存图），验证靠 PIE 客户端窗口截图。

相关 [[careat-camera-and-view]]、[[careat-main-flow-status]]。

---

## 附录：careat-car-upgrade-recon-2026-11

策划案来源：腾讯文档《【吞噬战车】-策划案汇总》https://docs.qq.com/sheet/DYkp0Z3F1cnV0YXR6 ，页签「主线关卡」+「战车」（2026-11-19 读）。完整对照表存在 `C:\Users\Administrator\.codex\oasis-project-cache\CarEat-5ec51d1fd714\planning\car-upgrade-system-2026-11-19.md`。

【战车】页签 7 节 = 基础属性（战车弹窗/详情页签）、吞噬（一键用光背包动力核）、升级/升阶（0 阶 0 级、每 9 级升 1 阶）、车型获取、皮肤获取、皮肤升级升星、配置项。**对照 HEAD：全部为零**，只有 MainUI 的 `SkillIcon_Absorb` 按钮外观（OnClicked 被注释）和已注释的 `ServerRPC_AbsorbWreck` 可复用；`Asset/Data/Table` 只有官方 ExUIList/UGCBattleItem/UGCWeaponAttachment，无 UGCObject、无自定义表。

六个横切底座缺口（不补则整块做不动）：①属性→战斗无通路（炮击/头部炮台伤害仍是常数）；②战力公式策划未给；③存档 0 行（UGC 可用 `UGCPlayerStateSystem.GetPlayerArchiveData/SavePlayerArchiveData`）；④道具/背包/货币 0，可照抄 RedCliff 的 UGCObject/Cost/ItemQuality/CombatPower/TableHelper；⑤「特殊属性」属性库未定义，CarEat 原生只有 Health/HealthMax；⑥数值量级（示意图到「亿」，现怪几十~几百）。

待策划确认 7 条：车型「达标自动获取」与等级表 `Reward_ID` 发道具两套口径重复且车型表缺「获取等级」列；「②战车皮肤升级配置」实为升星配置、`Star` 释义写成等级；满星转化要按品质但配置项只有单一比例；「0 阶 0 级」与示例「0阶-1级」矛盾、总阶数未定；皮肤升级多材料 vs 升星本体数量；属性示例每级 +1 是占位；属性类型清单缺失。

建议顺序：0 底座（道具/货币/背包/存档/战力占位/属性落地 Pawn）→ 1 等级经验+吞噬 → 2 主线掉核闭环 → 3 战车详情弹窗 → 4 车型/皮肤 → 5 收表 + GM。

**2026-11-19 伤害口径决定（用户：后续再说，不着急）**：CarEat 目前**没有** `Blueprint/Attributes/UGCGlobalDamageCalculation`（工程里找不到），炮塔 15/头部炮 50 都是 `CreateProjectile` 直给，没有任何全局加成通道。官方「全局伤害公式」（属性管理器→伤害公式→推导）是**统一覆写最终伤害的钩子**，不存每个武器的数值；原始伤害仍由伤害来源给。接攻击力时照抄睿哥模板 `StarFleet/Script/Blueprint/Attributes/UGCGlobalDamageCalculation.lua`：`nDamage = Attack*(1+AttackPercent)*暴击*(1+DamagePercent)*(1+DamageAmplify)`，原始伤害只当基底。**前置风险**：wiki 明确「对怪物伤害，伤害公式仅支持新怪物系统」，动手前先确认目标怪用的是哪套怪物系统。另外炮塔 `CreateProjectile` 没传第 8 个参数（伤害类型），头部炮传了 `ERestrictedDamageType.SkillDamage`，做按类型区分前要先统一口径。

**Why:** 用户下一步就要做战车养成，避免再从文档从零对一遍；六个底座决定排期，属性落地是唯一会回头改战斗代码的点。

**2026-11-25 复查（策划案汇总已扩到四个页签：主线关卡 / 战车 / 炮塔 / 武装）：** 「战车」页签给全了升级口径——①吞噬=一键使用背包里所有【动力核】；②动力核分多种类型，每种的经验值、堆叠上限、属性类型、属性值都可配；③等级配置表 ⑤ 字段 `Level / Name / Reward_ID / Att_Type / Att_Value / Need_Exp`，**`Need_Exp` 配增量（升到下一级要多少）、`Att_Value` 配累计量（到该级时的属性总值）**；④默认「0阶0级」、每 9 级升 1 阶，但示例从「0阶-1级」起（矛盾仍在）；⑤吞噬表现要求经验条动画 + 属性跳字 + 战力提示 + 升级特效。配置项一节写「动力核道具 = object表」（即 UGCObject 虚拟物品），与主线关卡「动力核按类型堆放玩家背包」（背包只能装 UGCBattleItem）冲突，需策划确认走对象表+映射还是直接物资表。属性类型清单仍缺，示例里的 `Attack|Hp` 和 10000/9000 都是占位。「炮塔」「武装」是 2026-11-19 之后新增的整块系统（6 炮塔位、射界、一键安装、合成、阵列核心升星），尚未对照现状。

**2026-11-25 占位实现（DataTable 版，已验证）：** 三张自定义表已建在工程里——`Asset/Data/Table/Attribute/{Struct_AttributeConfig,AttributeConfig}`（通用属性表，字段 `AttributeKey/DisplayText/ValueType/SortOrder/Icon/SystemKey`，照赤壁 AttributeConfigRuntime 口径，SystemKey 留空=未接属性库）、`Asset/Data/Table/Car/{Struct_CarCore,Car_Core}`（`CoreName/ItemID/ExpPerItem/StackLimit/AttType/AttValue`）、`Asset/Data/Table/Car/{Struct_CarLevel,Car_Level}`（`Level/LevelName/RewardID/NeedExp/AttType/AttValue`，**一行一条属性**，同 Level 多行由 Lua 合并，行名 `Level_3_Attack`）。Lua 侧 `Script/GameConfigs/CarLevelConfig.lua` 只做读取缓存（`GetCores/GetLevel/GetMaxLevel/GetAttrInfo/GetAttrKey`），`UGCPlayerController` 用 `nCarLevel/nCarExp/tbCarAttr`，`AbsorbExpOrbs→AddCarExp（增量逐级扣）→ApplyCarLevelAttr`。PIE 双端实测：DS 与客户端都读到 表数据（Cores=1/MaxLevel=10/AttrInfo=攻击力），加 50 颗 → +500 经验 → 3 级余 100，Attack 45 / Hp 4200。

**属性必须走属性管理器（2026-11-25 补）：** 自建属性表只能当显示配置，属性本身要在【属性管理器 → 人物属性 → 自定义属性】里建，或用 MCP `ue.ga_init_group('Character')` + `ue.ga_add_attr('Character', json)` + `ue.ga_export_lua()` 程序化建，导出到 `Script/GameAttribute/game_attribute_type.lua` 的 `UGCCustomGameAttributeType`。已建自定义属性 `Attack`（float 0~1亿，复制开启，"战车攻击力"）。`Hp` 不再自造，直接用固化属性 `HealthMax`。Car_Core 表去掉了 `StackLimit`/`CoreName`（与 UGCBattleItem 重复），改成 `ItemID/ExpPerItem/AttType/AttValue/Remark`。**属性语义定为「加成」并已接 UI（2026-11-25 二轮）：** 玩家确认吃核心 = 加经验 + 加该核心自带属性，经验满升级 = 再加该等级属性，两者都走累加，不是覆盖。PC 改成 `tbCarAttrBonus`（累计加成）+ `tbCarAttrBase`（首次记录的基础值，实测 HealthMax 基础 50000），写入 = 基础 + 加成；`EnsureCarAttrInit` 开局补 1 级属性，`AddCarAttr` 同时被吞噬和升级调用。等级表 `AttValue` 语义随之改为**每级新增量**（占位 10~55 攻击 / 1200~3000 血），核心表配 `AttType=Attack, AttValue=1`（每颗 +1）。`nCarLevel/nCarExp` 加进 `GetReplicatedProperties`，MainUI 新增 `UpdateCarInfo()`（0.2s）：等级、经验条、`经验 x / y`、阶级（9 级 1 阶）、攻击力，攻击力直接读 pawn 的 `Attack`。PIE 实测：开局 Attack=10 / HealthMax=51200；吞 50 颗 → 3 级、经验 100/600、Attack=95、HealthMax=54200，UI 与截图一致。

**2026-12-09 复核（策划案汇总最后修改 2026-12-04，【战车】页签相对 11-25 无实质变化；MCP 实查 + 读 Lua）：** 11-25 那套占位实现原样在（Car_Core 三核 8310000/1/2 = car_atk|car_exp 1|10、2|20、3|30；Car_Level 1~10 级，NeedExp 100~4500 末级 0，AttValue 每级增量 10~55 攻 / 1200~3000 血；AttributeConfig 三行 car_atk/car_hp/monster_atk → Attack/HealthMax/Attack）。新变化：①`CarModelConfig` 两车型（皮卡 Q_Pk / 装甲车）+ `UGCPlayerPawn:SetCarModel` 运行时换模型（卸变身 Buff → 改 `nCarModelID` → 延迟重变身）已落地，即"换模型技术底座"有了，但车型表/道具/达标自动获取/属性/装备 UI 全无；②属性→战斗只通一半：炮塔 `GetShellDamage = Attack × fRatio/100`、碾压 `Attack × RamDamageRatio`，战车炮 `Skill_CarCannon` 不读 Attack，`UGCGlobalDamageCalculation` 只做信号值倍率 + 飘字；③战力仍无公式：`CombatPower` 只有 GM `S_AddPower` 手写，`Stage.Need_Power` 七关全 0，`GetCombatPower_Override` 原值返回；④存档仍 0（工程里搜不到 UGCPlayerStateSystem）；⑤动力核走物资表 `UGCBattleItem`（堆叠 9999 写死），与策划"object 表 + 可配堆叠上限"冲突；⑥【置顶】开发进度里战车功能 11 项全"未完成"、负责程序罗佳伟，炮塔/武装/关卡归黄英欣。待策划确认 7 条一条没解（0 阶 0 级 vs 表从 1 级起、车型自动获取 vs Reward_ID、升星表标题错、满星转化按品质但只有单参数、属性清单缺、动力核走哪张表、战力公式）。

**How to apply:** 动工前先确认范围（整个【战车】页签 vs 只做炮塔平台部件——文档没有「平台」节，但 `UGCPlayerPawn.nPlatformTier` 1~4 档已有占位），再按 0→5 顺序推进；配置值先内联，收表时统一。

相关：[[careat-main-line-levels-2026-11]]、[[careat-chariot-parts-design]]、[[careat-main-flow-status]]、[[careat-tuning-doc]]、[[oasis-context-locations]]。

---

## 附录：careat-wanderburg-collision-reference

参考对象：Steam《吞吞堡垒》(Wanderburg，Randwerk，2025-09-08 EA)。2026-11-24 查证。

## 参考游戏的碰撞口径
- 移动城堡是实心大质量，靠惯性和高重心开，物理碰撞"打滑/笨重"是设计出来的手感，不是 bug。
- 羊群/村民/小马车从车头被"吞"进去；更小的敌方堡垒直接撞毁；撞/吞后城堡体积变大。
- 没有把小怪当墙拦住城堡的设计：挡路的只有地形和更大的建筑。车主动、怪被动，怪是资源不是障碍。

## 对我们项目的含义
现在（见 [[careat-car-movement-and-collision]]）是反的：怪 HitBox 对 Pawn Ignore（怪不挡车、能穿进车体），车 Box 对怪 Block（怪又被半挡，正面 629、侧面停在攻击距离 446），且没有任何撞击/碾压伤害。结果既没有碾过去的爽感，又让近战怪够不到车、侧面卡住。

**推荐方向**：车 Box 对 ECC_Pawn 改 Overlap（地形仍 Block），服务端每 0.1~0.2s 用 `GetOverlappingActorsWithPrimitiveComponent` 查车盒内的怪，按车速结算碾压伤害 + 击退。怪 HitBox 保持 Ignore Pawn，车不被怪挡。
**备选**：维持 Block，把怪攻击距离/技能范围按车盒尺寸调到 650+/700，等于"车是一堵墙"。

2026-11-24 已按推荐方向落地车盒 Overlap + 服务端碾压轮询，细节见 [[careat-car-movement-and-collision]]。

相关：[[careat-chariot-parts-design]]、[[careat-carcannon-autotarget-damage]]。

---

## 附录：careat-main-hud-reference-spec

用户 2026-11-11 提供的参考图（"破阵战车"类游戏主界面），确认为我们「吞噬战车」的操作主界面方向。布局与元素：

- **左侧**：虚拟摇杆（和当前工程/官方移动摇杆一致，已有）。
- **右侧按钮组**（样式参考赤壁右侧技能按钮）：
  - **吸收升级**（主按钮，大三角图标，右上角红点数字=可升级次数，如图中"12"）：收集足够经验后可点升级；参考图左上说明"每次升级同时提升生命与攻击"；
  - **主动技能**（参考图中央"头部装置"样式，蓝光圆钮）：点击释放主动技能；
  - **加速**（"＝"图标）：按一下直接加速（boost）；
  - **护盾**（菱形图标）；（用户口述未提，按技能位保留）
  - **清扫**（三层弧线图标）：含义暂未定，**先留接口后续再说**；
  - 另有暂停等系统按钮（右上）。
- **底部**：经验条 + 等级信息——阶层（如"二阶"）、`Lv.42`、阶段进度 `4/9`、本级经验 `62%`，双层进度条样式。
- **左上信息面板**：战车名 + 生命 `86,420/108,600` + 攻击力 `24,860`；下方**成长倍率 ×3.60（滚雪球，每级+6.7%）**。
- **顶部中间**：区域信息（`Lv4 区 | 废墙带·末段 | 剩余 10`）+ 阶段小进度条。
- **经验拾取**：经验核（绿色光点）散落地面，提示"开车碾过才吸收"（磁吸式拾取，靠近/压过吸收）。
- **升级按钮双态**：有经验可吸收=全环点亮+红点+可点；无经验=与环重合、灰、不可点。

建议实现顺序（做时参考，可调）：①底部经验条+等级/阶层数据 → ②吸收升级按钮（双态+红点+消费经验）→ ③经验球拾取（碾过吸收）→ ④主动技能按钮 → ⑤加速按钮 → ⑥护盾/清扫接口占位 → ⑦顶部信息/成长倍率面板。UI 样式与右侧按钮组实现参考赤壁工程。当前为规划阶段，未开始实现。

**2026-11-12 状态**：HUD 已实现（`Script/UI/MainUI.lua`、`MainUI_SkillIcon.lua`、`UGCPlayerController.lua` 等，已随 `a305df99d` 提交），冷启动 PIE 验证：14 个官方控件隐藏、各文本正常、三个按钮委托广播 + 用户真实点击吸收升级都生效。左上角「剩余/淘汰」已从 GameMode 源头关闭（见 [[ugc-alive-player-num-ui-gamemode]]），平台水印/「绿洲启元 CarEat」标识不动。视角见 [[careat-camera-and-view]]。
**用户 2026-11-12 新需求（未开始）**：击杀怪物掉落经验球，战车靠近自动吸取，计入"背包"（即待吸收数 `nPendingWreck`），右下角吸收升级红点同步显示，点击按钮升级（按钮→`ServerRPC_AbsorbWreck` 已有）。届时删掉 GlobalConfig 里临时演示的 `DemoInitWreckCount/DemoWreckInterval` 自动补给。"背包"是否指官方 UGCBackPackSystem 物品待确认。

**2026-11-24 更新（经验球已落地，查代码确认）**：公共模块 `Script/Common/ExpOrbDrop.lua` 的 `NotifyMonsterDie` 由 `BP_TestMonster` / `BP_Monster_Car` 击杀时调用，服务端对每个玩家 `ClientRPC_KillDropExpOrbs`；客户端 `UGCPlayerController` 在死亡点散出粒子球（`ExpOrbCountPerKill/ScatterRadius`），`UpdateExpOrbs` 做磁吸（`ExpOrbMagnetRange/Delay/SpeedMax/Accel`）与拾取（`ExpOrbPickupRange`），每球 `ExpOrbExpPerOrb` 经验。**`DemoInitWreckCount=12 / DemoWreckInterval=3` 仍在 GlobalConfig.lua，还没删。**

相关：[[careat-carcannon-autotarget-damage]]。

**2026-12-07 改版（按用户 PSD 重做，已 PIE 验证）**：用户给了 `Z_主界面.psd`，主界面整体重做，旧临时 UI 清理掉。要点：
- 新贴图全部在 `Asset/UIresources/MainHUD/`（HUD_Skill1/2/3、HUD_Absorb、HUD_Boost、HUD_CarInfo、HUD_LeftBtnCar/Turret/Armed、HUD_RedDot、HUD_Signin、HUD_Gift、HUD_BtnDungeon/Tower/Teleport、HUD_DropRate、HUD_White），已登记 `ReferenceAssetList.txt`。
- 旧 `Asset/UIresources/MainUI/` 只保留 `MainUI_Icon_ExpOrb`（被 `ExpOrb_1` 与 `UGCBattleItem` 引用），其余 16 张已删除。
- PSD 里的「炮台弹窗」组就是已有 `TurretPanel`，坐标一致，保持不动。
- 控件结构：`CanvasPanel_Left` 内左侧 战车/炮塔/武装 三个按钮，10 个活动入口（签到×2列/礼包），右上 副本/爬塔/传送 + 掉落倍率，右侧 5 个 `MainUI_SkillIcon`（战车炮击/护盾/清扫/加速/吞噬），底部 `Image_CarInfoBg` + 等级/经验条/攻击/生命。
- 坑：① `UImage` 的 `Brush.ImageSize` 默认 32×32，必须设成控件尺寸才铺满；② `Button` 的 `WidgetStyle.Normal/Hovered/Pressed.DrawAs` 默认 Box 会画白底，要设 0；③ `ProgressBar.WidgetStyle.BackgroundImage.DrawAs` 同样要设 0；④ `Button_Turret.RenderOpacity` 曾被设成 0 导致按钮整块不显示，排查要读运行时 `GetRenderOpacity()`。
- 要升级为通用组件的技能按钮：`Asset/UI/Common/Common_SkillButton`（类 `Common_SkillButton_C`）+ `Script/UI/Common/Common_SkillButton.lua`，接口 `UpdateInfo/SetName/AddClick/ClearClick/UpdateCD/UpdateRedDot/SetActive`，外部传 `szBgPath/szIconPath/szRingPath/szName/tbActiveColor/tbInactiveColor` 即可复用。MainUI 里 5 个实例是重建出来的（原资产改名把子控件类引用弄断，细节见 [[ugc-wbp-edit-via-mcp-widget-api]] 第 18 条）。**这个资产不要再移动/改名**，否则父 WBP 又会断引用。
- **2026-12-07 补：右侧第 6 个按钮（中间开火位）**。PSD 里 `开火` 组（bbox 1545,717–1718,886，173×169，圆圈里一颗子弹）就是「战车炮击」。已导出 `HUD_Fire`（`Asset/UIresources/MainHUD/HUD_Fire`，173×169，整张按钮美术，无图标/环）。MainUI 里新增 `SkillIcon_Fire`（Common_SkillButton_C，1545,717 173×169 ZOrder8）绑定战车炮击与 CD；原顶部小技能位 `SkillIcon_Skill` 改成占位，标签由「战车炮击」改为「技能」，点击弹「技能功能开发中」。右侧 6 个位置：Fire(1545,717 173×169)/Skill(1583,554 98×106)/Shield(1418,627)/Sweep(1359,803)/Boost(1734,624 111×112)/Absorb(1715,755 210×209)。
- **Common_SkillButton 模板默认外观**（2026-12-07）：`Image_Bg` 默认贴 `HUD_Skill1`、白字，环/图标 alpha 0 且折叠，CD/红点折叠，`Button_Skill` 四态 DrawAs=0。这样设计器里 6 个实例都显示成一个技能圆钮，不再是空白橙块；实例真实美术仍由 `MainUI.lua` 的 `SkillIconInfo` 在运行时 `UpdateInfo` 覆盖。`UpdateInfo` 给 szIconPath/szRingPath 时会先把对应 Image 颜色恢复白色，避免被模板的 alpha 0 吃掉。
- **2026-12-07 再改：名字标签做进组件**。用户要求「把组件本身做成参考图那样：暗色圆钮 + 技能名称在下面」。现在 `TextBlock_Name` 模板默认可见、文案 `技能名称`、字号 20 居中，槽位 anchors(0.5,1)、Alignment(0.5,0)、Offsets(0,-26,0,0)（该槽 `bAutoSize=True`，自动尺寸下位置 = 锚点 + Left/Top − Alignment×文本框尺寸，所以用 Alignment.x=0.5 实现水平居中、Top=-26 贴在按钮底沿）。MainUI 侧：`SkillIconInfo` 每项加 `szName`（吞噬/技能/加速/护盾/清扫，Fire 不传所以按钮内名字自动折叠），MainUI 自己的 5 个 `TextBlock_SkillName_*` 已设 Collapsed 防止重名。PIE 实测 6 个按钮文字位置正确。
- **2026-12-07 三改（已被用户否掉，别照做）**：曾把 `Common_SkillButton` 改成固定设计框 100×124、6 个槽位统一尺寸。30 分钟后用户指出"组件固定 100×124、其余六个按钮统一尺寸和原 PSD 尺寸不符"，要求按 PSD 原尺寸恢复各按钮尺寸、组件内部改成跟着帧拉伸。最终以 PSD 尺寸为准（开火 173×169、吞噬 210×209 等）。
- 坑：CD 遮罩 `Image_Cd` 用的是 `Build_Radar_CD_Inst` 雷达材质，模板里 alpha 设 0（否则设计器预览会画出一个扇形楔子），运行时由 `Common_SkillButton.lua` 的 `CdMaskColor={0,0,0,0.63}` 在 `UpdateCD` 里恢复，已用 doluastring 确认 alpha=0.63、vis=4。
- 踩坑：改完模板**必须重启 PIE 客户端**才生效；**MainUI 的设计器预览会一直缓存子组件旧样子**（`close_editor_for_asset` / `close_all_asset_editors` 都刷不掉，只有重启编辑器才行），组件自己的设计器页签关掉重开能刷新。运行时不受影响。

## 2026-12-08 椭圆 + 方块字（两个配置错误）
- **按钮压成竖椭圆**：技能按钮底图/环/图标/CD 四张图铺满组件、底部留 24px 名字条，锚点铺满时把 `Bottom` 写成 `-24`。锚点铺满时 `Bottom` 是往里收的距离，`-24` 等于往外多伸 24px，100×124 的按钮里圆图被画成 100×148。改成 `+24` 即为 100×100 正圆。
- **中文显示成方块**：`TextBlock_CarName` 的 `FontObject=None`，引擎没字体可用。项目中文统一 `/Game/UMG/Fonts/ZZGF`（字型名 `Font`，39 个界面在用），数字用 `AgencyFB_Bold`；车名/技能名都换 ZZGF，技能名字号 20→18。
- 组件最终仍按 PSD 尺寸、内部随帧拉伸。设计器缓存旧样子的问题依旧存在，改完重启 PIE/编辑器再看。

## 2026-12-11 / 12-14 美术又改了两版 PSD（12-14 那版未完成）
- 12-11 华哥优化新版主 UI，按要求重新绑定；改完把部分面板默认隐藏。
- 12-14 美术再次改 `Z_主界面.psd`，用户明确要求**按 PSD 图层细化**：按钮的层级组件、文字、图二那部分组件都要拆开；不能像图 3 那样把文字和 icon 合成一张图——"如果 PSD 里面也细分了那我们肯定也是需要的"。
- 12-14 这个细化任务被"整理记忆/优化 skill"打断，**没有做完**，下次接着做。

## 2026-12-16 美术加技能锁定、删左上角白块
- 华哥提交 `32d753d581` 在 `Common_SkillButton` 模板里加了 `Border_Lock`（内含 `Image_19` 用 `Common_Icon_Lock2`，模板默认可见用于设计器预览）。Lua 侧 `Common_SkillButton:SetLocked(bLocked)` 控制显隐（缓存 `self.bLocked`），`UpdateInfo` 末尾默认 `SetLocked(false)`。
- `MainUI:UpdateSkillLock()` 按武装解锁序号刷新 4 个按钮：`Skill`=连发 `nRapidfireUnlockIndex(1)`、`Boost`=加速 `nBoostUnlockIndex(5)`、`Bombing`=轰炸 `nBombingUnlockIndex(10)`、`Shield`=聚怪 `nGatherUnlockIndex(15)`；未解锁显示锁标 `HitTestInvisible`，解锁 `Collapsed`。`UpdateSkillSlotVisible` 末尾调用它，`ClientRPC_OnArmedChanged` 已会调 `mainUI:UpdateSkillSlotVisible()`，所以激活/读档/清档后锁标自动刷新。PIE 实测初始 `nArmedActivated=1` 时只有 Skill 无锁，模拟 5 后 Boost 变无锁、恢复 1 后回到有锁。
- 主界面左上角那个纯白 100×30 小方块是 `Image_GachaFly`（无贴图、无 Lua 引用），已从 `MainUI.uasset` 删除（`ue.widget_remove` 后需确认 IsDirty 再 `UGCAskQ.UGCAskQAssetToolset.SaveAssets` 才会落盘）。抽奖 +X 飘字仍走 `TextBlock_GachaCount`。

---

## 附录：careat-scene-map-ownership

**归属**：地图以大哥（ShaoSheng）搭的场景为准（`a00ce3d` 白模、后来同事的沙漠 `Scene.umap`），我们只做玩法。

**结构（2026-11-18 起）**：`CarEat/Scene.umap`（沙漠风：227 StaticMeshActor + 91 块地形，X≈10229）作为子关卡挂进 UGCmap：`ue.add_level_to_world(world, "/CarEat/Scene")` → `LevelStreamingKismet_0` → 置 `bInitiallyLoaded/bInitiallyVisible/bShouldBeLoaded/bShouldBeVisible=True`。UGCmap 仍是 `StartMapName`，玩法物件（出生点/测试怪/车怪/天空盒/后处理/反射球）留在持久关卡。PIE 落点 z=342，DS 导出目录出现 `Scene.umap + Scene.ubulk`，说明子关卡会被打包。

**旧场景 63 个 Actor 是隐藏不是删除**：`bHidden/bHiddenEd=True` 之外，必须逐组件 `SetVisibility(False)`+`SetHiddenInGame(True)`+`SetCollisionEnabled(0)`，否则编辑器视口仍渲染、旧平地形 z=100 的碰撞还在。Actor 级 `SetActorEnableCollision` 走 `call_function` 无效，要用 `set_property("bActorEnableCollision", False)` + 组件级关闭。

**坑（都踩过）**：
1. 编辑器「保存当前关卡」会连子关卡一起重存，把 Scene.umap 从 6.8MB 写成 8.5MB 并丢掉空骨骼参考 Actor `CH_Base_SK_2`。保存后先看 Scene.umap 有没有被改，有就 checkout。
2. 编辑器窗口在后台时视口不重绘，`editor_get_active_viewport_screenshot()` 拿到旧帧；先用 `WScript.Shell.AppActivate('ShadowTrackerExtra')` 再截。
3. **别用 `move_actor_to_level` 挪旧场景**：它直接销毁 Actor（状态 invalid），`editor_undo` 对脚本无效，不可恢复。正确做法只有"隐藏 + 关碰撞"。
4. 内存坏了之后 `close/open_editor_for_asset` 重载不回来，只能重启编辑器进程，**重启前千万别保存**。
5. 地图相关：git 拉下来的图 PIE 启动时会被重新导出到 `Saved/UGCLinuxDebug/CarEat`（不像 MCP 直写那样滞后）；编辑器开着时拉图，内存里的旧图一保存就覆盖回去（[[ugc-asset-operations]]）。

**地形**：大哥改过地形（64 个 HeightfieldGuid 全变），存盘时烘焙的 PhysX 缓存为空，但原始高度数据完整，编辑器加载和 PIE 导出会重新生成；已验证射线打中 z=100、DS 副本 ubulk 字节数与旧图一致。

**导航仍未做**：地图没有 NavMeshBoundsVolume/AI World Volume，`Navmesh/` 为空，DS 有 `NavBounds is invalid`。以后做寻路要手拖体积并构建（见 [[careat-carcannon-autotarget-damage]]），先和大哥协调。

**StartMapName 坑（2026-11-27）**：PIE 的起始地图读 `CarEat.ugcproj` 的 `StartMapName`，不是编辑器当前打开的地图。被改成 `/CarEat/Scene` 后，因为 `Scene.umap` 里 0 个 PlayerStart（UGCmap 有 6 个），服务端 `GetDynamicPlayerStart There are 0 SelectablePlayerStarts` → `RestartPlayerAtPlayerStart (0,0,0)`，人直接掉虚空。改回 `/CarEat/UGCmap` 后恢复出生点 `(20830,29156,188)`。磁盘改完编辑器内存仍缓存旧值，之后点「保存项目配置」会把旧值写回；改完要重启编辑器。以后出生点跑到原点先查这一行，别满地图找 PlayerStart。

**现状（2026-12-04）**：方向已变——黄哥 12-03 提交 `a4aefe4d9` 把 `StartMapName` 正式改成 `/CarEat/Scene`，刷怪点、StageTeleport 也都在 Scene，**不要再改回 UGCmap**。但 Scene 里 0 个 PlayerStart，出生点仍在 `UGCmap.umap`（BP_STPlayerStart ×4，老营地 `20830,29156,221`，周边废墟/集装箱都在 Scene 里，位置可用）。DS 日志特征：`GetPlayerStarts() Num[0]` → `There are 0 SelectablePlayerStarts` → `RestartPlayerAtPlayerStart StartSpot=STWorldSettings (0,0,0)`，Pawn 生成在 `(0,0,152)`。编辑器内存会缓存旧 StartMapName，12-03 之后 PIE 仍从 UGCmap 起了几局，12-04 14:25 缓存刷新后才暴露。修法：往 Scene 营地补一个 `BP_STPlayerStart`（资产 `/Game/BluePrints/Player/PlayerStart/BP_STPlayerStart`），不是改 StartMapName。

**离线工具**（`~/.local/bin/python3.12.exe`，在 `C:\Users\Administrator\.codex\tmp\careat-map\`）：`parse_umap.py` 列 Actor/引用/WorldSettings，`diff_maps.py` 逐 Actor 比位置，`check_collision.py` 看地形碰撞；umap ver=521 已验证可解析。

**How to apply:** 碰 UGCmap 前先 fetch 看有没有新提交；往图里放玩法物件先跟用户确认；拉图前关编辑器。

---

## 附录：careat-spawner-lost-in-map-overwrite

2026-12-09 查：策划（符思杰）12-04 11:41 提交 `e0bb922f7`「刷怪节点新增」往 `CarEat/Scene.umap` 放了 7 个 `MonsterSpawner`（原 `MonsterSpawner_14` + 新增 `MonsterSpawner2`~`7`），同时 `Stage_MonsterSpawner` 表配了 Point_ID 1~7（7 行，每行 18 普通 + 1 精英）。

12-04 14:44 黄颖鑫 `8d69463de`「地图配置修改」把 Scene.umap 整张覆盖回旧版（刷怪点坐标退回 30023,28616,589），**6 个新刷怪点全丢**。之后 12-07 `345731e3a`「关卡点位恢复」、`619ad7ab4`、12-07/12-08 两次「怪物刷新点回滚」都只有 1 个点；`origin/master`（2026-12-09）也还是 1 个。编辑器实查 959 个 Actor、`MonsterSpawner` 只有 1 个，和磁盘一致 → 不是显示/隐藏问题。

**Why:** 二进制 umap 冲突时有人直接用自己那份整张覆盖，git 层面看不出丢了哪些 Actor。

**How to apply:** 再有人问"刷怪点怎么没了/少了"，先 `git log -- Scene.umap` 找整图覆盖的提交，用 `C:/Users/Administrator/.codex/tmp/careat-map/parse_umap.py` 离线解析各版本数 Actor，不要在编辑器里瞎找隐藏开关。丢失的 6 个点坐标（恢复时用）：`(43176,27659,1105) (53493,17078,1628) (43344,5849,2318) (29391,3298,2935) (17053,-12796,2984) (25260,-27857,3475)`，均在 Scene。**恢复后必须把 PointID 改成 2~7**——`e0bb922f7` 里 6 个点 StageID=1/PointID=1 全和原点撞车，Lua 按 `StageID+PointID` 查表，只改位置不改 ID 会 7 个点都读 Point 1 的配置。

相关：[[careat-scene-map-ownership]]、[[ugc-level-switch-and-spawner]]、[[careat-main-line-levels-2026-11]]。
