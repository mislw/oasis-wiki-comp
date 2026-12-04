---
name: careat-turret-showcase-scenecapture
description: CarEat 炮塔面板中间 3D 战车展示台原型（SceneCapture）的进度、已验证事实与未解问题
metadata:
  node_type: memory
  type: project
  originSessionId: 3311ab27-82f9-4d19-8238-5dafb5e99911
  modified: 2026-12-01T01:42:08.540Z
---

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

**当前卡点**：炮塔挂载位置（展示台车壳 z 用错成 -160，应为 -248；炮塔网格组件本身是否还需要额外偏移未验证）。背景需要去掉/换掉（用户 12-01 说可以换简单背景）。

**交接提示**：用户 2026-12-01 上午说"先停一下，让另一个大哥来做"，工程内本轮没有新增写入；资产备份在 `%TEMP%\careat_bak_20261201\`。

**观察通道**：PIE 客户端可能出现在第二块显示器（x>2560）。用 Temp 下 `list_all.ps1` 找 `PIEPlayer_T1_10001` 窗口拿 hwnd，再用 `capture_hwnd.ps1` 截图，`crop.ps1` 放大面板区域。`UGCPlayerController:ReceiveBeginPlay` 是"客户端进游戏"的日志标志（每次重启日志会轮转成新文件）。

相关：[[careat-main-flow-status]]、[[ugc-pie-verification-pitfalls]]、[[ugc-editor-cache-and-refresh]]
