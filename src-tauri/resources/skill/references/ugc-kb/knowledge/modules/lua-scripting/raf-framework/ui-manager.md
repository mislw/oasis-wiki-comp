---
source_type: knowledge
module: ugc-lua/raf-framework
title: UGCUIManagerSystem：UI 能力的统一入口
source_path: 内置文档 ./ui-manager.md（源仓库 references 未随包提供）
---
# UGCUIManagerSystem：UI 能力的统一入口

`UGCUIManagerSystem` 是 RAF 面向 UI 能力的上层全局库，不等同于 MVVM。它由引擎直接暴露，不需要 `require`。

当前已验证并纳入开发契约的接口主要是 MVVM 原型工厂和绑定扩展入口。MVVM 的对象关系、生命周期、绑定机制、预设类型与示例统一维护在 [MVVM：按对象与功能点使用](mvvm.md)，本章只说明 UGCUIManagerSystem 的入口职责与当前边界。

## 当前已验证的 MVVM 接口

| API | 用途 |
|---|---|
| `UGCUIManagerSystem.NewViewModel()` | 创建 `UGCViewModel` 原型 |
| `UGCUIManagerSystem.NewView()` | 创建 `UGCView` 原型 |
| `UGCUIManagerSystem.NewItemView()` | 创建 `UGCItemView` 原型 |
| `UGCUIManagerSystem.NewCollectionBinder()` | 创建 `UGCMVVMCollectionBinder` 原型 |
| `UGCUIManagerSystem.RegisterWidgetUpdater(BindType, UpdaterFunc)` | 注册自定义 WidgetUpdater |
| `UGCUIManagerSystem.RegisterConverter(Name, ConverterFunc)` | 注册自定义 Converter |

这些接口只负责创建或扩展 MVVM 对象，不负责把 Widget 加入视口，也不自动保存 `UGCViewModel` 实例。

## 当前生命周期边界

现阶段由项目已有 UI 流程管理 Widget，由 `ClientScriptModule` 创建、提供并在 `Finalize` 中销毁共享 `UGCViewModel`。View、ItemView、CollectionBinder 等对象的具体清理责任见 [MVVM 章节](mvvm.md)。

UGCUIManagerSystem 的 UI 打开、关闭、分层、缓存，以及 UI / UGCViewModel 自动托管机制尚未完成验证，不能作为当前开发契约。

## 未来扩展边界

UGCUIManagerSystem 未来还会加入 MVVM 之外的 UI 管理接口。正式验证前，不要预设 `RegisterUI`、`Open`、`Close`、`RegisterViewModel`、`GetViewModel`、`Cleanup` 等托管式 API 或生命周期行为；后续应将新接口继续补充在本章，而 MVVM 内部机制仍集中维护在独立 MVVM 章节。
