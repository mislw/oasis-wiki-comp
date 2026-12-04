---
source_type: methodology
module: ugc-gameplay/mechanism
title: 音效音乐机制（2D/3D/循环/依附/车载）
---

# 机制：audio（音效/音乐）

> 引用方：全部玩法（表现层）。解决「UI 音效、3D 位置音效、BGM 循环、车载音乐」的选型问题。

---

## 1. API 族（UGCSoundManagerSystem）

| API | 签名 | 用途 |
|-----|------|------|
| 2D 音效 | `PlaySound2D(AKEvent)` | UI/提示音（返回音效 ID） |
| 3D 位置音效 | `PlaySoundAtLocation(AKEvent, Location, Orientation)` | 世界坐标音效 |
| 依附 Actor | `PlaySoundAttachActor(AKEvent, AttachedActor, StopWhenDestroyed)` | 跟随 Actor |
| 音量音高 | `PlaySoundWithVolumePitch(AKEvent, Actor, Volume, Pitch, StopWhenDestroyed)` | Volume∈[-12,12] Pitch∈[-2400,2400] |
| ⭐ 循环音频 | `PlaySoundWithLoop(AKEvent, AttachedActor)` | BGM/环境音 |
| 时间段 | `PlaySoundWithRange(AKEvent, Actor, StartTime, EndTime)` | 截取播放 |
| 停止 | `StopAllSound()` / `StopSoundByID(ID)` | 停止全部/指定 |
| 车载音乐 | `UGCVehicleSystem.PlayMusic(Vehicle, MusicIndex)` | MusicIndex∈[1,8]，武装载具不支持 |

> 生效范围：全部「客户端」。资源是 Wwise `AKEvent`（`UE.LoadObject(SoundPath)`）。

---

## 2. 音效工具范式（AeroplaneChess UGCSoundTools）

```lua
-- ① 异步加载 + 缓存（SoundDict）+ 随机音效（主 ID → 多子 ID 随机）
-- ⚠️ 证据级：外部项目蒸馏（AeroplaneChess，RAG 收录）；`UGCAsyncLoadTools` 在 trunk 全域 55508 个 Lua 0 命中（验证）——
--  使用前先 PIE 探测该全局表可达，不可达则退 `UE.LoadObject` 同步加载
local RealPath = AudioConfig.ID2Path[SoundID]
if type(RealPath) == "table" then
  RealPath = AudioConfig.ID2Path[RealPath[math.random(1, #RealPath)]]
end
UGCAsyncLoadTools:LoadObject(RealPath, function(AKEvent)
  local ID = UGCSoundManagerSystem.PlaySound2D(AKEvent)     -- 或 PlaySoundAttachActor(AKEvent, Actor, true)
  GameState.PlayingSound[SoundID] = ID
end)
```

---

## 3. 关键规则

- 资源用 `UGCAsyncLoadTools:LoadObject` 异步加载，避免卡帧（音效多时尤其重要）。
- BGM 用 `PlaySoundWithLoop`，UI 音效用 `PlaySound2D`，世界音效用 `PlaySoundAtLocation`。
- 音效 ID 缓存（`PlayingSound[SoundID]`），停止用 `StopSoundByID`。
- **音量设置类需求（设置面板音量滑块）无 per-category 全局音量 API**（全域检索定案）——用播放时 `Volume` 参数（`PlaySoundWithVolumePitch`）或 Wwise RTPC（`SetRTPCValue` 已 PIE 实证存在，见下 §Wwise 参数）。禁止凭空编造 SetGlobalVolume 类 API 名。

---

## 官方库 API（UGCSoundManagerSystem， RAG 验真）

| API | 签名要点 | 端 |
|-----|---------|-----|
| 定点播放 | `PlaySoundAtLocation(AKEvent, Location, Orientation)` → SoundID | 客户端 |
| 跟随播放 | `PlaySoundAttachActor(AKEvent, AttachedActor, StopWhenDestroyed)` → SoundID | 客户端 |
| 调参播放 | `PlaySoundWithVolumePitch(AKEvent, Actor, Volume, Pitch, StopWhenDestroyed)` → SoundID | 客户端 |

- **音效资源 = Wwise AKEvent**（`UE.LoadObject(SoundPath)` 获取；导入音效选 3D 才能定点播放）；
- **参数范围**：Volume -12~12（不想调传范围外值）、Pitch -2400~2400；
- ⚠️ 同一音效**必须上次播完再播下一次**；音效资产必须最新 UGC 编辑器生成；
- 配套：`UGCGameSystem.ClientPlayCameraShake(PC, ShakeType, Scale, Duration)`（**服务器发起**震屏，EPESkillCameraShakeType：随机/X/Y 方向，Duration≤0 持续）；语音组件 `UGCVoiceManagerSystem.GetGVoiceInterface()`（客户端）。

---

## 音乐节奏型音画同步（MusicParty 官方模板蒸馏， ）

节奏类玩法（音游/节拍演出）的官方管线，与一次性音效是两个世界：

