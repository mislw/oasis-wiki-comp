---
source_type: knowledge
module: ugc-lua/raf-framework
title: MVVM：按对象与功能点使用
source_path: 内置文档 ./mvvm.md（源仓库 references 未随包提供）
---
# MVVM：按对象与功能点使用

RAF MVVM 将界面状态、用户操作和控件刷新拆分为 ViewModel、View、ItemView、MVVMCollection 与 CollectionBinder。`UGCUIManagerSystem` 是这些能力的全局入口，不需要 `require`；其上层职责和当前接口边界见 [UGCUIManagerSystem：UI 能力的统一入口](ui-manager.md)。

```text
DataModule ── SetDataSource ──> ViewModel Property ── BindProperty ──> Widget
用户操作 ── BindCommand ──> ViewModel Command ──> ScriptModule / RPC
MVVMCollection ── BindCollection ──> CollectionBinder ──> List Widget
```

DataSource 是连接 DataModule 与 ViewModel 的单向桥梁。业务也可以直接修改普通 Property 触发 UI 刷新；两种方式按数据归属选择。

## MVVM 架构组成

| 组成 | 职责 |
|---|---|
| `UGCUIManagerSystem` | MVVM 全局入口；创建各类原型并注册 WidgetUpdater、Converter |
| `UGCViewModel` | 保存可观察状态、用户操作和集合，并向 UGCView 发布绑定对象 |
| `UGCMVVMPropertyModifier` | 在 `UGCViewModel:OnInitialize` 中配置 DataSource 或计算函数 |
| `UGCMVVMProperty` | 表示可观察值；值变化时通知 UGCView 或其他监听者 |
| `UGCMVVMCommand` | 封装用户操作与执行条件 |
| `UGCMVVMCollection` | 表示可观察列表并派发结构变化通知 |
| `UGCView` | 将 UGCViewModel 的 Property、Command、Collection 绑定到 Widget |
| `UGCItemView` | 为可复用列表项绑定独立的 UGCViewModel |
| `UGCMVVMCollectionBinder` | 将 UGCMVVMCollection 变化适配到具体列表控件 |
| WidgetUpdater 机制（`EUGCViewBindType`） | 定义值如何写入 Widget |
| Converter 机制（预设枚举 `EUGCMVVMConverterType` / 自定义函数） | 在 WidgetUpdater 前转换展示值 |

## 1. UGCViewModel


ViewModel 是 UI 可观察状态与交互行为的组织中心。它把 DataModule 或本地业务状态整理成 View 可以绑定的 Property，把多个状态派生成计算属性，把用户操作封装为 Command，并用 MVVMCollection 表示可观察列表。View 只绑定 `Properties`、`Commands` 和 `Collections`，不需要知道数据复制与业务模块细节。

| 功能点 | 是什么 | 能做什么 |
|---|---|---|
| `UGCMVVMProperty` | UGCViewModel 对外发布的可观察值 | 保存 UI 状态，赋值后自动通知 UGCView |
| `UGCMVVMPropertyModifier:SetDataSource` | DataModule 到 UGCMVVMProperty 的单向连接 | 持续同步权威数据、复制数据和共享状态 |
| `UGCMVVMPropertyModifier:SetComputeFunc` | 由其他 UGCMVVMProperty 派生的计算属性配置 | 自动更新比例、状态文本和组合展示值 |
| `UGCMVVMCommand` / `UGCViewModel:CreateCommand` | UGCViewModel 对外发布的用户操作 | 将控件事件连接到业务方法、ScriptModule 或 RPC |
| `UGCMVVMCommand:SetCanExecute` | UGCMVVMCommand 的执行条件 | 阻止无效操作，并可自动同步 Widget Enabled |
| `UGCMVVMCollection` / `UGCViewModel:CreateCollection` | UGCViewModel 对外发布的可观察列表 | 通知列表增删改、排序和重置，也可连接 DataModule 数组 |
| `UGCViewModel` 生命周期管理 | UGCViewModel 实例的创建与销毁 | 由 ClientScriptModule 托管，并统一清理对象和订阅 |

