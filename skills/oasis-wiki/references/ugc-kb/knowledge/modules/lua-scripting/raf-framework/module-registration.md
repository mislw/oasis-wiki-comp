---
source_type: knowledge
module: ugc-lua/raf-framework
title: 模块注册、Bootstrap 与 ScriptModule
source_path: 内置文档 ./module-registration.md（源仓库 references 未随包提供）
---
# 模块注册、Bootstrap 与 ScriptModule

RAF 通过 Bootstrap 声明当前模式需要的 ScriptModule 和 DataModule。管理器由引擎暴露为全局库，直接调用，不要 require `ugc.UGCAPI.*`。

## Bootstrap 编辑器配置

项目需要分别创建服务端和客户端入口，并在编辑器“通用玩法设置”的 RAF 配置项中填写模块路径：

| 入口 | RAF 配置值 |
|---|---|
| ServerMain | `Script.Bootstrap.ServerMain` |
| ClientMain | `Script.Bootstrap.ClientMain` |

配置值是点分 Lua 模块路径，不使用斜杠，也不带 `.lua` 后缀。只创建入口文件而未配置路径时，RAF 不会加载对应 Bootstrap，模块注册也不会执行。

Bootstrap 只负责声明“本模式有哪些模块”，不承载业务流程。多模式项目在 ServerMain 和 ClientMain 中使用 `UGCSubModeID` 判断当前子模式；该全局值仅在 Bootstrap 执行期间有效，进入模块生命周期后不要再读取。

## 三种 ScriptModule

| 类型 | 注册 API | 实例范围 | 注册端 | 典型职责 |
|---|---|---|---|---|
| ServerScriptModule | `UGCScriptModuleManager.RegisterServerScriptModule(Config)` | 全局单例 | 仅 ServerMain | 服务端对局流程、全局规则与系统协调 |
| PlayerScriptModule | `UGCScriptModuleManager.RegisterPlayerScriptModule(Config)` | 每名玩家一个实例 | 按需单端；使用 RPC 时双端 | 逐玩家业务、玩家数据操作、C2S/S2C RPC |
| ClientScriptModule | `UGCScriptModuleManager.RegisterClientScriptModule(Config)` | 客户端全局单例 | 仅 ClientMain | 客户端流程、平台事件、ViewModel 生命周期与项目 UI 协调 |

注册配置：

| 字段 | 含义 |
|---|---|
| `Name` | 全局唯一模块名，也是查找和 RPC 路由使用的名称 |
| `Path` | 项目 Lua 模块路径 |
| `bEnableUpdate` | 是否启用生命周期托管的每帧 Update |

## PlayerScriptModule 的单端与双端注册

PlayerScriptModule 是否需要双端注册取决于是否使用 RPC：

| 用途 | 注册位置 |
|---|---|
| 只承载服务端逐玩家逻辑，不使用 RPC | 只在 ServerMain 注册 |
| 只承载客户端本地玩家逻辑，不使用 RPC | 只在 ClientMain 注册 |
| 使用任意 C2S 或 S2C RPC | ServerMain 与 ClientMain 使用相同 `Name` 注册 |

单端注册时，只在对应端创建玩家模块实例并执行生命周期。只有需要跨端 RPC 路由时，发送端和接收端才必须存在同名 PlayerScriptModule。

双端注册不意味着同一业务要在两端执行两次。服务端仍应承载权威校验和数据修改；共享模块文件中的端侧逻辑应显式判断运行端。

## RPC 前缀命名

| 前缀 | 方向与语义 |
|---|---|
| `C2S_` | 客户端到服务端，可靠 |
| `C2S_Unreliable_` | 客户端到服务端，不可靠 |
| `S2C_` | 服务端到客户端，可靠 |
| `S2C_Unreliable_` | 服务端到客户端，不可靠 |
| `S2C_Multicast_` | 服务端到客户端多播，可靠 |
| `S2C_Unreliable_Multicast_` | 服务端到客户端多播，不可靠 |

可靠 RPC 直接使用方向前缀，不额外写 `Reliable`。这些前缀属于 RPC 专用命名空间，不要用于普通本地方法。

## 两种 DataModule

| 类型 | 注册 API | 实例范围 | 复制可见性 |
|---|---|---|---|
| Global DataModule | `UGCDataModuleManager.RegisterDataModule(Config)` | 全局单例 | `bReplicated=true` 时对全部客户端可见 |
| PlayerDataModule | `UGCDataModuleManager.RegisterPlayerDataModule(Config)` | 每名玩家一个实例 | `bReplicated=true` 时只对 Owner 客户端可见 |

`DataModule:GetReplicatedClients()` 当前不改变复制可见性。需要跨玩家展示的数据，应由服务端扇出到全局 DataModule 或目标玩家各自的 PlayerDataModule。

## Bootstrap 示例

以下 PlayerScriptModule 使用 C2S RPC，因此在双端注册同名模块。

ServerMain：

