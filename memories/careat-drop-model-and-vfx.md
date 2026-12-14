---
name: careat-drop-model-and-vfx
description: CarEat 击杀掉落物改为静态网格 + 光束/拖尾特效的实现口径与坑（2026-12-10）
metadata:
  node_type: memory
  type: project
  originSessionId: 289a2a99-7a8f-410f-aa6d-c2850f1ab6b6
  modified: 2026-12-10T08:02:17.899Z
---

2026-12-10 把击杀掉落物从纯粒子升级成「静态网格 + 光束 + 拖尾」，全部在客户端本地表现，走原 `UGCPlayerController` 的抛物线/磁吸/吸收链路。

**资产**
- 动力核 `SM_PowerCore`（`/CarEat/Asset/PowerCore/`），抽奖券 `SM_TankIcon`（`/CarEat/Asset/TankIcon/`），都自带 MI 和 BaseColor/Normal。
- 特效在 `/CarEat/Asset/Particles/Main_Stage/`：`P_Drop_Light_Blue/Gold`（光束）、`P_Drop_Trail_Blue/Gold`（拖尾）。

**代码**
- `UGCPlayerController:CreateDropMesh / CreateDropFx / DestroyOrbVisuals`，配置在 `GlobalConfig` 的 `ExpOrb*/GachaMaterial*` 一段。
- 光束用 `SpawnEmitterAtLocation` 钉在掉落点；拖尾是 `DynamicCreateComponents` 建的 ParticleSystemComponent，挂到模型组件上跟着飞。

**关键坑**
1. **动态组件挂在 PlayerController 上不渲染**。同样的 `STExtraGameplayStatics.DynamicCreateComponents(PC, StaticMeshComponent)` 建出来组件 valid/visible/attached 都正常，但画面里什么都没有；换挂到本地 Pawn（CapsuleComponent）就出来了。掉落物模型/拖尾都必须挂 Pawn。
2. 模型按厘米导，尺寸很小：动力核约 13×13×22，券约 22×2×12。要放大（当前 8 倍），否则俯视角看不见。
3. 券是竖卡片（厚 Y 轴），俯视角要绕 X 轴 `Roll=90` 放平才能看到券面；只转 Yaw 会一直侧着。
4. 拖尾挂在放大过的模型下会被一起放大，挂上后要 `SetWorldScale3D(1,1,1)` 还原。
5. Lua 字符串引用的网格/粒子必须登记 `ReferenceAssetList.txt`，否则手机包丢资源。
6. **`K2_DestroyComponent` 必须把自己当参数传**：`Comp:K2_DestroyComponent(Comp)`。写成无参 `K2_DestroyComponent()` 不报错但不生效，动态创建的 StaticMeshComponent / ParticleSystemComponent 会一直留在场景里（`UE.IsValid` 和 `IsVisible` 都还是 true），表现就是掉落物吸到车上模型不消失。项目里 `BP_TransformCar.lua` / `UGCPlayerPawn.lua` 的销毁全是带参写法，可以对照。判断组件是否真销毁不能数 `ExpOrbs` 表（表空了自然为 0），要留组件引用单独查。
7. **吸收判定要用水平距离，不能用 3D 距离**。掉落物贴地（Z≈地面+60），Pawn 原点在车中心上方（实测 Z 差 200+），3D 判定下模型得飞到车体正上方才够 120 的阈值，中途整段是在车身里穿过去，玩家看着就是「吸到车了还不消失」。现在 `UpdateExpOrbs` 只算 X/Y 水平距离，磁吸也只推 X/Y 保持贴地飞，`ExpOrbPickupRange` 语义改成水平吸收半径（450，要覆盖车体半宽，皮卡半宽约 562）。

**验证**：PIE 用 `ue_pie doluastring` 直接调 `PC:ClientRPC_KillDropExpOrbs(x,y,z,"8310000:3,1001:3")` 造掉落；先把 `ExpOrbAbsorbEnabled=false` 让它们停在原地截图，验证完记得改回 true（否则不掉落吸收）。客户端组件不渲染这类问题用「造一个 `/Engine/BasicShapes/Cube` 组件」对照最快。

相关：[[careat-exp-orb-drop-global-message]]、[[ugc-pie-verification-pitfalls]]、[[ugc-drop-unified-pattern]]