`OnInitialize` 是声明入口：先声明 Property，再配置 DataSource 或计算属性，并创建 Command 与 Collection。共享 ViewModel 当前由 ClientScriptModule 创建、持有并销毁。

### 1.1 定义 UGCViewModel 原型

通过全局库 `UGCUIManagerSystem.NewViewModel()` 创建原型，在 `OnInitialize(PropertyModifier, ...)` 中声明状态：

```lua
local PlayerPanelViewModel = UGCUIManagerSystem.NewViewModel()

function PlayerPanelViewModel:OnInitialize(PropertyModifier, PlayerName)
  self.PlayerName = PlayerName or ""
  self.Health = 100
  self._bLoading = false
end

return PlayerPanelViewModel
```

`OnInitialize` 中非下划线字段会注册为 Property；下划线字段是普通私有状态，不参与 Property 通知。

### 1.2 创建 UGCViewModel 实例

调用原型的 `New(...)`，参数会传给 `OnInitialize`：

```lua
local ViewModel = PlayerPanelViewModel:New("Player 1")
```

ViewModel 对外提供三个只读对象表：

| 表 | 内容 |
|---|---|
| `ViewModel.Properties` | Property 对象，供 View 绑定或 API 配置 |
| `ViewModel.Commands` | Command 对象 |
| `ViewModel.Collections` | MVVMCollection 对象 |

业务读取和修改 Property 值时直接使用字段：

```lua
local CurrentHealth = ViewModel.Health
ViewModel.Health = 80
```

### 1.3 UGCMVVMProperty：声明和直接修改

Property 必须在 `OnInitialize` 中先声明：

```lua
function PlayerPanelViewModel:OnInitialize(PropertyModifier)
  self.StatusText = "未开始"
end

function PlayerPanelViewModel:SetStatus(Text)
  self.StatusText = Text
end
```

运行期赋值会通知所有绑定。UI 专属状态可以直接保存在 Property，不必额外创建 DataModule。

若需要直接操作 Property 对象，可通过只读表取得：

```lua
local StatusProperty = ViewModel.Properties.StatusText
StatusProperty:AddListener(OnStatusChanged)
StatusProperty:RemoveListener(OnStatusChanged)
```

监听回调签名为 `function(NewValue, OldValue)`。通常 View 使用 `BindProperty` 即可，不需要业务手动监听。

### 1.4 UGCMVVMPropertyModifier：SetDataSource

`PropertyModifier:SetDataSource(PropertyName, DataModuleOrName, Path)` 将 DataModule 字段单向同步到已经声明的 Property：

```lua
function PlayerPanelViewModel:OnInitialize(PropertyModifier)
  self.Health = 0

  PropertyModifier:SetDataSource(
    "Health",
    "Battle.PlayerData",
    "Health"
  )
end
```

`DataModuleOrName` 可以是注册名，也可以是由 `UGCDataModuleManager` 获得的 DataModule 实例：

```lua
function PlayerPanelViewModel:OnInitialize(PropertyModifier, PlayerData)
  self.Gold = 0
  PropertyModifier:SetDataSource("Gold", PlayerData, "Gold")
end
```

嵌套路径遵循 DataModule Path 键类型规则：普通段是 string 键，`[数字]` 是 number 键。

```lua
PropertyModifier:SetDataSource(
  "FirstPlayerName",
  "Battle.PlayerData",
  "Players.[1].Name"
)
```

`Players.[1].Name` 对应 `Players[1].Name`；`Players.1.Name` 对应 `Players["1"].Name`。统一使用带点的标准格式。

DataSource 建立后会同步当前值，并继续监听后续变化。它不会把 Property 的直接赋值反向写回 DataModule；同一个 Property 应明确一种主要数据来源。

### 1.5 UGCMVVMPropertyModifier：SetComputeFunc

先声明目标 Property，再调用 `PropertyModifier:SetComputeFunc(PropertyName, ComputeFunction)`：

