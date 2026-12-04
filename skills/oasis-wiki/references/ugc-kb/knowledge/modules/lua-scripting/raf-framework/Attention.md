---
source_type: knowledge
module: ugc-lua/raf-framework
title: RAF Framework Skill
name: raf-framework
description: "Use when writing Lua business logic on the RAF (Real Abstraction Framework) for the UGC engine — Bootstrap, module registration and lifecycle, DataModule, UGCUIManagerSystem/MVVM, UGCCommonDelegate, Async/UGCPromiseFuture, and RemoteMessage. Load references on demand."
---

# RAF Framework Skill

> RAF（Real Abstraction Framework）是 UGC 引擎的 Lua 业务框架。本 Skill 覆盖框架核心用法，不含 UGCAPI 业务系统。

## 铁律（违反必错）

- **UGC* 全局库不要 require**：`UGCScriptModuleManager` / `UGCDataModuleManager` / `UGCUIManagerSystem` / `UGCAsyncUtility` / `UGCDelegateUtility` / `UGCGenericMessageSystem` 等由引擎自动暴露为全局。手动 `UGCRequire("ugc.UGCAPI.*")` 会拿到 boolean `true`。只有项目自己的 `Script.*` 才 require。
- **Bootstrap 路径必须配置到编辑器**：在“通用玩法设置”的 RAF 配置项中，ServerMain 填 `Script.Bootstrap.ServerMain`，ClientMain 填 `Script.Bootstrap.ClientMain`。使用模块路径格式，不带 `.lua`。
- **只有 RPC 场景要求 PlayerScriptModule 双端注册**：使用 C2S/S2C 时，ServerMain 与 ClientMain 必须以相同 Name 注册该 PlayerScriptModule。没有 RPC 的纯服务器或纯客户端 PlayerScriptModule 可以单端注册。
- **使用 RPC 时必须由 `GetAvailableRPCs()` 声明**：未列入白名单的 RPC 到达后不会分发。可靠 RPC 使用 `C2S_` / `S2C_`，不可靠 RPC 使用 `C2S_Unreliable_` / `S2C_Unreliable_`，多播使用 `S2C_Multicast_` / `S2C_Unreliable_Multicast_`。调用端不传 PlayerController；例如 `PlayerModule:C2S_SetReady("Lobby.Ready.Player", true)`，第一个参数是模块名。
- **DataModule 是纯数据载体**：只声明字段和 `GetReplicatedProperties`；RAF 不调用 DataModule 生命周期方法，也不调用 `OnRep_*`。变更监听使用 `UGCDataModuleManager.GetDataModifiedDelegate`。
- **DataModule Path 必须区分键类型**：普通段始终是 string 键，`[数字]` 才是 number 键。`Players.1.Name` 对应 `Players["1"].Name`，`Players.[1].Name` 对应 `Players[1].Name`；统一使用带点的标准格式。
- **只有 4 个 ScriptModule 生命周期 Hook 生效**：`Initialize` / `PostInitialize` / `PreFinalize` / `Finalize`。`Update` 是另行开启的生命周期托管逐帧回调，不是第 5 个 Hook。玩家进入、退出、掉线、重连使用项目原有 GMP 消息。
- **跨模块初始化不能依赖注册顺序**：全局模块的 `Initialize` 顺序不确定；依赖其他模块或复制数据时，在 `PostInitialize` 建立订阅或异步等待就绪。
- **跨玩家可见性由服务器扇出**：`GetReplicatedClients` 当前不作为有效定向复制契约；PlayerDataModule 只对 Owner 客户端可见，Global DataModule 对所有客户端可见。
- **MVVM 工厂统一使用 `UGCUIManagerSystem`**：使用 `NewViewModel` / `NewView` / `NewItemView` / `NewCollectionBinder` / `RegisterWidgetUpdater` / `RegisterConverter`。旧 `UGCMVVMFramework` 不再使用。
- **`BindCommand` 直接传事件委托**：`UGCView:BindCommand` 与 `UGCItemView:BindCommand` 的第二个参数传 `ULuaMulticastDelegate` 或 `UGCCommonDelegate` 对象；控件事件使用对应成员，例如 `Button.OnClicked`。
- **自定义集合 Binder 传原型**：用 `NewCollectionBinder()` 创建原型，覆写集合变更 Hook，并作为 `BindCollection` 第四个参数传入。不要手工创建或启动实例；控件侧事件在 `OnDestroy()` 中解绑。
- **Converter 直接注册函数**：`UGCUIManagerSystem.RegisterConverter(Name, ConverterFunction)` 的第二个参数必须是函数，不再传 `{ Convert = Function }` table。`BindProperty` 可使用已注册名称，也可直接传内联函数。
- **DataSource 统一使用 `SetDataSource`**：`SetComputeFunc(PropertyName, ComputeFunction)` 只定义计算逻辑，不接收 DataSources。计算依赖 DataModule 时，先把来源字段绑定到普通 Property，再由计算属性读取这些 Property。
- **计算属性的依赖必须在首次执行中读取**：`ComputeFunc` 的依赖集合由首次执行实际读取的 Property 确定。存在条件分支、短路表达式或提前返回时，在分支前读取所有可能依赖到局部变量，避免分支未命中的 Property 无法触发重算。
- **当前 ViewModel 由 ClientScriptModule 管理**：`UGCUIManagerSystem` 的 UI / ViewModel 自动托管机制尚未完成验证。当前由项目既有 UI 机制管理 Widget，由 `ClientScriptModule` 创建、提供并在 `Finalize` 销毁共享 ViewModel。
- **UGCCommonDelegate 是 RAF 的通用委托术语**：通过 `UGCDelegateUtility.CreateCommonDelegate(Type)` 创建，Type 使用 `EUGCCommonDelegateType.Normal` / `Sticky` / `Latched`。与底层 LuaDelegate 和 UEDelegate 区分。
- **Async 是 UGCPromiseFuture 的上层封装**：PromiseFuture 可用 Prerequisite 自行编排；复杂流程优先使用 Async 提升可读性。AsyncFunction 调用后仍返回标准 `UGCPromiseFuture`，可继续使用 PF API 或传入要求 PromiseFuture 的接口。
- **RemoteMessage 是 RAF 新增的跨端消息机制**：通过 `UGCGenericMessageSystem` 使用。GMP 和 UserDefined Message 是原有同端机制，仅按场景保留使用。

