---
name: careat-turret-model-sbt
description: CarEat 车上炮塔 SBT/PT 模型：资产表、骨骼常数、俯仰参考线与朝向坑
metadata:
  node_type: memory
  type: project
  originSessionId: c3e025e1-f2f7-4de0-b992-f167a5910366
  modified: 2026-12-08T09:21:25.071Z
---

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

相关：[[careat-turret-shell-fx]]、[[careat-carcannon-autotarget-damage]]