```lua
function PlayerPanelViewModel:OnInitialize(PropertyModifier)
  self.Health = 100
  self.MaxHealth = 100
  self.HealthRatio = 1

  local ViewModel = self
  PropertyModifier:SetComputeFunc("HealthRatio", function()
    local Health = ViewModel.Health
    local MaxHealth = ViewModel.MaxHealth
    return MaxHealth > 0 and Health / MaxHealth or 0
  end)
end
```

`SetComputeFunc` 只接收计算函数，不接收 DataSources。若数据来自 DataModule，先用 `SetDataSource` 绑定到普通 Property，再由计算属性读取这些 Property。

计算依赖由 ComputeFunc 首次执行时实际读取到的 Property 确定。存在 `if`、`and` / `or` 短路或提前返回时，应在分支前读取所有潜在依赖：

```lua
PropertyModifier:SetComputeFunc("StatusText", function()
  local bEnabled = ViewModel.bEnabled
  local DetailText = ViewModel.DetailText

  if bEnabled then
    return DetailText
  end
  return "未启用"
end)
```

如果把 `DetailText` 的读取放进 `if`，首次执行未进入该分支时，它不会成为依赖，后续变化也不会触发重算。`SetDataSource` 与 `SetComputeFunc` 对同一个 Property 互斥。

Collection 不属于 Property 依赖系统。需要随 Collection 变化的派生值，应在集合操作路径中同步修改一个普通 Property。

### 1.6 UGCMVVMCommand：通过 CreateCommand 声明

`ViewModel:CreateCommand(Name, ExecuteFunction)` 创建 Command。执行函数首参是所属 ViewModel：

```lua
function PlayerPanelViewModel:OnInitialize(PropertyModifier)
  self:CreateCommand("Refresh", function(Owner, RequestId)
    Owner._LastRequestId = RequestId
    Owner:RequestRefresh()
  end)
end
```

业务也可以直接执行 Command：

```lua
local bSuccess, Result = ViewModel.Commands.Refresh:Execute(1001)
```

通常 Command 由 View 的 `BindCommand` 触发。

### 1.7 UGCMVVMCommand：通过 SetCanExecute 控制执行

传 Property 时，Command 会监听其变化；View 绑定该 Command 后会自动同步 Widget Enabled：

```lua
function PlayerPanelViewModel:OnInitialize(PropertyModifier)
  self.bCanSubmit = true

  self:CreateCommand("Submit", function(Owner)
    Owner:Submit()
  end):SetCanExecute(self.Properties.bCanSubmit)
end
```

也可以传判断函数：

```lua
Command:SetCanExecute(function(Owner)
  return not Owner._bSubmitting
end)
```

Function 写法只会在 `CanExecute` 或 `Execute` 时检查，不会自动发出状态变化通知。需要按钮 Enabled 自动刷新时，优先使用 boolean Property。

### 1.8 UGCMVVMCollection：通过 CreateCollection 声明

`ViewModel:CreateCollection(Name)` 创建并注册 MVVMCollection：

```lua
function PlayerPanelViewModel:OnInitialize(PropertyModifier)
  self:CreateCollection("BuffItems")
end

local BuffItems = ViewModel.Collections.BuffItems
```

Collection 的增删改查、DataSource 和生命周期见“MVVMCollection”主题。

### 1.9 UGCViewModel 生命周期

共享 ViewModel 由 ClientScriptModule 管理：

```lua
function UIClientModule:PostInitialize()
  self.PlayerPanelVM = PlayerPanelViewModel:New()
end

function UIClientModule:GetPlayerPanelViewModel()
  return self.PlayerPanelVM
end

function UIClientModule:Finalize()
  if self.PlayerPanelVM then
    self.PlayerPanelVM:Destroy()
    self.PlayerPanelVM = nil
  end
end
```

若 ViewModel 依赖复制到客户端的 DataModule，先等待 DataModule 可用，再创建实例。`ViewModel:Destroy()` 会清理其 Property、Command 和 Collection；项目可实现 `ViewModel:OnDestroy()` 清理自身资源。