### 时间源锚定（核心）
- **全部节拍计算锚定服务器世界时间**，不用本地时钟：DS 开歌时写两个 Rep 字段 `MusicID` + `MusicBeginServerWorldTimeSeconds = self:GetServerWorldTimeSeconds()`（DOREPONCE 强推）；
- 客户端 OnRep **双字段幂等启动**：两个属性到达顺序不定，任一后到者触发初始化（`bHasMusicBegunPlay` 守卫）；
- 拍计算：`CurrentBeat = (GameState:GetServerWorldTimeSeconds() - MusicBeginServerWorldTimeSeconds) / (60.0 / BPM)`，截断到 0.01 拍；曲终 `CurrentBeat >= EndBeat`。

### Wwise/Ak 全家桶（官方实装 API 族）
```lua
-- 异步加载音频（PromiseFuture 不自动驱动，须 Tick 手动 Resume(DeltaSeconds)，废弃 CancelAll()+Resume(0)）
local F = GetAsyncLoadObjectPromiseFuture(self, AkAudioEventPath):Then(function(P) local AK = P:Get() ... end)
-- BGM 播放（标志位 1048576 == 0x100000，挂载本地 PC）
local AkID = AkGameplayStatics.PostEventWithFlag(AK, Controller, 1048576, true, "")
-- 加载完成补偿：跳到服务器时间对应的毫秒位
AkGameplayStatics.SeekOnEvent(AK, Controller, MusicDeltaServerWorldTimeSeconds * 1000, "")
-- 每帧漂移校正：理论毫秒位 vs 实际，偏差 >=500ms 才 Seek（-1 = 无效值）
local pos = AkGameplayStatics.GetSourcePlayPosition(self, AkID, true)
-- 清理
AkGameplayStatics.StopAkEventByID(AkID)
-- 一次性音效（判定音/滴答）：PostEvent(Event, Controller, true, "")
```

### 判定窗设计（比秒窗更可移植）
判定以**拍为单位**：`HitBeatResultConfig.Details = { {Result=1, ForwardBeat=-0.9, BackwardBeat=0.9, Score=100}, ... }`（ForwardBeat 为负=提前）；Miss 阈值 = max(所有 BackwardBeat) 加载时自动推导。BPM 变化时判定窗自动随拍长缩放。

### 谱面即 Lua 文件
每首歌一个 Lua：`return { BPM=109, EndBeat=130, Beats={ {StartBeat=8.0006, Notes={{...}}} } }`，按 `Script.Music.<AkAudioEvent文件名去后缀>` 动态 require——**谱面不用 DataTable，用 Lua 文件**（浮点拍号/Notes 数组/LevelSequences 联动串）。

---

## Wwise 参数与空间音频（补录）

`UAkComponent` 层的参数控制（RTPC / Switch / Trigger）+ 遮挡/混响语义。UGC 可达性：

| 能力 | UGC 侧状态 |
|---|---|
| Post/Seek/Stop | ✅ 已实证（本篇 §1 官方库 API：PostEventWithFlag / SeekOnEvent / StopAkEventByID） |
| Post 带音量音高 | ✅ `AkGameplayStatics.PostEventWithVolumePitchForUGC`（RAG 确权）；Lua 侧 `PlaySoundWithVolumePitch` 族可控音量/音高 |
| RTPC（`AkGameplayStatics.SetRTPCValue`） | ✅ **PIE 运行时实证存在**（doluastring 探测，`AkGameplayStatics.SetRTPCValue ~= nil`）；⚠️ 但 RAG api_index 无文档无样例——签名以 LuaHelper 元数据为准，用法先 PIE 验证再上生产 |
| Switch / State 切换 | ❌ 同上，未证实 |
| 空间音频（遮挡/混响/距离衰减） | 组件配置面为主干语义；UGC 侧以 AkEvent 资产自带设置为准 |

区域环境音：`BP_AKArea`（进入区域切 BGM/RTPC）——reference-actors 的半验证记录归并于此；该组件字段表 `[待验证]`（编辑器反射）。

## 端与网络边界（🔴 核心坑）

`UAkComponent`/Wwise 播放**没有任何网络复制**：

1. **DS 想放音效 = 不可能直接放**——必须由游戏逻辑（RPC / UGCGenericMessageSystem 消息 / Rep+OnRep）触发**各客户端本端播放**。
2. `GetAkComponent` 在无组件时返回空 → **判空后再调**，空指针是主干高频崩溃源，UGC Lua 侧同样要先 `UE.IsValid`。
3. 客户端音效跟随者原则：谁听得到谁播放（本地玩家附近才播），配合 `StopAkEventByID` 管理 ID 防叠音。

> 这两条是主干 C++ 文档没有、UGC 实战必须知道的核心边界——做"全局广播音效"类需求时先想清楚触发端。

---

## 关联机制

- `messaging`：事件 → 播音效
- `combat-skill`：技能命中音效
- `vehicle`：车载音乐
- `decal-paint`：同为"客户端表现 + 不复制"类，网络触发姿势同本节
