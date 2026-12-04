---
source_type: methodology
module: ugc-gameplay/mechanism
title: 存档持久化机制（玩家数据 + 关卡解锁 + 天赋存档）
---

# 机制：archive（存档持久化）

> 引用方：RPG/闯关/成长/肉鸽。解决「玩家数据跨对局保存、关卡解锁、天赋/成长持久化」的选型问题。
>
> ⭐ **gamemode 域落地实现手册**（写入机制/分块语义/时机矩阵/**8 个可抄写法例子**/12 条坑/VM 缺口）：
> `agent-profiles/skills/ugc-workflow-gamemode/knowledge/persistence.md`
> 源码锚点：`Lua/ugc/UGCAPI/UGCPlayerStateSystem.lua` + `Lua/Server/UGCPersistentDataManagement.lua`。

---

## 1. API 族（UGCPlayerStateSystem）

| API | 签名 | 生效范围 | 用途 |
|-----|------|---------|------|
| ⭐ 保存存档 | `SavePlayerArchiveData(UID, ArchiveData, ChunkIndex)` | 服务器 | 保存整份存档（table） |
| ⭐ 读取存档 | `GetPlayerArchiveData(UID, ChunkIndex)` | 服务器 | 读整份存档（table） |
| 按键保存 | `SavePlayerArchiveDataByKey(UID, Key, Value, ChunkIndex)` | 服务器 | 按 key 存单值 |
| 按键读取 | `GetPlayerArchiveDataByKey(UID, Key, ChunkIndex)` | 服务器 | 按 key 读单值 |
| 存档大小 | `GetPlayerDataSize(UID)` | 服务器 | 存档字节数（无数据返回 0） |
| 清空存档 | `ClearPlayerArchiveData()` | 客户端 | GM 指令，仅开发环境 |
| UID 获取 | `UGCGameSystem.GetUIDByPlayerController(PC)` / `PC:GetInt64UID()` | 服务器&客户端 | 存档键来源（XiuXianJiYuan 源码用法， 补） |

---

## 2. 关键规则（⚠️ 三条铁律）

1. **对局结算后不能保存** —— 结算后调用 `SavePlayerArchiveData` 会失败；保存窗口 = 对局进行中。
2. **存档是 table** —— 建议用命名空间分块（如 `{ TalentTree = {...}, GameCompletionRecord = {...} }`），避免结构混乱。
3. **PIE 下无法跨对局保存和读取（官方卡片原话， 二次修正）**：`SavePlayerArchiveDataByKey` / `GetPlayerArchiveDataByKey` 官方 API 卡片均明确标注此限制。⚠️ 本条当日曾有反复：上午依据 DFW 实装样板误判旧记录为"过时"，下午 RAG 卡片原文证实限制仍有效——**DFW 存档链面向正式对局/真机**，PIE 内开发只能验代码路径，不能验跨局持久化。离线分块读取的 CVar 通道同理受 PIE 限制。带 Version 字段防结构变更（DFW 习惯）。

---

## 3. 典型范式

### 天赋树存档（ContentExamples31 TalentTreeComponent:LoadPlayerData）

```lua
local PlayerData = UGCPlayerStateSystem.GetPlayerArchiveData(UID)
if PlayerData == nil then
  PlayerData = { TalentTree = { GeneralTalentInfo = {}, HeroTalentInfo = {}, TalentPoints = 0 } }
end
-- 读字段，缺则补默认值，改完 Save
UGCPlayerStateSystem.SavePlayerArchiveData(UID, PlayerData)
```

### 关卡解锁存档（ContentExamples31 SingleModeSettlement）

```lua
local ModeID = UGCMultiMode.GetModeID()
local UnlockModeIDs = UGCGameData.GetUnlockModeID(ModeID)  -- 通关解锁的下一关
table.insert(PlayerData.GameCompletionRecord, modeId)    -- 记入存档
UGCPlayerStateSystem.SavePlayerArchiveData(UID, PlayerData)
```

### 存档管理器封装（XiuXianJiYuan PlayerDataManager:Load/Save）

首次注册 `CreateDefaultData(GetServerTimeSec())` → 读写都走统一入口，避免散落。

### DFW 重型实装范式（数据容器初始化三连 + DS 关停存档窗口）

```lua
-- ① 配置表驱动的数据容器初始化（登录/首进执行，三连：表驱动 init → Rep → Save）
function UGCPlayerController:InitLuxuryCarData()
  local cfg = UGCGameSystem.GetTableData("Data/Table/Customized/LuxuryCarConfig")
  for k, v in pairs(cfg) do
    self.UserCarInfo[tonumber(k)] = { id = tonumber(k), lv = 0, starLv = 0, islock = true, isWear = false }
  end
end
-- 同款：InitAchievementData / ResetFirmData —— 重置后必须三连：
--  UnrealNetwork.RepLazyProperty(self, "FirmData") → self:SavePlayerData()

-- ② DS 关停前的存档窗口（长驻玩法必备，DFW SetGameTime 实装）
UGCGameSystem.SetDSCloseNotify({ self.GameEndTime })     -- 登记关停时间点
UGCGenericMessageSystem.ListenGlobalMessage(UGCGameSystem.GameState,
  UGCGenericMessageSystem.UserDefinedMessages.UGC.UGCDSShutDownManager.DSCloseNotify, self, function()
    self.IsGameEnd = true
    UGCEventSystem:SendEvent("SavePlayerData", math.floor(self.RemainTime))  -- 关停前最后的保存窗口
    -- 清定时器 → 延时 LuaQuickFireEvent("GameEnd", self) 走结算
  end)
-- DS 剩余时间读法：UGCGameSystem.GetDSRemainingTime()（秒级定时器刷新 RemainTime）
```

### 离线玩家分块存档读取（跨玩家数据， RAG 验真）

```lua
-- 读"不在本场对局"的玩家存档（好友面板/查看他人资料），异步回调：
-- 前置：CVar p.NewPersistentDataManagement = 1（未开启直接 fail）
UGCPlayerStateSystem.GetOfflinePlayerArchiveChunkData(SourceUID, TargetUID, ChunkSeqList, Callback, CallbackSelf)
-- Callback(bResult, SourceUID, TargetUID, ChunkSeqList, ChunkDataList)
-- bResult=="ok" 时 ChunkDataList[i] 与 ChunkSeqList[i] 一一对应；失败为 nil
```

---

## 关联机制

- `craft`：建造位置/合成产物持久化
- `quest`：任务线进度持久化
- `weather-time`：离线时长/每日重置依赖真实时间