## 2. UGCView

View 负责取得 ViewModel，并把 Property、Command 和 Collection 绑定到 Widget。View 不持有权威业务状态，也不销毁共享 ViewModel。

### 2.1 定义 UGCView 原型

```lua
local PlayerPanelView = UGCUIManagerSystem.NewView()

function PlayerPanelView:Construct()
  local Module = UGCScriptModuleManager.GetScriptModule("Battle.UI.Client")
  local ViewModel = Module and Module:GetPlayerPanelViewModel()
  if ViewModel then
    self:SetupViewModel(ViewModel)
  end
end

function PlayerPanelView:Destruct()
  self:CleanUp()
end

return PlayerPanelView
```

### 2.2 UGCView:SetupViewModel / GetViewModel

`SetupViewModel(ViewModel)` 建立 View 与 ViewModel 的关系，并提供三个绑定入口：

```lua
self:SetupViewModel(ViewModel)

local CurrentViewModel = self:GetViewModel()
local HealthProperty = self.VMProperties.Health
local RefreshCommand = self.VMCommands.Refresh
local BuffItems = self.VMCollections.BuffItems
```

调用 `BindProperty`、`BindCommand` 或 `BindCollection` 前必须先执行 `SetupViewModel`。

### 2.3 UGCView:BindProperty：绑定 UGCMVVMProperty

最小写法：

```lua
self:BindProperty(
  self.Text_Health,
  self.VMProperties.Health,
  EUGCViewBindType.Text
)
```

常用内置 BindType：`Text`、`Visibility`、`Enabled`、`Color`、`Image`、`Progress`、`CheckBox`、`Slider`、`Switcher`。

第四个参数可以传已注册 Converter 名称：

```lua
self:BindProperty(
  self.Text_Gold,
  self.VMProperties.Gold,
  EUGCViewBindType.Text,
  "GoldText"
)
```

也可以直接传内联函数：

```lua
self:BindProperty(
  self.Text_Gold,
  self.VMProperties.Gold,
  EUGCViewBindType.Text,
  function(Value)
    return tostring(Value) .. " G"
  end
)
```

绑定建立后会立即推送当前值，Property 后续变化时继续刷新 Widget。

### 2.4 UGCView:BindCommand：绑定控件事件

`BindCommand(Widget, EventDelegate, Handler)` 的第二个参数直接接收事件委托对象：控件事件使用对应的 `ULuaMulticastDelegate`，业务事件也可以使用 `UGCCommonDelegate`。

推荐传 ViewModel Command：

```lua
self:BindCommand(
  self.Button_Refresh,
  self.Button_Refresh.OnClicked,
  self.VMCommands.Refresh
)
```

也可以传 View 方法名：

```lua
function PlayerPanelView:OnCloseClicked()
  self:SetVisibility(ESlateVisibility.Collapsed)
end

self:BindCommand(self.Button_Close, self.Button_Close.OnClicked, "OnCloseClicked")
```

或直接传函数：

```lua
self:BindCommand(self.Button_Close, self.Button_Close.OnClicked, function(View)
  View:SetVisibility(ESlateVisibility.Collapsed)
end)
```

三种写法是替代关系。绑定 Command 对象时，若 Command 的 `SetCanExecute` 使用 Property，View 会自动同步 Widget Enabled。

### 2.5 UGCView:BindCollection：绑定 UGCMVVMCollection

使用默认 ReuseList Binder：

```lua
self:BindCollection(
  self.List_Buffs,
  self.VMCollections.BuffItems
)
```

默认情况下，列表项 Widget 需要支持 `SetupWithViewModel(Item)`。也可以传 Item 设置函数：

```lua
self:BindCollection(
  self.List_Buffs,
  self.VMCollections.BuffItems,
  function(ItemWidget, ItemViewModel, Index)
    ItemWidget:SetupWithViewModel(ItemViewModel)
  end
)
```

使用自定义 Binder 时，把 Binder 原型作为第四个参数传入：

