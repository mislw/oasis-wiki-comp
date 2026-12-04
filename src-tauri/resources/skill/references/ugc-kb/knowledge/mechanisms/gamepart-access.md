---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 访问机制（注册表/启用/可用确认四步/反查表/自建配方）
---

# 机制：gamepart-access（GamePart 访问）
> 需求词：官方组件 / GamePart / 商城组件 / 签到组件 / 扩展包 / 反查

> 引用方：**全域**（反查表是拆需求的系统级入口；quest/economy/backpack 等按需引用具体 GamePart）。解决「GamePart 有哪些 / 怎么启用 / **怎么确定可用再用** / 怎么访问 / 哪个适合我的需求」的完整链路。

---

## 1. 定性

极简版 UE5 GameFeature——两核心：**可选**（配置才启用，不配置不加载）+ **极简**（全局=GlobalActor / 每玩家=PlayerComponent 两分法）。用 Actor 而非 GameModeComponent 封装全局逻辑，因为 **Actor 有网络复制**。性能：默认不启 Tick、低复制频率。

## 2. 注册表全集（11 个，三组）

`RegisterGamePart(GamePartName, Desc, ConfigClass, GlobalActorClass, PlayerComponents)`（源码 UGCGamePartSystem.lua:161-190）：

| 组 | GamePart | 中文 | GlobalActor | PlayerComponents |
|----|----------|------|-------------|------------------|
| GameMode | CircleManager | 毒圈管理 | 无 | 无 |
| GameMode | AirDropManager | 空投管理 | 无 | 无 |
| GameMode | AirAttack | 空袭 | 无 | 无 |
| GameMode | EMPZone | 电磁干扰 | 无 | 无 |
| Gameplay | BackpackV2 | 新背包 | 无 | `BackpackV2_Core`（BP_BackpackComponentV2_C）/ `BackpackV2_UI`（BP_BackpackUIComponentV2_C） |
| Gameplay | PickUpV2List | 新拾取 | 无 | `PickUpV2List`（BP_UGCPickUpListComponent_C） |
| System | VirtualItemManager | 虚拟物品管理 | ✔ | 无 |
| System | CommodityOperationManager | 商业化操作管理 | ✔ | 无 |
| System | RankingListManager | 排行榜管理 | ✔ | `RankingList`（RankingListPlayerComponent） |
| System | TaskManager | 任务管理 | ✔ | `Task`（TaskPlayerComponent） |
| System | PlayerListManager | 局内玩家列表管理 | ✔ | 无 |

目录另有 5 个模板包形态：Activity / NewbieGuide / SideScrolling / TopDown / Misc（详见 §7 目录）。结构规律：GameMode 组纯配置；Gameplay 组组件挂玩家；System 组有 GlobalActor（排行/任务带玩家组件）。Lua 实现分布 `ugc/UGCGame/GamePart/`（99 文件）+ `ObjectLibrary/`；LuaBind 桥接 `ugc/ugc_lua_bind.lua`。

## 3. 启用与配置（不启用就没有）

启用三步（总篇"使用方式"原话）：

1. 新建 **`UUGCGameModeGeneralDataAsset`** 类型 DataAsset；
2. 其 **`ActiveGamePartConfigs`** 中以 **InstancedObject** 方式配置 GamePart 及自定义配置项；
3. **UGCGameState** 中配置使用该 DataAsset。

另一条路：已启用 GamePart 的 **DependentGameParts** 依赖链自动加载。

## 4. ⭐ 确定可用再用的四步 SOP（写功能时的标准前置）

| 步 | 动作 | API / 操作 |
|----|------|-----------|
| ① 配置期确认 | 编辑器 GameMode 的 GamePart 配置（ActiveGamePartConfigs）里**含目标 GamePart**（或其被依赖） | 编辑器面板（非代码） |
| ② 运行期确认 | 查是否已加载 | `UGCGamePartSystem.IsGamePartLoaded("Xxx")` / `GetAllLoadedGameParts()` 打印核对 / 便捷 `UGCGamePartSystem.X.IsLoaded()` |
| ③ 时序等待 | **官方注释原话**："GamePart 加载完成。在此消息回调中执行 GetGamePartGlobalActor 以确保 GamePart 对象可用" | 监听 `Messages.UGC.GamePart.GamePartLoaded`（全局对象）或 `GamePartLoadedForPlayer`（玩家组件，事件名带 GamePart 名匹配——weapon 八步守则第 4 条即此）；PIE 开局立即取必为 nil |
| ④ 取用并判空 | 取对象后判 nil（未启用时静默返回 nil，不报错） | `GetGlobalActor()` / `GetPlayerComponent_<Name>(PC)` 取回先 `IsObjectValid` |

