---
name: redcliff-camera-possess-reset
description: 赤壁 MOBA 相机在重 Possess/复活后掉回 Pawn 第三人称：bNeedResetCameraOnPossess=True 且复活路径没重调 InitCamera
metadata:
  node_type: memory
  type: project
  originSessionId: 8dbaf620-4b23-4a23-b20e-a669b7359974
  modified: 2026-11-30T01:21:08.202Z
---

2026-11-25 排查赤壁「视角突然变成角色背后第三人称」。**只定位到方向，没修，也没复现步骤。**

**判断**：不是项目配的 MOBA 相机，是 `UGCPlayerPawn_C` 自带的 SpringArm 第三人称相机——即 ViewTarget 从 `MobaCameraActor` 掉回了 Pawn。

依据：
- `GlobalConfig.lua` 配 `CameraPosOffset=(850,850,1600)`、`CameraPitch=-57`，正常角色只占屏幕几个百分点；截图里角色占大半屏，机位贴在角色后上方两三米。
- `MobaCameraActor.lua` 的 Tick 只改位置不改旋转，正常视角转不了；能随手滑动转视角更像掉了。
- `UGCPlayerController.lua` 里「防止 Possess 时相机切走」的两行开关是注释掉的。CDO 上 `bAutoManageActiveCameraTarget` 已经是 False，但 `bNeedResetCameraOnPossess` 仍是 True——引擎里这个属性为 True 就会在重新 Possess 时把 ViewTarget 拉回 Pawn。
- `InitCamera` 只有 `OnPlayerEnter`、退出合作房间 `ClientRPC_CloseCoopRoom` 和 RPC 白名单几个调用点；复活路径（`EnterDeadState` 定时器、`Action_PlayerKilled` 的 `RespawnPlayer`）、关卡回城、重生成 Pawn 都没重调。

**修法方向**：复活/回城/重生成 Pawn 后重调 `InitCamera`；或把 `bNeedResetCameraOnPossess` 设 False（要先验证不影响其他模式）。修之前要拿到复现步骤（死亡复活 / 回城 / 切角色）并看 `self.cameraActor` 和 ViewTarget。

相关 [[careat-camera-and-view]]（另一个项目的相机经验，别混）。