```lua
self:BindCollection(
  self.CustomList,
  self.VMCollections.BuffItems,
  nil,
  CustomListBinder
)
```

`BindCollection` 返回 Binder 实例，但实例默认由 View 持有并在 `CleanUp()` 中销毁。

### 2.6 UGCView:SetupBindings：批量绑定 UGCMVVMProperty

```lua
self:SetupBindings({
  {
    Widget = self.Text_Name,
    Property = self.VMProperties.PlayerName,
    BindType = EUGCViewBindType.Text,
  },
  {
    Widget = self.Progress_Health,
    Property = self.VMProperties.HealthRatio,
    BindType = EUGCViewBindType.Progress,
  },
})
```

每项支持 `Widget`、`Property`、`BindType` 和可选 `Converter`。此接口只批量处理 Property 绑定。

### 2.7 UGCView:CleanUp：解除绑定

Widget 销毁时调用：

```lua
function PlayerPanelView:Destruct()
  self:CleanUp()
end
```

`CleanUp()` 会解除 Property、Command 和 Collection 绑定并销毁 Binder，不会销毁共享 ViewModel。

## 3. UGCItemView

ItemView 用于列表项 Widget。它支持在复用时切换 Item ViewModel，并自动清理上一条数据的绑定。

### 3.1 定义 UGCItemView

```lua
local BuffItemView = UGCUIManagerSystem.NewItemView()

function BuffItemView:OnSetup()
  self:BindProperty(
    self.Text_Name,
    self.VMProperties.Name,
    EUGCViewBindType.Text
  )
end

return BuffItemView
```

### 3.2 UGCItemView:SetupWithViewModel / GetViewModel

CollectionBinder 通常负责调用：

```lua
ItemWidget:SetupWithViewModel(ItemViewModel)
```

切换到新的 Item ViewModel 时，ItemView 会先清理旧绑定，再调用 `OnSetup()`。在 ItemView 内可取得当前实例：

```lua
local ItemViewModel = self:GetViewModel()
```

### 3.3 UGCItemView:BindProperty / BindCommand

ItemView 的两个绑定 API 与普通 View 用法相同。`BindCommand` 的第二个参数同样直接传事件委托对象：

```lua
self:BindProperty(
  self.Text_Count,
  self.VMProperties.Count,
  EUGCViewBindType.Text,
  EUGCMVVMConverterType.NumberToString
)

self:BindCommand(
  self.Button_Select,
  self.Button_Select.OnClicked,
  self.VMCommands.Select
)
```

Property 和 Command 必须属于当前通过 `SetupWithViewModel` 设置的 Item ViewModel。

### 3.4 UGCItemView:Destruct / OnDestruct

列表项销毁时调用 `Destruct()` 清理绑定。项目有额外清理逻辑时实现 `OnDestruct()`：

```lua
function BuffItemView:OnDestruct()
  self._CachedData = nil
end
```

不要绕过 ItemView 的 `Destruct()`，否则 Property 和 Command 监听会残留。

## 4. UGCMVVMCollection

MVVMCollection 是可观察列表。它保存 Item，发送结构变更通知，并可连接 DataModule 数组字段。

### 4.1 创建与访问 UGCMVVMCollection

```lua
function PlayerPanelViewModel:OnInitialize(PropertyModifier)
  self:CreateCollection("BuffItems")
end

local Collection = ViewModel.Collections.BuffItems
```

### 4.2 UGCMVVMCollection：添加、插入、替换和删除

```lua
Collection:Add(ItemViewModel)
Collection:AddRange({ ItemA, ItemB })
Collection:Insert(1, ItemViewModel)
Collection:Set(1, NewItemViewModel)
Collection:Remove(ItemViewModel)
Collection:RemoveAt(1)
Collection:Clear()
Collection:Sort(function(Left, Right)
  return Left.SortIndex < Right.SortIndex
end)
```

所有索引都是 Lua 1-based。

### 4.3 查询 UGCMVVMCollection

