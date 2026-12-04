---
source_type: knowledge
module: ugc-lua/raf-framework
title: RemoteMessage：跨端消息通信
source_path: 内置文档 ./remote-message.md（源仓库 references 未随包提供）
---
# RemoteMessage：跨端消息通信

`RemoteMessage` 是 RAF 在 `UGCGenericMessageSystem` 全局库中引入的跨端消息机制。它以消息名为路由键，支持客户端发送到服务器、服务器广播到所有客户端，以及服务器单播到指定客户端。

GMP Message 和 UserDefined Message 是项目原有的同端消息机制，不属于 RAF 新增能力：GMP 用于监听引擎事件，UserDefined Message 用于同端 Lua 广播。本章只详细说明 RemoteMessage；玩家进入、退出、掉线、重连等引擎事件仍使用 GMP，不要改用 RemoteMessage。

RemoteMessage 无需预注册模块或维护 RPC 白名单，适合模块之间按消息主题进行跨端通信。需要明确的每玩家对象状态和 RPC 接口时，也可以选择 PlayerScriptModule RPC。

## 1. 全局 API

| API | 调用端 | 作用 |
|---|---|---|
| `UGCGenericMessageSystem.SendServerMessage(Message, ...)` | 客户端 | 向服务器发送消息 |
| `UGCGenericMessageSystem.SendAllClientMessage(Message, ...)` | 服务器 | 向所有客户端广播消息 |
| `UGCGenericMessageSystem.SendClientMessage(Message, PlayerKey, ...)` | 服务器 | 向指定玩家客户端单播消息 |
| `UGCGenericMessageSystem.ListenRemoteMessage(Message, Callback, CallbackOwner)` | 双端 | 监听消息 |
| `UGCGenericMessageSystem.UnListenRemoteMessage(Message, Callback, CallbackOwner)` | 双端 | 取消监听 |
| `UGCGenericMessageSystem.GetRemoteMessageHandle(Message)` | 双端 | 获取绑定消息名的句柄 |

`UGCGenericMessageSystem` 是引擎暴露的全局库，不需要 `require`。`Message` 必须是非空字符串。

## 2. 参数与回调规则

### 客户端发送到服务器

```lua
UGCGenericMessageSystem.SendServerMessage(
  "Lobby.Ready.Set",
  true
)
```

服务器监听 C2S 消息时，框架会把发送者的 `PlayerKey` 放在消息参数之前。若同时传入 `CallbackOwner`，Owner 又会作为 Delegate 回调的第一个参数注入，因此方法形式的完整顺序为：

```lua
function LobbyServerModule:OnSetReady(PlayerKey, bReady)
  self:SetPlayerReady(PlayerKey, bReady)
end

UGCGenericMessageSystem.ListenRemoteMessage(
  "Lobby.Ready.Set",
  LobbyServerModule.OnSetReady,
  LobbyServerModule
)
```

实际调用参数依次是 `CallbackOwner`、`PlayerKey`、发送方传入的消息参数。Lua 冒号方法会把 Owner 接收为 `self`，所以方法体中首先显式看到的是 `PlayerKey`。

如果不传 `CallbackOwner`，回调的第一个参数直接是 `PlayerKey`：

```lua
UGCGenericMessageSystem.ListenRemoteMessage(
  "Lobby.Ready.Set",
  function(PlayerKey, bReady)
    HandleReady(PlayerKey, bReady)
  end
)
```

服务器应始终用框架提供的 `PlayerKey` 判断发送者身份，不要信任客户端在 payload 中自行传入的 PlayerKey。

### 服务器广播或单播到客户端

```lua
UGCGenericMessageSystem.SendAllClientMessage(
  "Lobby.Phase.Changed",
  NewPhase
)

UGCGenericMessageSystem.SendClientMessage(
  "Lobby.Private.Notice",
  TargetPlayerKey,
  NoticeText
)
```

客户端回调只接收发送方提供的消息参数，不会自动添加 PlayerKey。`SendClientMessage` 的目标 `PlayerKey` 只用于选择接收客户端，不会作为 payload 自动转发；客户端需要该值时，服务器应显式把它放入 `...`。