> 反例：跳过 ③ 在 BeginPlay 直接取 → nil → 静默失败（不崩但功能不生效，最难查）。轮询替代：`UGCAsyncUtility.InsertItemIntoSequenceList`（messaging.md 工具箱）。

## 5. 访问 API（UGCGamePartSystem 五卡 + 便捷访问器）

```lua
GetGamePartConfig(GamePartName)             -- → UUGCGamePartConfig（双端）
GetGamePartGlobalActor(GamePartName)           -- → AActor（双端；WC 内部按 IsServer 分流 GameMode/LocalPC）
GetGamePartPlayerComponent(GamePartName, PC, Name)    -- → UActorComponent
IsGamePartLoaded(GamePartName) / GetAllLoadedGameParts()
-- 便捷访问器（RegisterGamePart 自动生成，两种姿势官方并存等价）：
UGCGamePartSystem.<Name>.IsLoaded() / .GetConfig() / .GetGlobalActor() / .GetPlayerComponent_<CompName>(PC)
```

WorldContext 双端自适应标准形：`UGCGameSystem.IsServer() and UGCGameSystem.GameMode or UGCGameSystem.GetLocalPlayerController()`。GamePart 名是字符串常量，禁止手编（`GetAllLoadedGameParts()` 打印核对）。

## 6. ⭐ 需求反查表（拆需求 → GamePart 先行）

**规则：需求里出现下列关键词，先查本表——官方 GamePart 能做的不要自建**：