```lua
local First = Collection:Get(1)
local Count = Collection:Count()
local Items = Collection:GetItems()

local Found, Index = Collection:Find(function(Item)
  return Item.Id == TargetId
end)

local EnabledItems = Collection:Filter(function(Item)
  return Item.bEnabled
end)
```

`GetItems()` 返回集合内部数组引用，只读使用，不要直接修改；增删改必须调用 Collection API，才能发出通知并执行生命周期逻辑。

### 4.4 UGCMVVMCollection:AddListener / RemoveListener

```lua
local function OnCollectionChanged(ChangeInfo)
  print(ChangeInfo.Action, ChangeInfo.Index)
end

Collection:AddListener(OnCollectionChanged)
Collection:RemoveListener(OnCollectionChanged)
```

`ChangeInfo.Action` 可能是 `Add`、`BatchAdd`、`Insert`、`Remove`、`Replace`、`Reset` 或 `Sort`；其余字段按动作提供 `Items`、`Index`、`OldItems`、`Count`。

### 4.5 UGCMVVMCollection:SetDataSource

```lua
local Collection = self:CreateCollection("HeroItems")
Collection:SetDataSource(
  "Lobby.Data",
  "Groups.[1].Heroes",
  function(RawHero)
    return HeroItemViewModel:New(RawHero)
  end
)
```

`ItemFactory` 可省略；提供时，它把 DataModule 中的每条原始数据转换为 Collection Item。Path 使用相同的 string/number 键规则。

DataSource 建立时会同步当前数组，后续源数组变化时重建 Collection。建立 PlayerDataModule 数据源前，先确保本地玩家与 DataModule 已就绪。

### 4.6 UGCMVVMCollection:SetAutoDestroyItems / Destroy

Collection 独占 Item ViewModel 时启用自动销毁：

```lua
local Collection = self:CreateCollection("HeroItems")
Collection:SetAutoDestroyItems(true)
```

启用后，移除、替换、清空或销毁 Collection 时，会对被移出的 Item 调用 `Destroy()`。Item 被多个集合或系统共享时不要启用，应由明确拥有者管理。

ViewModel 拥有的 Collection 会在 `ViewModel:Destroy()` 中统一销毁，通常不需要业务重复调用 `Collection:Destroy()`。

## 5. UGCMVVMCollectionBinder

CollectionBinder 将 Collection 变化适配到具体列表控件。`BindCollection` 默认使用 ReuseList Binder；其他控件或刷新策略可使用自定义 Binder。

### 5.1 创建 UGCMVVMCollectionBinder 原型

```lua
local CustomListBinder = UGCUIManagerSystem.NewCollectionBinder()
```

传给 `BindCollection` 的是该原型，不是手工创建的实例。不要自行调用 `New` 或 `Bind`。

### 5.2 UGCMVVMCollectionBinder：可覆写 Hook

| Hook | 调用时机 |
|---|---|
| `OnBind()` | Binder 开始工作时；绑定控件侧事件 |
| `OnDestroy()` | Binder 销毁时；解除控件侧事件和资源 |
| `OnItemsAdded(ChangeInfo)` | Collection `Add` / `AddRange` 后 |
| `OnItemInserted(ChangeInfo)` | Collection `Insert` 后 |
| `OnItemsRemoved(ChangeInfo)` | Collection `Remove` / `RemoveAt` 后 |
| `OnItemReplaced(ChangeInfo)` | Collection `Set` 后 |
| `OnReset()` | 初次绑定，以及 Collection `Clear` / `Sort` 后 |

Hook 中可使用 `self.ListWidget`、`self.Collection` 和可选的 `self.ItemSetupFunc`。

```lua
function CustomListBinder:OnItemsAdded(ChangeInfo)
  print(ChangeInfo.Action, ChangeInfo.Index, ChangeInfo.Count)
  self:Reload()
end
```

### 5.3 最小自定义 UGCMVVMCollectionBinder

下面假设自定义控件提供 `Reload(Count)`：

