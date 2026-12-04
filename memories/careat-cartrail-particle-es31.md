---
name: careat-cartrail-particle-es31
description: CarEat 车痕特效：AI 生成走 ugc-vfx-gen（Cascade/模板/Duplicate）；FX_CarTireMark 已建好并 PIE 验证；自建材质 ES31 会静默回退
metadata:
  node_type: memory
  type: project
  modified: 2026-12-01T05:19:48.522Z
  originSessionId: 4c10aa8c-0822-4222-b388-6487505c5c9b
---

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