| 需求关键词 | GamePart | 能力与入口 | 证据 |
|-----------|----------|-----------|------|
| 排行榜 / 榜单 / 冲榜 / 领排行奖励 | **RankingListManager** | **平台级排行榜**（跨局持久/榜单周期/领奖/好友榜/隐私）：`UpdateScore(PC, UID, RankID, Score, IsIncremental)` 加分（**缓存聚合节流**，等 UpdateInterval 统一上报）/ `GetRankListData(RankID, Cycle)` 查榜 / `RequestRankingListData` 分页 / `ClaimRankListAward` 领奖 / `OpenReportUI` 举报 / 6 变更委托；PIE 有专用通道 | A 源码 61+ 方法 |
| 跨局段位 / 赛季段位 | UGCRankSystem（引擎 API，非 GamePart） | `AddRankProgress / GetUGCRank`——与榜单分层 | B |
| 任务 / 每日任务 / 成就任务进度 | **TaskManager** | `GetGamePartPlayerComponent("TaskManager", PC, "Task")` → `UpdateDailyTaskByTaskID(...)`；配置 `UGCGameData.GetTaskConfig` | B（quest.md 范式） |
| 商店 / 直购 / 买商品 | **CommodityOperationManager** + UGCCommoditySystem | `GetProductData(ProductID)` / 购买回调 `OnBuyUGCCommodityResult`；**官方 ShopV2 可复制扩展包**（ExtendResource/OfficialPackage） | B/C |
| 虚拟货币 / 点券 / 余额增减监听 | **VirtualItemManager** | `AddVirtualItem(s) / RemoveVirtualItem / GetVirtualItemNum / GetClassicItemID` + 6 委托；UGCObjectMapping 映射自动入包自动扣 | A（源码+wiki） |
| 背包 / 物品进出 | **BackpackV2** | backpack.md 全套（八步发枪守则载体）；`OpenBackpackPanelStyle` 开面板 | A/B |
| 局内玩家列表 / 击杀榜·得分榜（局内实时） | **PlayerListManager** | **配置驱动实时榜**：Config 填 `SortPropertyName`（PS 属性名）+ `SortType` + `SyncInterval` → 引擎自动收集排序 → `PlayerListUpdateDelegate` 推送 | A 源码全读 |
| 拾取列表 UI / 自动拾取 | **PickUpV2List** | 自动拾取+单物品禁拾+有用度智能排序+最优装备槽推荐（86+ 函数，pickup-v2-list.md） | A 函数面 |
| 毒圈 / 缩圈 / 空投 / 空袭 / 电磁区 | CircleManager / AirDropManager / AirAttack / EMPZone | world-play.md 全套用法（`UGCCircleManagerSystem` 等，注意 Circle 的 Pause/Resume/Stop） | B |
| 运营活动查询 | Activity | 双源启动（PIE 表/平台 ugc_act_template）+ `OnActivityInfoReadyDelegate` 就绪委托 + 五查询 API | A 源码 |
| 新手引导 | NewbieGuide | `NewbieGuideAPI.RegisterGuide / TriggerGuide / CompleteCurrentGuide / GetAllPlayerKeys`（Client 本地自动/DS 传 key） | A 源码 |
| 横版 / 俯视角模板玩法 | SideScrolling / TopDown | 模板玩法包（配 Template_Transverse/TopDown；GamePart 本体空壳，能力在模板工程） | D |
| 签到 / 每日签到 / 补签 | **官方扩展包 SignInEvent**（ExtendResource，非 GamePart） | wiki《商业化系统模板 - 签到》全流程：前置 VirtualItemManager GamePart → 签到配置表 + 奖励表（Monthly/Weekly/TwoWeekAward 复制自包内 `Asset/Data/Table`）→ UGCPlayerController 挂 `SignInEventComponent` → `SignInEventManager:OpenMainUI / CloseMainUI / GetEventDayNum(EventID, PC) / GetEventConfigData`（补签 SupplementDay/SupplementItemID 内建） | A wiki + 包实体（MONSTER/RogueShooting/SkillCompetition 均有 ExtendResource/） |
| 礼包 / 开服礼包 / 累充礼包 | **官方扩展包 GiftPack** | wiki《商业化系统模板 - 礼包》；`GiftPackManager:AddGiftPackage / OpenNormalGiftPackage` | A wiki |
| 战令 / 通行证 / 赛季任务 / 付费进阶 | **官方扩展包 Pass** | wiki《商业化系统模板 - 通行证》：三张配置表（F_PassConfig / F_PassAwardConfig / F_PassTaskConfig）→ UGCPlayerController 挂 `PassComponent` → 主 UI / 高级通行证购买 UI（免费付费双轨官方内建）；debug 入口 `ExtendResource/Pass/OfficialPackage/Script/utils/gm.lua` | A wiki |
| 抽奖 / 转盘 / 扭蛋 | 官方扩展包 + random-pool | wiki《商业化系统模板 - 抽奖》；抽取算法见 `random-pool.md` | B wiki |
| 优惠券 / 抵扣券 / 促销 | **官方包无券** → gamemode 域 `snippets/ops/coupon-system.md`（主干蒸馏蓝本，券贯穿任意商品/礼包/抽奖） | 券=仓库物品 + GroupID 分组 + 通用选择器 + DS 权威 | A 主干源码蒸馏 |
| 邮件 / 离线补发 / 公告 / 补偿 | **官方包无邮件** → gamemode 域 `snippets/ops/mail-message-center.md`（主干蒸馏蓝本） | 邮件=业务消息中心：type/subtype 分流 + 置顶 + 一键收 + 附件溢出兜底 | A 主干源码蒸馏 |
| 英雄 / 职业选择 + 全局加成 | **官方扩展包 HeroSelect** | wiki《玩法模板 - 英雄选择》（包实体 MONSTER `ExtendResource/HeroSelect/`） | A wiki + 包实体 |
| 限时商城 / 定时限购 / 商店轮换 | wiki《商业化系统模板 - 限时商城》 | 官方限时商城模板（旧"商城"模板已废弃勿用） | B wiki |

**官方扩展包体系（ExtendResource）注**：平台存在**两套官方系统**——①GamePart（引擎内置全局 Actor，`GetGamePartGlobalActor` 获取）；②**ExtendResource 官方扩展包**（复制包目录到工程根 `ExtendResource/` 后启用，Lua 引用 `UGCGameSystem.UGCRequire("ExtendResource.<名>.OfficialPackage.Script.<名>.<名>Manager")`，UI/配置表/组件随包携带）。②不是 GamePart，反查表单列；接入流程以 wiki《【模板】功能模板/商业化系统模板 - ××》为准（本地 `wiki/cjugcwiki/【模板】功能模板/`）。**外网工程的 SignInEvent/ShopV2/GiftPack/Pass 均为此体系**——见外网工程同名系统时先查本表，不从零自建。

**判定顺序**：需求词命中 → 该 GamePart / 扩展包 + §4 四步 SOP 确认可用 → 对应机制文档/gamepart 文档/wiki 功能模板；未命中 → 常规域内实现。**排行榜案例教训**：官方是平台级服务（跨局持久/周期/领奖/好友榜），自建只能做局内假榜——先查表再动手。