```lua
local CustomListBinder = UGCUIManagerSystem.NewCollectionBinder()

function CustomListBinder:Reload()
  self.ListWidget:Reload(self.Collection:Count())
end

function CustomListBinder:OnItemsAdded(ChangeInfo)
  self:Reload()
end

function CustomListBinder:OnItemInserted(ChangeInfo)
  self:Reload()
end

function CustomListBinder:OnItemsRemoved(ChangeInfo)
  self:Reload()
end

function CustomListBinder:OnItemReplaced(ChangeInfo)
  self:Reload()
end

function CustomListBinder:OnReset()
  self:Reload()
end

return CustomListBinder
```

需要监听控件事件时，在 `OnBind()` 添加，在 `OnDestroy()` 成对移除：

```lua
function CustomListBinder:OnUpdateItem(ItemWidget, ZeroBasedIndex)
  local Index = ZeroBasedIndex + 1
  local Item = self.Collection:Get(Index)
  if not Item then
    return
  end

  if self.ItemSetupFunc then
    self.ItemSetupFunc(ItemWidget, Item, Index)
  else
    ItemWidget:SetupWithViewModel(Item)
  end
end

function CustomListBinder:OnBind()
  self.ListWidget.OnUpdateItem:Add(self.OnUpdateItem, self)
end

function CustomListBinder:OnDestroy()
  self.ListWidget.OnUpdateItem:Remove(self.OnUpdateItem, self)
end
```

View 的 `CleanUp()` 会调用 Binder 销毁流程，不要重复销毁。

## 6. WidgetUpdater 机制

WidgetUpdater 定义某个 BindType 如何把值写入 Widget。

### 6.1 EUGCViewBindType：预设 BindType

| `EUGCViewBindType` | 输入值 | 更新效果 |
|---|---|---|
| `Text` | string、number 或其他可转为文本的值 | 更新 Text；`nil` 显示为空文本 |
| `Visibility` | ESlateVisibility | 更新控件可见性 |
| `Enabled` | boolean | 更新控件启用状态 |
| `Color` | `{R,G,B,A}` 或 6/8 位颜色字符串 | 更新控件颜色 |
| `Image` | UTexture2D 或资源路径字符串 | 更新 Image Brush |
| `Progress` | 0～1 的 number | 更新 ProgressBar 百分比 |
| `CheckBox` | boolean | 更新 CheckBox 选中状态 |
| `Slider` | number | 更新 Slider 值 |
| `Switcher` | number 索引 | 更新 Switcher 当前子控件 |

```lua
self:BindProperty(
  self.Progress_Health,
  self.VMProperties.HealthRatio,
  EUGCViewBindType.Progress
)
```

Widget 必须支持对应更新接口，Property 或 Converter 输出也必须符合该类型要求。

### 6.2 WidgetUpdater 机制：RegisterWidgetUpdater

```lua
UGCUIManagerSystem.RegisterWidgetUpdater(
  "PercentText",
  function(Widget, Value)
    Widget:SetText(string.format("%d%%", (Value or 0) * 100))
  end
)
```

注册后把名称作为 BindType 使用：

```lua
self:BindProperty(
  self.Text_Progress,
  self.VMProperties.Progress,
  "PercentText"
)
```

注册名在项目内保持稳定且唯一；重复注册会覆盖同名 Updater。

## 7. Converter 机制

Converter 在 WidgetUpdater 写值前转换 Property 值，适合文本格式化、单位转换与展示映射。

### 7.1 EUGCMVVMConverterType：预设 Converter

| `EUGCMVVMConverterType` | 输入 | 转换结果 |
|---|---|---|
| `BoolToVisibility` | boolean | `true` → `Visible`，`false` → `Collapsed` |
| `BoolToHitTestInvisible` | boolean | `true` → `HitTestInvisible`，`false` → `Collapsed` |
| `BoolToSelfHitTestInvisible` | boolean | `true` → `SelfHitTestInvisible`，`false` → `Collapsed` |
| `NumberToString` | number 或 nil | 转为字符串；nil 按 `0` 处理 |
| `NumberToPercent` | number 比例值 | `0.75` → `"75%"` |
| `BoolToText` | boolean | `true` → `"True"`，`false` → `"False"` |

