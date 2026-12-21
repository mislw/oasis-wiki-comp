---
name: careat-fx-and-assets
description: 喷火火柱按射程四份粒子、受击烟来源与关法、车痕特效 ES31、Lua 字符串引用的资源必须登记 ReferenceAssetList.txt
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：careat-flame-fx-range-tiers

CarEat 喷火塔（Type=3）的火柱长度原本写死在粒子资产里，`TurretFlameFxScale` 只改粗细。2026-12-08 按方案 A 做成四档，射程一改特效就换。

- 四份粒子在 `Asset/Particles/Turret/`：`P_Turret_PHT_A_Len400/600/800/1000`，火柱发射器（Emitters[1]、Emitters[2]）的 `StartVelocity` 上限分别是 300/275、450/412.5、600/550、750/687.5，其余参数（寿命、粒径、材质）完全一样，所以火柱变长不变粗。
- `BP_CarTurretPawn.lua` 的 `TurretFlameFxByRange`（按 fRange 升序）+ `GetFlameFxPath()`：取不小于 `TurretFlameRadius` 的最近一档，超过 1000 用 1000 档；`StartFlameFx` 用它取路径，路径变了会重建粒子组件。
- 加档位只需新建一份粒子 + 往 `TurretFlameFxByRange` 插一行 + 登记 `ReferenceAssetList.txt`。
- 改 `StartVelocity` 要同时写 `MaxValue`、`MaxValueVec` 和内置 `Table.Values[0]`（它是 FDistributionLookupTable，只改 MaxValue 不生效）。
- **复制粒子资产的坑**：`ue.duplicate_asset` 在这个构建里只建出空 Package（落盘 1KB 空资产，还占住名字，Delete/Move/rename 都清不掉）。正解是资产工具集 `Duplicate`，`NewPath` 必须带 `.资产名`，例如 `{'Path':'/CarEat/.../P_Turret_PHT_A_Len800.P_Turret_PHT_A_Len800','NewPath':'/CarEat/.../P_Turret_PHT_A_Len1000.P_Turret_PHT_A_Len1000'}`。
- 校验有没有真写进 uasset：粒子的包围盒是固定值，不随速度变，不能拿来验；直接扫 uasset 二进制里 `struct.pack('<f', 速度值)` 的出现次数最可靠（每份文件里出现 3 次即 MaxValue/MaxValueVec/Table.Values 都改了）。

数值目前仍在 `GlobalConfig.lua`（`TurretFlameRadius/Arc/Time/Interval`），还没迁进表；方案见 `D:\tools\careat-docs\喷火塔射程与特效同步方案.md`。相关 [[careat-turret-shell-fx]]、[[careat-turret-skill-spec-2026-11]]。

## 2026-12-08 喷火伤害判定改成火柱体

用户反馈"喷到了没伤害、像是只打一个"。实测 `DealFlameDamage` 本来就是循环打所有目标（两只怪放 300/700 都各掉 75 血），真正的问题是按 30° 扇形（半角 15°）判定，火柱画面很粗，怪稍微偏一点就漏掉。

- `DealFlameDamage` 改成圆柱判定：沿炮塔前向 `TurretFlameRadius`（800）长、横向 `TurretFlameWidth`（180）以内都吃伤害，`TurretFlameArc` 只留给索敌。
- PIE 实测四组：横向 100 命中、170 命中、300 漏、纵向 900 漏，符合预期。
- 一次喷火 5 秒、每秒 1 跳，每跳 15（攻击力 10 × 150%），整轮 75 伤害。

---

## 附录：careat-hurt-smoke-particle

2026-11-24 排查「战车/怪物身上一大团黑烟」。结论分两层，别再只盯着一个。

