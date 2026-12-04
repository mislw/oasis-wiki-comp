---
source_type: knowledge
module: ugc-lua/raf-framework
title: DataModule 写法
---
# DataModule 写法

DataModule 是**纯数据载体**——只声明字段 + `GetReplicatedProperties` + `GetReplicatedClients`，不写业务逻辑、不写 `OnRep_*`（RAF 不会调用它）。

## PlayerDataModule 示例

```lua
-- Script/Modules/Lobby/Data/LobbyReadyDataModule.lua
local LobbyReadyDataModule = {
  bIsReady = false,
  bIsTeamLeader = false,
  bIsOnline = true,
}

function LobbyReadyDataModule:GetReplicatedProperties()
  return "bIsReady", "bIsTeamLeader", "bIsOnline"
end

function LobbyReadyDataModule:GetReplicatedClients()
  return "Player" -- 声明性占位，RAF 当前忽略
end

return LobbyReadyDataModule
```

## Global DataModule

```lua
-- Script/Modules/Lobby/Data/LobbySessionDataModule.lua
local LobbySessionDataModule = {
  SelectedModeID   = 1001,
  SelectedDifficulty = "",
}

function LobbySessionDataModule:GetReplicatedProperties()
  return "SelectedModeID", "SelectedDifficulty"
end

function LobbySessionDataModule:GetReplicatedClients()
  return "All"
end

return LobbySessionDataModule
```

## DataModule Path：区分字符串键与数字键

DataModule Path 的每一段默认按字符串键解析；只有使用 `[]` 包裹的数字才按 number 键解析。标准路径中每一层都用 `.` 分隔：

| Path | 对应 Lua 访问 | 键类型 |
|---|---|---|
| `Players.Name` | `Data.Players.Name` | string |
| `Players.1.Name` | `Data.Players["1"].Name` | string，数字外观不会自动转成 number |
| `Players.[1].Name` | `Data.Players[1].Name` | number |
| `Matrix.[1].[2]` | `Data.Matrix[1][2]` | 两层 number |
| `[1].Name` | `Data[1].Name` | 顶层 number |

方括号只表示数字键，不用于字符串引用；字符串键 `"1"` 写作普通段 `1`，不要写成 `["1"]`。数字键可以是负数或小数，例如 `Weights.[1.5]`。

统一使用 `Players.[1].Name` 这种带点的标准格式，不要写成 `Players[1].Name`。DataModule 的变更通知按标准路径匹配，订阅 Path 必须与数据写入产生的 Path 一致。

这套规则适用于所有接收 DataModule Path 的位置，包括 `DataModule:GetReplicatedProperties()` 中的嵌套路径、`UGCDataModuleManager.GetDataModifiedDelegate(DataModule, Path)`、`PropertyModifier:SetDataSource(...)` 和 `MVVMCollection:SetDataSource(...)`。

## 监听 DataModule 字段变更

RAF **不会**调用 `OnRep_<Field>`。订阅变更用 `GetDataModifiedDelegate`：

```lua
local dm = UGCDataModuleManager.GetPlayerDataModule(playerKey, "Lobby.TalentTree.Data")
local delegate = UGCDataModuleManager.GetDataModifiedDelegate(dm, "GeneralTalentInfo")
delegate:Add(function(newVal, oldVal)
  -- 业务反应
end)
```

数字键和数字字符串键必须分别订阅：

```lua
local numericDelegate = UGCDataModuleManager.GetDataModifiedDelegate(
  dm,
  "Players.[1].Name"
)
local stringDelegate = UGCDataModuleManager.GetDataModifiedDelegate(
  dm,
  "Players.1.Name"
)
```

首次订阅后，RAF 会在 Initial Dispatch 到达时触发一次 fire（`old=default new=current`），可作为初始值。之后每次 DS 写入触发一次 fire。

## 写入 DataModule 字段

RAF 复制走 `__newindex` 元方法——对 DataModule 字段做整体赋值（`td.Field = newTable`）或 partial write（`td.X[k] = v`）均能触发复制 + Delegate fire。整字段重赋值语义明确，适合批量追加/删除元素的更新。

```lua
-- 整字段重赋值
local slots = {}
slots[localPK] = { HeroID = hid, bIsLocal = true, Index = 1 }
D.Slots = slots    -- 触发 __newindex → 复制 + Delegate fire
```

典型辅助函数（重建数组再整体赋值）：

```lua
local function copyTuples(arr)
  local out = {}
  for _, ti in ipairs(arr or {}) do out[#out + 1] = { ti[1], ti[2] } end
  return out
end

-- 升级天赋：拷贝 → 修改 → 整字段重赋值
local arr = copyTuples(self.Data.GeneralTalentInfo)
local found = false
for _, ti in ipairs(arr) do
  if ti[1] == TalentID then ti[2] = ti[2] + 1; found = true; break end
end
if not found then arr[#arr + 1] = { TalentID, 1 } end
self.Data.GeneralTalentInfo = arr -- 触发复制 + Delegate fire
```

同帧多次写同一字段：Lua 侧 delegate **每次写入同步触发**（仅新旧值相同时跳过），不 batch；网络层隐式 coalesce 为最终值。即同一帧写 N 次不同值 → delegate fire N 次，但客户端只收到最终值。如需避免中间值触发业务逻辑，在写入前判断或用临时变量攒齐再一次性赋值。
