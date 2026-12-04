---
source_type: knowledge
module: ugc-lua
title: UGC Lua RAF Framework 知识总览
meta:
 source_path: 内置文档 ./README.md（源仓库 SKILL.md 未随包提供）
 aligned_to: "RAF @ "
---

# UGC Lua RAF Framework 知识总览
> 对齐 RAF @ 

> 本文档集由原 `../../../skills/raf-framework` 迁移整理而来，定位为普通知识库专题，不再作为 Agent Skill 承载。
>
> RAF（Real Abstraction Framework）是 UGC 引擎的 Lua 业务框架。本文档集覆盖框架核心用法，不含 UGCAPI 业务系统。

## 适用范围

- RAF ScriptModule / DataModule 注册与生命周期
- RAF RPC / RemoteMessage / GMP 监听关系
- RAF MVVM / UI 管理器 / Delegate / Async 用法

## 非适用范围

- 非 RAF 的 UGCAPI 业务系统
- 普通 Lua 语法教程
- 编辑器侧资源、配置、玩法系统文档

## 铁律（违反必错）

- **UGC* 全局库不要 require**：`UGCScriptModuleManager` / `UGCDataModuleManager` / `UGCUIManagerSystem`（MVVM 工厂入口， 起自 `UGCMVVMFramework.lua` 迁入，旧名仍存在但已废弃）/ `UGCAsyncUtility` / `UGCDelegateUtility` / `UGCGenericMessageSystem` 等由引擎自动暴露为全局。手动 `UGCRequire("ugc.UGCAPI.*")` 会拿到 boolean `true`，调用报错。只有项目自己的 `Script.*` 才 require。
- **C2S/S2C 调用端不传 PC**：`psm:C2S_Reli_X("Module.Name", ...业务参数)`。PC 由 RAF 从 `self` 自动反查。传 PC 会落入 ModuleName 槽 → RPC 静默丢弃。
- **PlayerScriptModule 需双端注册**：客户端注册只为 RPC 元表就位，业务逻辑用 `isServer()` guard。
- **`GetAvailableRPCs()` 必须声明**：否则 RPC 包到达 DS 被丢弃。
- **DataModule 是纯数据载体**：只声明字段 + `GetReplicatedProperties`；RAF 不调用任何生命周期方法，不调 `OnRep_*`。变更监听用 `GetDataModifiedDelegate`。
- **只有 4 个 ScriptModule 生命周期 hook 生效**：`Initialize` / `PostInitialize` / `PreFinalize` / `Finalize`。`PlayerEnter`/`PlayerLost`/`PlayerReconnected` 等声明了也不会被调用；玩家进出**统一用 GMP 消息监听**（`UGC.Player.PlayerEnter`/`PlayerExit`/`PlayerLost`/`PlayerReconnect`，引擎广播，用 `ListenGlobalMessage`）。全局模块 Initialize 顺序不确定（哈希序非注册序），跨模块依赖用 PostInitialize + 订阅/轮询。复制数据在 Initialize 时未必就绪。
- **跨玩家可见性靠 Server 扇出**：`GetReplicatedClients` 当前无效；PlayerDataModule 只 Owner 可见，Global DataModule 全客户端可见。
- **客户端 UI 优先用 UI 管理器**：`UGCUIManagerSystem` 托管 Widget 生命周期 + ViewModel 引用计数。新项目用它注册/Open/Close，不要手写 UIModule 逐个管理 Widget 的 lazy 构造/AddToViewport/Destroy。View 里用 `GetViewModel(VMKey, self)` 拉 VM（必须传 self 建立引用计数）。⚠️ 托管机制（RegisterUI/Open/GetViewModel 等）的当前验证范围以 `ui-manager.md` 为准（mvvm.md §8 注明自动托管尚未完成验证，两处口径待实测统一）。

## 文档导航（按需加载）

| 主题 | 文件 |
|---|---|
| 模块类型与注册（ScriptModule×3 / DataModule×2 / Bootstrap） | [./module-registration.md](./module-registration.md) |
| ScriptModule 生命周期（DS/Client 时序 / 4 个生效 hook / 数据就绪时机） | [./scriptmodule-lifecycle.md](./scriptmodule-lifecycle.md) |
| DataModule 写法（字段声明 / 复制 / 变更监听 / 写入语义） | [./datamodule.md](./datamodule.md) |
| MVVM（ViewModel / View / ItemView / Collection） | [./mvvm.md](./mvvm.md) |
| UI 管理器（托管 UI 生命周期 / 分层 / 互斥组 / VM 引用计数） | [./ui-manager.md](./ui-manager.md) |
| Delegate（CommonDelegate / 底层 Delegate / replay / UE 转换） | [./delegate.md](./delegate.md) |
| 异步（AsyncDefine/Run/Await/WaitFor/AwaitAll/Any/IfThen） | [./async.md](./async.md) |
| 跨端消息（RemoteMessage vs PSM RPC） | [./remote-message.md](./remote-message.md) |
| 注意事项速查 | [./pitfalls.md](./pitfalls.md) |

## 端到端数据流

```
[Client] 用户点击 → VM Command → PSMUtil.call → psm:C2S_Reli_X(ModName, ...args)
  ↓ (网络 RPC)
[Server] PlayerScriptModule:C2S_Reli_X(PlayerKey, ...args)
  → 校验 → 写 DataModule 字段
  ↓ (RAF 自动复制)
[Client] DataModule 字段变更 → ViewModel Property 自动更新（SetDataSource 绑定）
  → View BindProperty 自动刷新 UI
```

> 调用端不传 PC（RAF 从 self 反查）；接收端首参是 RAF 注入的 PlayerKey。发送第二参是 ModuleName，接收第二参是 PlayerKey——含义不同。