```lua
self:BindProperty(
  self.Text_HealthPercent,
  self.VMProperties.HealthRatio,
  EUGCViewBindType.Text,
  EUGCMVVMConverterType.NumberToPercent
)
```

`BoolToText` 经 `BindProperty` 使用时采用默认文本；业务文案使用自定义 Converter 或内联函数。

### 7.2 Converter 机制：RegisterConverter

第二个参数直接传函数，不使用 `{ Convert = Function }` table：

```lua
UGCUIManagerSystem.RegisterConverter("GoldText", function(Value)
  return tostring(Value or 0) .. " G"
end)
```

绑定时传注册名：

```lua
self:BindProperty(
  self.Text_Gold,
  self.VMProperties.Gold,
  EUGCViewBindType.Text,
  "GoldText"
)
```

只在一个绑定中使用时可以直接传内联函数，无需注册。


Converter 应保持纯粹，不发起网络请求，也不修改 DataModule 或其他权威状态。

## 8. 选型与生命周期

| 需求 | 选择 |
|---|---|
| 可复制或跨模块共享状态 | DataModule + `SetDataSource` |
| 当前界面本地状态 | 普通 ViewModel Property |
| 多个 Property 派生值 | `SetComputeFunc` |
| UI 操作 | `CreateCommand` + `BindCommand` |
| 可观察列表 | `CreateCollection` + `BindCollection` |
| 自定义列表控件适配 | `NewCollectionBinder` |
| 自定义 Widget 写入方式 | `RegisterWidgetUpdater` |
| 展示值转换 | `RegisterConverter` 或内联函数 |

当前由 ClientScriptModule 托管共享 ViewModel，由项目既有 UI 机制管理 Widget。UGCUIManagerSystem 的 UI / ViewModel 自动托管机制尚未完成验证，不预设 `RegisterUI`、`Open`、`RegisterViewModel`、`GetViewModel` 等接口。

## 9. 使用检查

- 通过 `UGCUIManagerSystem` 创建 ViewModel、View、ItemView 和 CollectionBinder 原型。
- Property、DataSource 目标和计算属性必须在 `OnInitialize` 中先声明。
- DataSource 统一使用 `SetDataSource`，计算属性只使用 `SetComputeFunc`。
- ComputeFunc 在条件分支前读取所有潜在依赖。
- Command 需要自动刷新 Enabled 时，`SetCanExecute` 使用 Property。
- View 在绑定前调用 `SetupViewModel`，销毁时调用 `CleanUp()`。
- ItemView 在 `OnSetup()` 声明绑定，并保留框架 `Destruct()` 清理流程。
- `GetItems()` 返回值只读使用，Collection 变更统一调用 Collection API。
- ItemViewModel 的销毁策略与 `SetAutoDestroyItems` 保持一致。
- 自定义 Binder 传原型，控件事件在 `OnDestroy()` 中解绑。
- Converter 直接注册函数，不注册 table。

## 10. UI 域接入补充（自 ugc-workflow-ui/lua-patterns 并入）

**MVVM vs 手动事件触发的选型**（UI 域视角）：

- **RAF MVVM**：声明式绑定，数据变自动刷新——适合**多控件同源**（如血量同时刷新血条 + 文字 + 头像红边）与复杂状态
- **手动事件触发**（ListenGlobalMessage / Delegate 订阅 + 手动反订阅）——适合**简单单控件**且跨域事件已存在的场景

**ViewModel 生命周期时机约束**（UI 域实测补充）：

- ViewModel 在 `PostInitialize` 创建（数据就绪后），不在 `Initialize`（复制数据可能未就绪）
- ViewModel 必须在 `Finalize` 销毁（不是 `PreFinalize`——客户端 `PreFinalize` 不可靠）
- View 通过所属模块的 getter 拿共享 VM，不在 View 内 new VM