```lua
function LobbyClientModule:OnPrivateNotice(NoticeText)
  self:ShowNotice(NoticeText)
end

UGCGenericMessageSystem.ListenRemoteMessage(
  "Lobby.Private.Notice",
  LobbyClientModule.OnPrivateNotice,
  LobbyClientModule
)
```

## 3. 监听与解绑

监听应在模块初始化阶段建立，并在 `Finalize` 中使用完全相同的消息名、回调函数和 CallbackOwner 解绑：

```lua
local LobbyClientModule = {}

function LobbyClientModule:Initialize()
  UGCGenericMessageSystem.ListenRemoteMessage(
    "Lobby.Phase.Changed",
    self.OnPhaseChanged,
    self
  )
end

function LobbyClientModule:OnPhaseChanged(NewPhase)
  self.Phase = NewPhase
end

function LobbyClientModule:Finalize()
  UGCGenericMessageSystem.UnListenRemoteMessage(
    "Lobby.Phase.Changed",
    self.OnPhaseChanged,
    self
  )
end

return LobbyClientModule
```

不要在监听和解绑时分别创建两个匿名函数；即使函数体相同，它们也是不同的回调对象，无法匹配移除。需要闭包时，将闭包保存到模块字段。

CallbackOwner 由底层 UGCCommonDelegate 参与回调绑定。传入 Owner 后，回调会先收到 Owner；Owner 生命周期结束时仍应由模块显式解绑，避免全局消息句柄长期保存无效业务监听。

## 4. RemoteMessageHandle

多次使用同一个消息名时，可先取得句柄：

```lua
local ScoreMessage =
  UGCGenericMessageSystem.GetRemoteMessageHandle(
    "Battle.Score.Changed"
  )

ScoreMessage:Listen(self.OnScoreChanged, self)
ScoreMessage:SendAllClient(PlayerKey, NewScore)
ScoreMessage:UnListen(self.OnScoreChanged, self)
```

句柄 API 与全局 API 一一对应：

| Handle API | 等价全局调用 |
|---|---|
| `Handle:SendServer(...)` | `SendServerMessage(Message, ...)` |
| `Handle:SendAllClient(...)` | `SendAllClientMessage(Message, ...)` |
| `Handle:SendClient(PlayerKey, ...)` | `SendClientMessage(Message, PlayerKey, ...)` |
| `Handle:Listen(Callback, Owner)` | `ListenRemoteMessage(Message, Callback, Owner)` |
| `Handle:UnListen(Callback, Owner)` | `UnListenRemoteMessage(Message, Callback, Owner)` |

句柄只是固定了消息名，不改变端限制、参数顺序或回调语义。`GetRemoteMessageHandle` 对非法消息名返回 `nil`，使用前应保证名称有效。

## 5. 与 PlayerScriptModule RPC 的选择

| 维度 | RemoteMessage | PlayerScriptModule RPC |
|---|---|---|
| 路由方式 | 全局消息名 | 每玩家模块实例与方法名 |
| 声明要求 | 无需注册消息和 RPC 白名单 | 双端注册同名模块，并由 `GetAvailableRPCs` 声明 |
| 服务端发送者 | C2S 回调自动带 `PlayerKey` | C2S 方法由玩家模块实例承载 |
| 适用场景 | 跨模块通知、广播主题、低耦合消息 | 玩家对象行为、明确接口、围绕玩家状态的 RPC |
| 生命周期 | 监听者自行监听和解绑 | 跟随 PlayerScriptModule 实例 |

当业务只需要同端解耦时，继续使用 UserDefined Message；监听引擎事件时使用 GMP。不要为了统一形式把所有消息都迁移到 RemoteMessage。

## 6. 使用约束

- 客户端只能调用 `SendServerMessage` / `Handle:SendServer`。
- 服务器只能调用 `SendAllClientMessage`、`SendClientMessage` 及对应 Handle 方法。
- 监听回调必须按 Owner、服务器 `PlayerKey`、payload 的顺序理解参数。
- 定向发送的目标 `PlayerKey` 不会自动进入客户端 payload。
- 网络参数应使用 RPC 支持传输的数据类型，避免传递仅本端有效的 Lua 对象或 UObject。
- 消息名建议使用稳定的命名空间，如 `Lobby.Ready.Set`，并集中定义以避免拼写分叉。
- 模块销毁时成对解绑；监听与解绑必须复用相同的 Message、Callback、Owner。
