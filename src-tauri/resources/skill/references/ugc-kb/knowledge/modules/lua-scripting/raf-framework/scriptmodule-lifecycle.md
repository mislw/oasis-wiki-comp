---
source_type: knowledge
module: ugc-lua/raf-framework
title: ScriptModule 生命周期
source_path: 内置文档 ./scriptmodule-lifecycle.md（源仓库 references 未随包提供）
---
# ScriptModule 生命周期

RAF ScriptModule 从注册到销毁的生命周期契约，覆盖 DS（服务端）与 Client 两端的触发时机、调用顺序、隔离性与数据就绪时机。

> 只有 **4 个生命周期方法真正被 RAF 调用**：`Initialize` / `PostInitialize` / `PreFinalize` / `Finalize`。其余听起来像生命周期的方法（见 §7）**声明了也不会被调用**。

---

## 1. 四个生效的生命周期 hook

每种 ScriptModule 可实现下列方法，RAF 在对应时机调用：

| Hook | 时机语义 | 典型用途 |
|---|---|---|
| `Initialize` | 模块注册后第一波调用。此时其他模块可能尚未 Initialize，复制数据可能未就绪 | 初始化自身状态、获取自己的 DataModule 引用 |
| `PostInitialize` | 所有模块 Initialize 之后、对局开始时 | 跨模块订阅、启动依赖数据的逻辑、开始 Update |
| `PreFinalize` | 对局结束/玩家离开，销毁前 | 解绑订阅、停止定时器 |
| `Finalize` | 最终销毁 | 释放资源、清空引用 |

此外可选实现 `Update`（每帧回调），详见 §5。

---

## 2. DS（服务端）生命周期时序

```
[对局初始化]
 RAF 加载 ServerMain → 业务注册 ServerScriptModule / PlayerScriptModule 配置
 → 所有 ServerScriptModule:Initialize()     （模块间顺序不确定，见 §6）

[对局进入等待/开始]
 → 所有 ServerScriptModule:PostInitialize()    （启动 Update 定时器）

[每个玩家加入]（PostLogin）
 → 为该玩家创建 PlayerScriptModule 实例 + 注册 C2S_* RPC（服务端方向）
 → 该玩家的 PlayerScriptModule:Initialize()    （按注册顺序，见 §6）
 → 该玩家的 PlayerScriptModule:PostInitialize()

[每个玩家离开]
 → 该玩家 PlayerScriptModule:PreFinalize()
 → 该玩家 PlayerScriptModule:Finalize()
 → 注销该玩家的 PlayerScriptModule + DataModule

[对局结束]（GameMode EndPlay）
 → 所有 ServerScriptModule:PreFinalize()
 → 所有 ServerScriptModule:Finalize()
 → 清理 DataModule / RPC
```

> **PlayerScriptModule 是 per-player 实例**：每个玩家加入时独立实例化。per-player 状态必须存在实例（`self`）上，不能存模块类表。

---

## 3. Client 生命周期时序

```
[客户端启动]
 DS 下发 ClientMain 路径 → 客户端 RAF Bootstrap
 → RAF 加载 ClientMain → 业务注册 ClientScriptModule / PlayerScriptModule 配置
 → 所有 ClientScriptModule:Initialize()  （模块间顺序不确定）

[本地 PlayerController 网络就绪]（PC PostNetInit）
 → 为本地玩家创建 PlayerScriptModule 实例 + 注册 S2C_* RPC（客户端方向）
 → PlayerScriptModule:Initialize()

[本地 PC BeginPlay]
 → PlayerScriptModule:PostInitialize()

[GameState 开始复制]
 → 所有 ClientScriptModule:PostInitialize()  （启动 Update 定时器）

[客户端退出]
 → 所有 ClientScriptModule:Finalize()
 → 清理注册表
```

> **Client 端 `PreFinalize` 不可依赖**：客户端全局模块正常退出路径只保证 `Finalize` 触发。清理逻辑放 `Finalize`，不要指望客户端全局模块的 `PreFinalize` 一定被调用。（服务端 ServerScriptModule 的 `PreFinalize` 正常触发。）