```lua
ScriptModules = _ENV.ScriptModules or {}
DataModules = _ENV.DataModules or {}

if UGCSubModeID == 1001 then
  DataModules.LobbySession =
    UGCDataModuleManager.RegisterDataModule({
      Name = "Lobby.Session",
      Path = "Script.Modules.Lobby.Data.LobbySessionDataModule",
      bReplicated = true,
    })

  UGCDataModuleManager.RegisterPlayerDataModule({
    Name = "Lobby.Ready.Data",
    Path = "Script.Modules.Lobby.Data.LobbyReadyDataModule",
    bReplicated = true,
  })

  ScriptModules.LobbyShell =
    UGCScriptModuleManager.RegisterServerScriptModule({
      Name = "Lobby.Shell",
      Path = "Script.Modules.Lobby.Server.LobbyShellServerModule",
    })

  UGCScriptModuleManager.RegisterPlayerScriptModule({
    Name = "Lobby.Ready.Player",
    Path = "Script.Modules.Lobby.Player.LobbyReadyPlayerModule",
  })
end

return {}
```

ClientMain：

```lua
ScriptModules = _ENV.ScriptModules or {}
DataModules = _ENV.DataModules or {}

if UGCSubModeID == 1001 then
  DataModules.LobbySession =
    UGCDataModuleManager.RegisterDataModule({
      Name = "Lobby.Session",
      Path = "Script.Modules.Lobby.Data.LobbySessionDataModule",
      bReplicated = true,
    })

  UGCDataModuleManager.RegisterPlayerDataModule({
    Name = "Lobby.Ready.Data",
    Path = "Script.Modules.Lobby.Data.LobbyReadyDataModule",
    bReplicated = true,
  })

  UGCScriptModuleManager.RegisterPlayerScriptModule({
    Name = "Lobby.Ready.Player",
    Path = "Script.Modules.Lobby.Player.LobbyReadyPlayerModule",
  })

  ScriptModules.LobbyClient =
    UGCScriptModuleManager.RegisterClientScriptModule({
      Name = "Lobby.Client",
      Path = "Script.Modules.Lobby.Client.LobbyClientModule",
    })
end

return {}
```

## ScriptModule 示例

ServerScriptModule 只实现 RAF 支持的生命周期方法：

```lua
local LobbyShellServerModule = {}

function LobbyShellServerModule:Initialize()
  self.SessionData =
    UGCDataModuleManager.GetDataModule("Lobby.Session")
end

function LobbyShellServerModule:PostInitialize()
  self:SubscribeBusinessEvents()
end

function LobbyShellServerModule:PreFinalize()
  self:UnsubscribeBusinessEvents()
end

function LobbyShellServerModule:Finalize()
  self.SessionData = nil
end

return LobbyShellServerModule
```

玩家进入、退出、掉线和重连不是 ScriptModule 生命周期 Hook。需要区分这些事件时使用项目原有 GMP 玩家消息，详见生命周期章节。

使用 RPC 的 PlayerScriptModule：

```lua
local LobbyReadyPlayerModule = {}

function LobbyReadyPlayerModule:Initialize(PlayerKey)
  if not UGCGameSystem.IsServer() then
    return
  end

  self.ReadyData =
    UGCDataModuleManager.GetPlayerDataModule(
      PlayerKey,
      "Lobby.Ready.Data"
    )
end

function LobbyReadyPlayerModule:GetAvailableRPCs()
  return {
    "C2S_SetReady",
  }
end

function LobbyReadyPlayerModule:C2S_SetReady(
  PlayerKey,
  bIsReady
)
  if not UGCGameSystem.IsServer() or not self.ReadyData then
    return
  end

  self.ReadyData.bIsReady = bIsReady and true or false
end

return LobbyReadyPlayerModule
```

客户端发送 RPC 时，先取得本地 PlayerScriptModule，只传 ModuleName 和业务参数，不传 PlayerController：

```lua
local psm =
  UGCScriptModuleManager.GetLocalPlayerScriptModule(
    "Lobby.Ready.Player"
  )

if psm then
  psm:C2S_SetReady(
    "Lobby.Ready.Player",
    true
  )
end
```

使用 RPC 时，`PlayerScriptModule:GetAvailableRPCs()` 必须列出所有允许路由的 RPC 名称。C2S 服务端处理函数由 RAF 注入 `PlayerKey`；发送端调用的第一个参数是 ModuleName。

## 获取模块

| 需求 | API | 注意事项 |
|---|---|---|
| 获取全局 Server/ClientScriptModule | `UGCScriptModuleManager.GetScriptModule(Name)` | 模块已注册并创建后可用 |
| 获取指定玩家模块 | `UGCScriptModuleManager.GetPlayerScriptModule(PlayerKey, Name)` | 玩家实例创建前返回 nil |
| 获取本地玩家模块 | `UGCScriptModuleManager.GetLocalPlayerScriptModule(Name)` | 仅客户端；本地 PlayerController 就绪前返回 nil |

每名玩家的运行时状态应保存在该玩家的 PlayerScriptModule 实例字段或 PlayerDataModule 中，不要放在共享原型表。