## 1. 炮弹命中烟雾 = 投射物自带的命中特效（根因）
`BP_TurretShell`（炮塔弹）和 `CarCannonShell`（主炮）都继承官方 `BP_PEProjectile_M202Bullet`，蓝图的 `EffectList[0].Effects` 里有 5 个 instanced 子对象：`ProjectileActionEffect_Particle / Audio / RangeDamage / Destroy / RangeShake`。其中 Particle 的 `ParticleTemplate` = 官方 `/Game/Arts_Effect/ParticleSystems/Impacts/P_Impart_B32_M202`，`bIsEnable=True`。炮塔一秒一发，每发命中炸一团黑烟，看着就像一直在冒烟。
**改法**：Python 取 BP 的 CDO → 遍历 `cdo.EffectList[i].get_field('Effects')` → 命中 `ParticleTemplate` 的那个子对象改 `bIsEnable` / `bAdjustParticleScale` / `ParticleScale` → `bp.save_package()`。最终口径（罗定）：两个炮弹都**保留**命中烟，`bIsEnable=True`、`bAdjustParticleScale=True`、`ParticleScale=(0.4,0.4,0.4)`；想调大小只改 `ParticleScale` 一个字段（`bAdjustParticleScale` 必须是 True 才生效，默认是 False）。
字段清单见 `ue_read queries=["schema:ProjectileActionEffect_Particle"]`。

## 2. 受击烟雾/流血 = 官方 P_Characters_hurt / P_Blooding_01
命中时以 **AEmitter 演员** 形式生成在被打的角色身上（日志里是 `Emitter_N.ParticleSystemComponent0`），来源是怪物爪击技能 `Asset/Blueprint/Prefabs/Skills/PESkill_Monster_Claw`。官方 `/Game` 资源只读，不能复制或改。
客户端清理：`Script/Blueprint/UGCPlayerController.lua` 的 `KillHurtParticles()`，每 0.05s 扫本地 Pawn + 3000cm 内 `Emitter`，模板名命中就 `Deactivate`+`SetVisibility(false)`，Emitter 演员再 `K2_DestroyActor()`（光停发射会被重新激活）。

## 坑：读非粒子组件的 .Template 会刷爆日志
`GetComponentsByClass(Actor, ActorComponent)` 拿到全部组件后挨个读 `Comp.Template`，非粒子组件（ArrowComponent/StaticMeshComponent/UAEMeshComponent…）每次访问都抛 `Lua_GetPropertyValue Failed: PropName [Template]: property not exist` 并写完整堆栈，**pcall 拦不住日志**。玩家 Pawn 94 个组件 × 10Hz ≈ 每秒 300 行，3 分钟日志 32MB，PIE 直接卡成幻灯片。
正确做法：`GetComponentsByClass(Actor, UE.LoadClass('/Script/Engine.ParticleSystemComponent'))` 只取粒子组件再读 Template。`Comp.SetTemplate` 存在性判断也会抛同样的错，别用。

## 排查套路（可复用）
- 最快的是客户端 FullLog 里的 `ActivateSystem ... Template xxx`，能直接看到模板名和宿主组件路径。
- 客户端 `ue_pie doluastring` 可跑 `GetAllActorsOfClass`/`GetComponentsByClass`，但 `GetAllActorsOfClass(_, Actor)` 有 1000 个上限。
- `K2_GetComponentsByClass` 没暴露；`reloadlua` 换不掉已经在跑的定时器闭包，改定时器逻辑必须重启客户端。

相关 [[careat-carcannon-autotarget-damage]]、[[ugc-pie-verification-pitfalls]]、[[ugc-asset-operations]]。

---

## 附录：careat-cartrail-particle-es31

2026-11-13 做「战车移动留车痕」时踩到的坑（旧资产 `Asset/Particles/CarTrail/M_CarTireTrail`、`P_CarTireTrail` 保留，随 `7dfa1726e` 提交）：