## 7. 详细用法目录（`gamepart/` 子目录，15 篇全建）

| 文档 | 实例状态 |
|------|---------|
| `virtual-item-manager.md` | ✅ 项目实例（MONSTER/RogueShooting 货币 UI + ShopV2） |
| `commodity-operation-manager.md` | ✅ 项目实例（ShopV2/HeroSelect；方法面全表待补） |
| `ranking-list-manager.md` | 🔶 RAG 样本实例（DFW 七榜上报）；61+ 方法面+数据流五条+wiki 增量接口全落 |
| `task-manager.md` | 🔶 RAG 样本实例（DefendOasis DailyTaskComponent） |
| `backpack-v2.md` | ✅ 项目实例（TopDownSurvivor/PlaygroundHub 开面板 + 八步守则门面 + Custom 变体） |
| `player-list-manager.md` | ✅ 配置驱动局内实时榜（源码全读） |
| `pickup-v2-list.md` | ✅ 自动拾取+智能排序+装备槽推荐 86 函数 |
| `circle-manager.md` / `air-drop-manager.md` / `air-attack.md` / `emp-zone.md` | ❌ 配置驱动（用法指向 world-play.md） |
| `activity.md` | ✅ 双源启动链+就绪委托（源码全读） |
| `newbie-guide.md` | ✅ 完整引导框架 API（源码全读） |
| `side-scrolling.md` / `top-down.md` | ❌ 组件空壳/占位（能力在模板工程） |

格式统一：注册信息 / 方法面 / 委托 / 配置 / 调用时序 / 实际项目实例 / 避坑。**有例子的看实例节，没例子的按占位标注先走机制文档**。

## 8. 自建 GamePart 配方（总篇"开发方式"节）

关键类四件：

| 类 | 要点 |
|----|------|
| `UUGCGamePartConfig` 蓝图子类 | 名字**必须 GP_ 前缀**；配 GamePartName + 引用；只需 Config 蓝图（DataAsset 旧方式已废弃） |
| `AUGCGamePartGlobalActor` 蓝图子类 | 全局逻辑（可选） |
| `UUGCGamePartPlayerComponent` / `IUGCGamePartPlayerComponentInterface` 蓝图子类 | 每玩家逻辑（可选，可多个各有名字；继承冲突走接口） |
| `AUGCGCamePartManager` | World 级单件，业务层无需继承 |

实现规则：目录 `Content/UGC/UGCGame/GamePart/<Name>/` 与 Lua `Lua/ugc/UGCGame/GamePart/<Name>/` 同名；**Lua 实现必须 `ugc_lua_bind.lua` 调 `EnableUClassLuaFuncCallByChild` 注册**（否则蓝图侧调不到）；接口要有规范注释；Config 可配 `DependentGameParts` / `bAllow*ClassOverride`；全局配置放 Config 上（无需子类）或组件上（需子类）；编辑器期监听继承 `UGamePartConfigPostChangeAction`（VirtualItemManager 启用自动建两表即此机制）；对外接口三形式 = System 接口族 / GMP 事件 / 组件规范接口。

## 9. 典型范式（DFW/DefendOasis/ShopV2 实装）

```lua
-- 商店购买回调里取商品数据（DFW OnBuyUGCCommodityResult，server 侧）
local Manager = UGCGamePartSystem.CommodityOperationManager.GetGlobalActor()
local productData = Manager:GetProductData(ProductID)  -- CurrencyType / SellingPrice

-- 任务组件（quest.md 主链）
local TaskComp = UGCGamePartSystem.GetGamePartPlayerComponent("TaskManager", PC, "TaskPlayerComponent")

-- 货币 UI（MONSTER 大厅，双姿势实证）
local VIM = UGCGamePartSystem.VirtualItemManager.GetGlobalActor()
-- 或 UGCBlueprintFunctionLibrary.GetGamePartGlobalActor(UGCGameSystem.GameState, "VirtualItemManager")
```

---

## 关联机制

- `quest`：TaskManager 用法主链 / `economy`：商业化系统族 + 三层排行辨析 / `backpack`：BackpackV2 门面 / `messaging`：加载等待时序工具（UGCAsyncUtility）/ `world-play`：四 GameMode 组运行时 API
- 详细用法目录：`gamepart/` 子目录 15 篇（§7）
