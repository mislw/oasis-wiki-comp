---
source_type: knowledge
module: ugc-lua/raf-framework
title: 注意事项速查
source_path: 内置文档 ./pitfalls.md（源仓库 references 未随包提供）
---
# 注意事项速查

| 事项 | 说明 |
|---|---|
| UGC* 库用全局，不 require | `UGCScriptModuleManager`、`UGCDataModuleManager`、`UGCUIManagerSystem` 等由引擎注入；只 require 项目自己的 `Script.*` |
| Bootstrap 路径由编辑器配置 | “通用玩法设置”的 RAF 配置中，ServerMain 填 `Script.Bootstrap.ServerMain`，ClientMain 填 `Script.Bootstrap.ClientMain`，不带 `.lua` |
| Bootstrap 模式判断用 `UGCSubModeID` | `ServerMain` / `ClientMain` 阶段 `UGCMultiMode.GetModeID()` 不可用；`UGCSubModeID` 在 Bootstrap 后会被清除，不要在模块生命周期里读取 |
| PlayerScriptModule 是否双端注册取决于 RPC | 使用 C2S/S2C 时必须双端同名注册；没有 RPC 的纯服务端或纯客户端模块可以单端注册 |
| `GetAvailableRPCs` 只为 RPC 声明 | 使用 RPC 时必须列出允许的方法；无 RPC 的 PlayerScriptModule 不需要为了形式实现该方法 |
| RPC 前缀命名 | 可靠调用用 `C2S_` / `S2C_`；不可靠调用用完整的 `Unreliable`；多播用 `S2C_Multicast_` 或 `S2C_Unreliable_Multicast_` |
| C2S/S2C 调用端不传 PlayerController | 通过本地 PlayerScriptModule 实例直接调用 RPC 方法；PlayerController 由 RAF 解析 |
| DataModule 没有生命周期 | DataModule 是纯数据载体，只声明字段和 `GetReplicatedProperties`；RAF 不调用 `Initialize` 等 Hook |
| DataModule 变更不用 `OnRep_*` | 使用 `UGCDataModuleManager.GetDataModifiedDelegate` 订阅字段变化 |
| DataModule Path 区分键类型 | 普通段按 string 解析，`[数字]` 按 number 解析；`Players.1.Name` 与 `Players.[1].Name` 指向不同数据 |
| 复制数据在 `Initialize` 时未必就绪 | 客户端 PlayerScriptModule 初始化可能早于初始复制值；在 `PostInitialize` 订阅或异步等待 |
| 跨玩家可见性由服务器扇出 | `GetReplicatedClients` 当前不作为有效契约；PlayerDataModule 只对 Owner 可见，Global DataModule 对所有客户端可见 |
| 同帧多次写同一复制字段 | 本地 Delegate 对每次不同值的写入同步触发；网络复制可能只体现最终值 |
| 嵌套表写入 | 局部字段写入与整字段重赋值都会触发 RAF 变更通知；嵌套绑定统一遵循 DataModule Path 的 string/number 键规则 |
| ScriptModule 只有 4 个生命周期 Hook | `Initialize` / `PostInitialize` / `PreFinalize` / `Finalize`；玩家事件 Hook 不会被调用 |
| `Update` 不是第 5 个 Hook | 它是开启后由 ScriptModule 生命周期托管的逐帧回调，放在生命周期章节理解 |
| 玩家事件继续使用 GMP | `UGC.Player.PlayerEnter` / `PlayerExit` / `PlayerLost` / `PlayerReconnect` 是原有引擎广播，不是 RemoteMessage |
| 全局模块初始化顺序不确定 | 不依赖注册先后；跨模块依赖放到 `PostInitialize` 并进行就绪检查 |
| Client `PreFinalize` 不可靠 | 客户端必要清理放在 `Finalize`；服务器 `PreFinalize` 正常使用 |
| UGCCommonDelegate 有三种模式 | 创建时传 `EUGCCommonDelegateType.Normal` / `Sticky` / `Latched`，不要继续使用布尔 replay 参数或旧重置接口 |
| UGCCommonDelegate Add 去重 | 同一 Callback 函数引用重复添加会被跳过，即使 Owner 不同也不会新增；确需重复绑定时使用底层 LuaDelegate 并自行管理 |
| Delegate Owner 会作为首参注入 | 方法回调可自然用 `self` 接收；闭包同时传 Owner 时要注意参数位置 |
| `ToUEDelegate` 返回桥接对象不建议主动销毁 | 桥接 UEDelegate 随 UGCCommonDelegate GC 或绑定 UObject 销毁；不要对返回值调用主动销毁流程 |
| 直接创建的 UEDelegate 需要成对销毁 | 只有通过 `UGCDelegateUtility.CreateUEDelegate` 直接创建的 UEDelegate 才由调用者使用 `DestroyUEDelegate` 管理 |
| Async 是 PromiseFuture 上层封装 | `UGCPromiseFuture` 可通过 Prerequisite 编排；复杂任务优先 `AsyncDefine` + `Await` |
| AsyncFunction 返回 UGCPromiseFuture | 可继续调用 `Then` / `Else` / `Cancel`，也可传给要求 PromiseFuture 的 API |
| 未驱动 PF 必须启动或被等待 | 顶层任务交给 `UGCAsyncUtility.AsyncRun`；子任务由外层 Async 的 `Await` 驱动 |
| `Watched` 必须是有效 UObject | 不要把普通 Lua table 作为 `AsyncRun` / 轮询 API 的 `Opts.Watched` |
| `WaitFor` 与 `AsyncRun` 超时范围不同 | 前者限制单个等待点，后者限制整个任务，可同时使用 |
| `Await` 取消会抛错 | 需要分支处理时用 `AwaitSafe` / `WaitForSafe` |
| `AsyncSleep(0)` 表示让出一帧 | 正数表示暂停对应秒数 |
| DataSource 是单向桥梁 | DataModule 变化会更新 ViewModel Property；直接修改 Property 会刷新 UI，但不会反向写回 DataModule |
| `SetComputeFunc` 不接收 DataSources | DataModule 来源统一用 `SetDataSource` 绑定到普通 Property；计算属性只读取 Property，并由 RAF 自动收集依赖 |
| 计算属性的条件分支会漏收依赖 | 依赖由 `ComputeFunc` 首次执行时实际读取的 Property 确定；在 `if`、短路表达式或提前返回前，先读取所有可能依赖到局部变量 |
| ViewModel 当前由 ClientScriptModule 托管 | 创建后保存到客户端模块，在 `Finalize` 调用 `Destroy()` |
| View 销毁时调用 `CleanUp()` | 解除 Property、Command、Collection 绑定；它不负责销毁共享 ViewModel |
| UGCUIManagerSystem 当前只使用已验证入口 | `NewViewModel` / `NewView` / `NewItemView` / `NewCollectionBinder` / `RegisterWidgetUpdater` / `RegisterConverter` |
| 自定义 CollectionBinder 传原型 | 将 `NewCollectionBinder()` 返回的原型作为 `BindCollection` 第四个参数传入，不要手工 `New` / `Bind`；控件事件在 `OnDestroy()` 中解绑 |
| Converter 不再注册 table | 使用 `UGCUIManagerSystem.RegisterConverter(Name, ConverterFunction)` 直接注册函数；不要传 `{ Convert = Function }` |
| 不预设 UIManager 自动托管 API | UI / ViewModel 自动托管尚未完成验证；暂不使用 `RegisterUI` / `Open` / `RegisterViewModel` / `GetViewModel` 等方案 |
| RemoteMessage 无需预注册 | 使用 `UGCGenericMessageSystem` 按非空消息名直接收发 |
| RemoteMessage 服务端回调含发送者 | 不传 Owner 时首参为 `PlayerKey`；传 Owner 时 Owner 先注入，方法体中 `self` 后是 `PlayerKey` |
| RemoteMessage 定向目标不进入 payload | `SendClientMessage` 的目标 PlayerKey 只用于路由；客户端需要时须显式随消息发送 |
| RemoteMessage 监听与解绑必须完全匹配 | Message、Callback、Owner 三者保持相同；匿名闭包需保存后再解绑 |
| GMP / UserDefined / RemoteMessage 不混用 | GMP 监听引擎事件，UserDefined 用于同端 Lua 广播，RemoteMessage 用于 RAF 跨端通信 |