---

## 4. DS vs Client 模块矩阵

| 模块类型 | 注册端 | 业务运行端 | 说明 |
|---|---|---|---|
| ServerScriptModule | 仅 DS | DS | ServerMain 加载；客户端不加载 |
| ClientScriptModule | 仅 Client | Client | ClientMain 加载；客户端总控、ViewModel 生命周期与项目 UI 协调 |
| PlayerScriptModule | 按需单端；RPC 时双端 | 服务端通常为权威端 | 不使用 RPC 时可只在所需端注册；使用 C2S/S2C RPC 时 ServerMain 与 ClientMain 必须同名注册 |

> **只有 PlayerScriptModule** 提供 C2S/S2C RPC。使用 RPC 时发送端和接收端都必须注册同名 PlayerScriptModule；不使用 RPC 的单端玩家逻辑不需要为了形式一致而双端注册。

---

## 5. Update：生命周期托管的每帧回调

`Update` 不属于上述四个生命周期 Hook，而是由生命周期启停的可选运行期回调。ScriptModule 需要逐帧逻辑时可以实现 `Update`，并在注册配置里开启 `bEnableUpdate = true`：

```lua
-- 注册时开启
UGCScriptModuleManager.RegisterServerScriptModule({
  Name = "Battle.Shell",
  Path = "Script.Modules.Battle.Server.BattleShellServerModule",
  bEnableUpdate = true,
})
```

| 模块类型 | Update 签名 | 说明 |
|---|---|---|
| 全局模块（Server/Client） | `Update(dt)` | 单参数，每帧 delta seconds |
| PlayerScriptModule | `Update(dt, PlayerKey)` | 双参数，第二参为该玩家 PlayerKey |

```lua
function BattleShellServerModule:Update(dt)
  -- 每帧逻辑
end

function HeroSelectPlayerModule:Update(dt, PlayerKey)
  -- per-player 每帧逻辑
end
```

- **启停时机**：Update 定时器在 `PostInitialize` 后启动、`PreFinalize` 时停止。`Initialize` 阶段不调 Update。
- **默认每帧**：定时器间隔 0 = 每帧，`dt` = `WorldDeltaSeconds`（实际帧间隔）。
- **per-player 独立**：PlayerScriptModule 的 Update 每个玩家一个独立定时器，玩家离开（PreFinalize/Finalize）后该定时器停止。
- **开关检查**：即使 `Update` 方法存在，未设 `bEnableUpdate = true` 也不会被调用。

> Update 是每帧全量回调，重逻辑会拖帧。高频但可降频的任务优先用 `UGCAsyncUtility.AsyncIfThen` 轮询或业务定时器，只在确实需要每帧时用 Update。

---

## 6. 调用顺序与隔离性

**全局模块（Server/Client）调用顺序不确定**：RAF 遍历全局模块用哈希序，**不是注册顺序**。不要假设模块 A 的 Initialize 早于模块 B。跨模块依赖用 `PostInitialize` + 显式订阅，或轮询等待（`AsyncIfThen`）。

**PlayerScriptModule 调用顺序确定**：按注册顺序（`RegisterPlayerScriptModule` 的先后）遍历。

**pcall 隔离不对称**：
- **全局模块**的生命周期调用**有 pcall 隔离**——一个模块的 `Initialize` 报错不影响其他模块，错误被记录。
- **PlayerScriptModule 无 pcall 隔离**——某玩家模块的 `Initialize` 抛错会中止该玩家剩余 PlayerScriptModule 的初始化。PlayerScriptModule 生命周期方法内务必自己 `pcall` 保护有风险的逻辑。

---

## 7. 声明了但不会被调用的 hook（陷阱）

以下方法名看起来像生命周期，但 RAF **不会调用**它们——写了也是死代码：

- `PlayerEnter` / `PostPlayerEnter` / `PrePlayerExit` / `PlayerExit` / `PlayerLost` / `PlayerReconnected`
- `MainUIInitialize`
- 委托 `OnPlayerEnter` / `OnPlayerExit`（已废弃方案，从不 Broadcast）

