---
name: stealitemv2-bgm-playback
description: 启灵全局BGM播放链路、PlaySound2D对BGM资源无声必须用PlaySoundWithLoop挂本地PC、bank被GC卸载的根因与修法
metadata:
  node_type: memory
  type: project
  originSessionId: 81a4e3cd-214a-4a07-81b5-4cda93fb3b37
  modified: 2026-11-30T01:21:25.662Z
---

启灵（StealItemV2）全局 BGM 的坑，2026-11-27 首次定位，2026-11-30 复查补全。

**真正的播放点在客户端 `UGCPlayerController:Client_NewAddGame`**（`Script/Blueprint/UGCPlayerController.lua`），不是 GameState 的 `Multicast_PlayGlobalBGM`。PIE/补人进局时 GameState 广播在客户端 GameState 还没 BeginPlay 就发了，被丢弃；客户端靠 PromiseFuture 等 GameState 建好再自己播。

**2026-11-30 复查结论：`PlaySound2D` 对这份 BGM 资源不出声**。日志里 `PostEventAtLocation1 in_EventName=xxx playingID=7` 是成功的（事件名、bank、wem 都对，bank 结构和 HappyParty 的 Music_2D 模板 bank 逐字节同构），但听不到；同一事件改用 `UGCSoundManagerSystem.PlaySoundWithLoop(AKEvent, 本地PlayerController)` 立刻有声。2026-11-29 的提交 2c3acec2e 把循环挂载改成了 PlaySound2D，就是这次"没声音"的原因。

**必须的写法（已改回）**：
- 播放：`UGCSoundManagerSystem.PlaySoundWithLoop(AKEvent, UGCGameSystem.GetLocalPlayerController())`
- 不能挂 Pawn：`UStatePC_Fight::DelayStopSound` 会对 Pawn 的 AkComponent 执行 StopAll
- 停止：`StopSoundByActor(本地PC)`（PlaySoundWithLoop 不返回 ID），同时把 `GameState.nGlobalSoundID` 置 0
- 保活：AKEvent 存进 `UGCGameSystem.GameState.GlobalBGMEvent`，否则 GC 后 bank 被卸载（日志里紧挨 IncrementalPurgeGarbage 的 `UnloadBank`）

**命名规则**：`PlaySound2D` 用资产的 `RegisteredName`（导入时取自音频文件名），`PlaySoundWithLoop` 走 `UAkComponent::PostAkEvent` 用 UObject 对象名；两者不一致会报 `Error: Failed posting event`（playingID=0）。所以资产名必须等于 Wwise 事件名。

**排查手段**：客户端日志 `Saved/Logs/StealItemV2/Clientlog/{FullLog,LuaLog}`；`[WWise] FAkAudioDevice::PostEvent2 ... playingID=` 判断事件有没有发出去；本机音频端点可用 PowerShell CoreAudio 读峰值（注意 IAudioEndpointVolume 方法顺序，别错位）。

**如果 PlaySoundWithLoop 仍无声，再查资产导入类型**：2026-11-30 查过，这份 BGM 的日志 `Category=UGC_Ambience_3D_Template`，是 3D 模板、按距离衰减；项目里能正常出声的 `BuyBrain`、`CollectCoins`、`lock_1` 都是 2D 模板。重导时音效类型选 2D（要同时播多个 BGM 就选 BGM），循环勾上，资产名保持 `ShadowsWhisper`，代码不用动。

**音量**：运行时没有「循环 + 音量」的现成接口。`PlaySoundWithLoop` 无音量参数；`PlaySoundWithVolumePitch` 有 -12~12 dB 但只播一次、不循环。能调的只有资产属性里的「音量」（改完重生成 bank）。项目里没有玩家侧 BGM 音量设置。

相关：[[ugc-stealitemv2-move-speed]]、[[oasis-context-locations]]