## References 导航（按需加载）

| 主题 | 文件 |
|---|---|
| Bootstrap、模块类型与注册 | `references/module-registration.md` |
| ScriptModule 生命周期与 Update | `references/scriptmodule-lifecycle.md` |
| DataModule Path、声明、复制与变更监听 | `references/datamodule.md` |
| UGCUIManagerSystem 上层入口、当前接口与未来边界 | `references/ui-manager.md` |
| MVVM 对象、DataSource、绑定、集合与扩展机制 | `references/mvvm.md` |
| UGCCommonDelegate、LuaDelegate 与 UEDelegate | `references/delegate.md` |
| Async 与 UGCPromiseFuture 异步编排 | `references/async.md` |
| RemoteMessage 跨端消息 | `references/remote-message.md` |
| 注意事项速查 | `references/pitfalls.md` |

## 典型跨端数据流

```text
客户端 View Command
  → PlayerScriptModule RPC 或 RemoteMessage
  → 服务器校验并修改 DataModule
  → RAF 将复制字段同步到客户端
  → DataSource 更新 ViewModel Property
  → View Binding 刷新 Widget
```

选用 PlayerScriptModule RPC 时，双端注册同名模块并声明 `GetAvailableRPCs`；选用 RemoteMessage 时，按消息名监听并在 `Finalize` 成对解绑。
