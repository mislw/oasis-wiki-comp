---
name: careat-chariot-parts-design
description: CarEat 战车五部位（炮塔/平台/头部/车体/引擎）纯 Lua 运行时搭建的设计与接口约定；档位/星级同步短板待迁复制变量
metadata:
  node_type: memory
  type: project
  modified: 2026-12-03T09:11:38.834Z
  originSessionId: 4c10aa8c-0822-4222-b388-6487505c5c9b
---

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