1. **ES31 材质编译失败会静默降级**：`M_CarTireTrail` 基于 `M_Main_Fire_HDR_01` 在 `PCD3D_ES31` 编译失败，日志 `Failed to compile Material Instance ... Default Material will be used in game`，半透明材质根本没生效，贴地就被地面深度抹掉。手机/ES31 下"看不见"先搜这条日志。**新方案直接用官方 MIC `M_CG033_TrailEmitter_01`（同一个父材质），不要再建 MIC。**
2. **离地高度不能写死**：车模原点与轮下地面不在同一高度（实测相差 ~1cm 到 30cm 不等），要向下射线取地面。
3. **Ribbon 朝向**：`RenderAxis=SourceUp` 时组件 Roll 必须设 90°，否则条带竖起来像"栅栏"，俯视几乎看不见。
4. **车模与角色朝向差 180°**：车轮位置必须按 `CarMeshComponent` 计算，不能用角色朝向。
5. **停车不要停发组件**：停发后再开动 `Activate` 不会真正恢复，之后再也不显示；改成组件常驻、停车只停生成点。
6. **Decal 方案不可行**：工程里只有 `M_Impacts_Decals`（Surface 材质，不是 DeferredDecal），UGC 资源编辑器也不能建材质图。等价替代是用 UGC 自带的「平面粒子模板」贴地面片。

**2026-11-23 AI 生成特效（已验证）：** 编辑器自带 skill `ue_skill` → `ugc-vfx-gen`（`Plugins/UGCEditor/Resources/Skills`），流程是 `objed_create_asset('Asset','特效',<模板>,<英文名>,<ASCII子目录>)` + 调参，不是文生特效。本工程 asset_type 为「特效」，模板必须 `create_method=Duplicate`；Cascade 不能增删发射器，只能换模板/复制/运行时叠多个组件。官方 wiki 20502 同口径（英文名、单次≤3个）。

已建好 `Asset/Particles/CarTrail/FX_CarTireMark`：拖尾粒子模板 → RenderAxis=SourceUp、MaxParticleInTrailCount=64、宽 26、寿命 2s、颜色 (0.55,0.47,0.38)→(0.32,0.28,0.24)，官方材质。PIE(ES31) 实测两条平行浅色车痕贴地可见。**用户 2026-11-23 要求先只做特效、不要接进游戏**，`UGCPlayerPawn.lua` 的接入代码已回退，补丁留在 `%TEMP%\careat_cartrail_hookup.lua.patch`（后轮包围盒定位 + 向下 ECC_WorldStatic 射线 + Roll90 + 组件常驻）。

**2026-11-26 黑色烧胎痕（已接入 UGCPlayerPawn）：** 新建 `FX_CarTireMark_Burn`（复制自 FX_CarTireMark 改的）。用户口径：黑色 → 渐隐透明、长 1s、宽 26、两条间距 150cm、贴在后轮正下方。

- **颜色坑**：`M_Main_ActorTrail_Alpha` 是唯一直接能用的 ribbon 材质（`bUsedWithBeamTrails=True`），但它的颜色来自自带 Color_Tex，**改粒子颜色完全无效（一直是洋红）**。解决办法是建 MIC `MI_CarTireMark_Black`，把 `Desaturation` 和 `Color_Desaturation` 两个标量参数设成 1.0，洋红被去饱和成深黑，形状/alpha 全保留。别再去试 M_Main_Smoke_02 / M_Trail_Alpha / M_smoketrail_Int_Alpha 那批——粒子色发黑时它们直接不可见。
- **子对象属性写法**：粒子的材质挂在 `ParticleModuleRequired_1` 上，ToolsetProxy 的 InstancePath 要写成 `'<FX 包路径>.<FX 名>:ParticleModuleRequired_1'`，直接对 FX 设 `Material` 会失败。
- **车头方向别靠猜**：读 `Pawn:GetVelocity()` 和车壳 Forward 做点积最准（实测 speed=1000、dotMeshFwd=-931 ⇒ 车壳 Forward 是车尾，角色 Forward 才是车头）。REAR_CM=-260 配合 nFrontSign 落在车尾。
- **客户端不刷新资产**：改了 FX/MIC 后**必须重启 PIE 客户端**，reloadlua 只换 Lua 模块，已加载的 ParticleSystem 资产仍是旧材质（内存里 `Comp:GetMaterial(0)` 能看出还指向老材质）。