> **玩家进出现在统一用 GMP 消息监听**：PlayerScriptModule 的 `Initialize`/`Finalize` 对应玩家加入/离开，但无法区分"掉线"与"真正退出"、"重连"等场景。框架在 `UGCGenericMessageSystem` 预注册了四个全局消息（引擎广播，服务器生效，首参 `PlayerKey`），用 `ListenGlobalMessage` 监听（不是 RemoteMessage）：
>
> | 事件 | 消息名 | 说明 |
> |---|---|---|
> | 玩家进入 | `UGC.Player.PlayerEnter` | 玩家进入游戏 |
> | 玩家退出 | `UGC.Player.PlayerExit` | 玩家真正退出游戏 |
> | 玩家掉线 | `UGC.Player.PlayerLost` | 玩家掉线（可能后续重连） |
> | 玩家重连 | `UGC.Player.PlayerReconnect` | 玩家重连进入游戏 |
>
> GMP 属于项目原有消息机制，以下仅保留玩家生命周期监听示例：
> ```lua
> UGCGenericMessageSystem.ListenGlobalMessage(WorldContextObject, "UGC.Player.PlayerEnter", Listener, function(PlayerKey)
>   -- 服务器回调，首参 PlayerKey
> end)
> ```
>
> 不要写 ScriptModule 的 `PlayerEnter`/`PlayerLost` 等 hook，也不要依赖已废弃的 Delegate 方案——统一用上述四个 GMP 消息。

---

## 8. 数据就绪时机（关键）

- **`GetPlayerScriptModule` / `GetLocalPlayerScriptModule` 在玩家模块创建前返回 nil**：DS 在玩家 PostLogin 后才有；Client 在本地 PC 网络就绪后才有。过早调用拿到 nil。
- **`GetLocalPlayerKey` / `GetLocalPlayerController` 在本地 PC 就绪前不可用**。
- **复制数据在 PlayerScriptModule `Initialize` 时不保证就绪**：客户端 `Initialize` 在 PC 网络就绪时触发，可能早于初始复制值送达。读复制字段用 `GetDataModifiedDelegate` 订阅（首次订阅会拿到初始值），或在 `PostInitialize` 之后读，**不要在 `Initialize` 里直接读复制字段**。
- 客户端等待数据就绪的推荐姿势（见 async 章节）：

```lua
function SomeClientModule:PostInitialize()
  UGCAsyncUtility.AsyncIfThen(
    function()
      local pk = UGCGameSystem.GetLocalPlayerKey()
      return pk ~= nil
        and UGCDataModuleManager.GetPlayerDataModule(pk, "Some.Data") ~= nil
    end,
    function() self:_onDataReady() end,
    { Interval = 0.5, Timeout = 60 }
  )
end
```

---

## 9. 注意事项速查

| 事项 | 说明 |
|---|---|
| 只有 4 个 hook 生效 | Initialize / PostInitialize / PreFinalize / Finalize；其余声明不调 |
| Update 需 bEnableUpdate 开启 | 全局 `Update(dt)` / Player `Update(dt, PlayerKey)`；PostInitialize 后启、PreFinalize 停，默认每帧；不开启不调 |
| 全局模块顺序不确定 | 哈希序非注册序；跨模块依赖用 PostInitialize + 订阅/轮询 |
| PlayerScriptModule 顺序确定 | 按注册顺序 |
| 全局模块有 pcall 隔离，Player 模块无 | Player 模块生命周期内自己 pcall 保护 |
| PlayerScriptModule 是 per-player 实例 | per-player 状态存 self，不存模块类表 |
| Client PreFinalize 不可依赖 | 客户端全局模块清理放 Finalize |
| 复制数据在 Initialize 时未必就绪 | 用 GetDataModifiedDelegate 或 PostInitialize 后读；别在 Initialize 直读复制字段 |
| GetLocalPlayer* 早期返回 nil | 本地 PC 就绪前不可用；用 AsyncIfThen 轮询等待 |
| PlayerEnter/PlayerLost 不生效 | 需要区分进入、退出、掉线和重连时使用项目原有 GMP 玩家消息 |