**2026-12-01 换 Q_Pk（2 倍车模）后重新对轮位：**最终参数 `CONFIG_CAR_TRAIL_REAR_CM = -420`、`CONFIG_CAR_TRAIL_SIDE_CM = 260`（旧值 -520/300 会跑到车轮外侧、且起点偏后 1 米）。

- 轮位别再靠截图目测，用 `ue_py` 直接读骨骼网格顶点：`m = ue.find_asset('/CarEat/Asset/CustomGridBody/SM/Q_Pk.Q_Pk')` → `m.skeletal_mesh_get_soft_vertices(0)`，元素是 `FSoftSkinVertex`，`tuple(v.position)` 拿 bind pose 坐标（模型原始单位，乘 mesh 缩放 15 得世界厘米）。
- Q_Pk 本地包围盒 x -36.8..42.0 / y ±18.8 / z -1.1..31.0，**车尾在 +X**（与车头相反，和骨骼 hang4 一致）。前轮中心 x≈-24、后轮中心 x≈+28、轮胎 |y|≈17.1 ⇒ 世界 420 / 257。
- **别用 `GetComponentBounds` 当车宽**：它报 right extent 562，网格实际半宽只有 282（bounds extension 撑出来的），按 562 配会把车痕摆到车身外面。
- 车痕只在**移动中**可见：停车后一两秒粒子就没了，截图必须在行驶途中抓（客户端 `P.bSkillAutoDrive = true` 可以不用摇杆满油门，`UGCGameSystem.SetTimer` 定时关掉）。
- 客户端热改 `CONFIG_CAR_TRAIL_*` 立刻生效（`UpdateCarTrailOffsets` 每帧读常量），不用重启 PIE；DS 不渲染车痕，不用两边同步。

**How to apply:** 做贴地特效先在 PIE 的 ES31 客户端（见 [[ugc-pie-es31-mobile-repro]]）看，别在默认客户端调好了再上手机。相关 [[careat-chariot-parts-design]]。

---

## 附录：careat-car-anim-reference-asset-list

**根因（2026-11-09/10 手机扫包实证）**：`UGCPlayerPawn.lua` 用 `UE.LoadObject('/Game/UGC/Mesh/Vehicle/Vehicle_1/SM_ST_VH_ArmedCar011_AI_z_Anim...')` 按字符串加载动画。UGC 玩法包只烤「Asset 目录 + 资产属性引用的依赖 + ReferenceAssetList.txt 登记项」，动画只被 Lua 字符串引用 → 没进包 → 手机上 `LoadObject` 返回 nil，`PlayAnimation(nil)` 静默不播、无报错。从手机 `Saved/UGC/1419337991643469568/core.pak`（53MB）里扫：模型/Skeleton/PhysicsAsset/贴图/BP_TransformCar 都在，唯独动画在 ASCII/UTF-16 两种编码下 0 命中。PIE 正常是因为编辑器本体 core.pak 里有。

**已做**：`UGCProjects/CarEat/ReferenceAssetList.txt` 补登记该动画（无后缀，随 `d6e4bae4a`）；加载加 0.5s 重试，只打一次 `UGCPlayerPawn:CarAnimNotLoaded[路径]`，随 `7dfa1726e` 提交，PIE 验证动画正常挂上、无误报。

**未验**：还没重新打包手机包。复验判据：日志出现 `CarAnimNotLoaded` = 资源没进包；没出现但动画仍不动 = 查单节点动画兼容性。真机日志拉取见 [[ugc-mobile-log-pull-mtp]]。

**How to apply:** 凡是 Lua 按路径引用的 /Game 资源（动画/音效/贴图）都要登记，否则 PIE 正常、手机丢失。
