---
source_type: methodology
module: ugc-gameplay/mechanism
title: 地面拾取物机制（采集/掉落/收获统一底层）
---

# 机制：pickup（地面拾取物）
> 需求词：拾取 / 掉落捡起 / 吸附 / 吸收 / 地面物品

> 引用方：采集/钓鱼/掉落/收获/空投。解决「地面掉落物生成、范围查找、拾取」的选型问题。

> ⭐ 核心结论：采集类玩法（钓鱼/种植收获/怪物掉落/空投拾取）的**统一底层**是「地面拾取物」，引擎无专门的钓鱼/种植 API，都靠 `SpawnPickupWrapper` + `TryPickupWrapperItem` 拼。

---

## 1. API 族（UGCItemSystemV2）

| API | 签名 | 生效范围 | 用途 |
|-----|------|---------|------|
| ⭐ 创建拾取物 | `SpawnPickupWrapper(Location, ItemID, Count, CustomData)` | 服务器 | 生成地面拾取物（鱼/作物/掉落） |
| ⭐ 范围查找 | `FindPickupWrapperActorByRange(Center, DistanceRange)` | 服务器 | 查范围内拾取物 Actor |
| ⭐ 拾取 | `TryPickupWrapperItem(Pawn, Item, DefineID, Count)` | 服务器&客户端 | 拾取单个拾取物 |
| 开始拾取 | `StartPick(InPlayer)` | 客户端 | 开启拾取数据更新 |
| 销毁 | `Pickup:K2_DestroyActor()` | 服务器 | 清理拾取物 |

---

## 2. 采集/掉落范式

```lua
-- 钓鱼上钩 / 作物成熟 / 怪物掉落 → 生成地面拾取物
UGCItemSystemV2.SpawnPickupWrapper(Location, FishItemID, Count)

-- 玩家靠近 → 范围查找 + 拾取
local items = UGCItemSystemV2.FindPickupWrapperActorByRange(PawnLocation, 600)
for _, item in ipairs(items) do
  UGCItemSystemV2.TryPickupWrapperItem(Pawn, item, item.DefineID, item.Count)
end
```

> XiuXianJiYuan 的「吸宝符」就是 `FindPickupWrapperActorByRange(600)` + 循环 `TryPickupWrapperItem`；掉落走 `SpawnPickupWrapper`（超大量时批量 + 定时器分帧生成）。

---

## 3. 关键规则

- 拾取物是 `APickUpWrapperActor`，服务端生成、客户端拾取。
- 范围查找/拾取是**服务器** API，客户端拾取结果异步同步。
- 掉落量大（>10w）时用定时器分帧 `SpawnPickupWrapper`，避免卡顿。

---

## 拾取列表组件（BP_UGCPickUpListComponent， 官方 Wiki 合入）

拾取系统另一半：**玩家控制器（PC）上挂 `BP_UGCPickUpListComponent`**（GamePart 挂载）处理"搜索地面物品→算有用性→排序→缓存→广播委托→面板刷新→用户交互→RPC 拾取"；UI 层是 `UGC_PickUpPanel_Main_UIBP`。

有用性判断：基于 V2 标签系统判断物品类型，按**规则链（PickupRuleChain）**执行，每条规则返回 `{match, score, count, autoPick}`，`CalcItemUseful` 聚合。

组件 CDO 关键配置（Python 反射）：

| 分组 | 属性 | 说明 |
|------|------|------|
| 拾取基础 | `bUpdateListData` / `UsefulLimit`(20) / `DurabilityThreshold`(0.3) / `IsShowDeadBox` / `TomBoxShowMode`(0=六格 1=九格) / `ForbitPickItemTagList` / `DisableDynamicStates` / `bDisablePickUpListUI` | 拾取开关/上限/耐久阈值/死亡盒子/禁拾 Tag/状态排除 |
| 自动拾取 | `bForbitAutoPick` / `AutoPickDelay`(0.3) / `PauseAutoPickDelay`(30) / `HideForAim` / `FailedItemCoolDown` | 全局禁自动/冷却/丢弃后暂停/瞄准隐藏/失败冷却 |

> ⚠️ 引擎拼写：`Forbit*`（少 i）。死亡盒子同族：`BP_CarryDeadBoxComponent`（玩家可搬运）。

---

## 拾取列表组件增量（官方 Wiki 全文精读，细节回查镜像 wiki/cjugcwiki/背包/拾取/）

- **启用顺序铁律**：先启用 GP（GamePart）→ 再改 DA/组件配置——顺序反了配置不生效
- **规则链顺序**：PickupRuleChain 按配置顺序短路执行（先命中先赢），`CalcItemUseful` 聚合 `{match, score, count, autoPick}`
- **引擎资产不可存**：`BP_UGCPickUpListComponent` 等引擎资产不可直接改保存——必须子类到项目目录；**改 DA（GamePart 配置）不改 GP 蓝图本体**
- **经典物品拾取规则实现**（28.7KB，偏设计参考）：经典背包域的规则链落地范本——做"按稀有度/职业过滤拾取"类需求先读镜像
- **自定义拾取组件**（标题实为《UGC 物品拾取权重与默认规则》）：`OrderWeight` / `RecommendPickCount` 配置

---

## 拾取物屏幕名字 UI（Wrapper 显示物品信息，官方 Wiki 合入）

掉落物头顶显示"物品名+品质色"三步（引擎内置资产**不可直接改保存**，必须子类到项目目录）：

1. `UGCPickupWrapper_BP` 子类（`/Game/UGC/UGCGame/ItemTemplateV2/PickupWrapper/...`）：`bPickUpWidgetEnable=True` / `PickUpWidgetClass`（继承 `UGCWrapperPositionWidget` 的控件，内置模板 `UGC_WrapperNameWidget_UIBP`）/ `PickUpWidgetLocOffset`(FVector 厘米) / `PickUpWidgetMaxShowNum`
2. `BP_UGCPickUpListComponent` 子类：关默认拾取列表（`bDisablePickUpListUI=True`）
3. 自定义 UI 控件效果（控件 Lua 读 Wrapper 信息渲染）

---

## PickupWrapper 包装物链（UGCItemSystem 源码 16 API 核验 + PIE 勘误 ）

> ⭐ **PIE 勘误（宝箱案实证）**：早期记录的 `UGCDropItemMgr.SpawnItems` 范式
> **在真机 Lua 全局不存在**（`try to index UGCDropItemMgr which does not exist in mt`）——
> 那是模板 C++ 内部链路，不是 Lua API。宝箱开箱掉落正解：
> **`UGCItemSystemV2.SpawnPickupWrapper(Location, ItemID, Count)`**（XiuXianJiYuan
> 怪物掉落 `onMobPawnPostBeKilled` 大量实装，无 GamePart 项目直用）。
>
> ⭐ **UGCItemSystemV2 拾取族不吃 GamePart 门控**：虽带 V2 后缀，它是 `UGCAPI/` 引擎
> API 直通（SpawnPickupWrapper/FindPickupWrapperActorByRange/TryPickupWrapperItem），
> 非 GamePart 组件包装——**与 UGCBackpackSystemV2（BackpackV2 GamePart 门面）严格区分**。

地面可拾取物 = **Wrapper 包装 Actor**，不是裸物品。物品管理族：

```lua
-- ⭐ 掉落生成（真机正解，XiuXianJiYuan 实装；scope=服务器）
local Wrap = UGCItemSystemV2.SpawnPickupWrapper(Location, ItemID, Count)

-- 范围查找（XiuXianJiYuan 吸宝符实装，600 范式）
local items = UGCItemSystemV2.FindPickupWrapperActorByRange(PawnLocation, 600)
for _, item in ipairs(items) do
  UGCItemSystemV2.TryPickupWrapperItem(Pawn, item, item.DefineID, item.Count)
end
```

```lua
-- UGCItemSystem（⚠️ 无 V2）包装实例操作族（全源码核验）：
-- Wrapper 实例操作族（UGCItemSystem，全源码核验）：
UGCItemSystem.SetWrapperToGround(WrapperActor)       -- 放置到地面
UGCItemSystem.GetWrapperItemID(WrapperActor)        -- 反查物品 ID
UGCItemSystem.ModifyWrapperItemCount(WrapperActor, Count)  -- 改数量（⚠️ 官方拼写双版本并存：
UGCItemSystem.ModifyWraperItemCount(WrapperActor, Count)  --  Wraper 少 p 的同款也在，勿"纠正"）
UGCItemSystem.DoPickWrapper(PlayerPawn, WrapperActor)    -- ★程序化拾取（脚本直接让玩家拾取，不走走近按键）
UGCItemSystem.IsWrapperDropedByPlayer(WrapperActor)     -- 是否玩家主动丢弃（区分野刷/人丢）
UGCItemSystem.SetWrapperPickUpRadius(WrapperActor, Radius) -- 自定义拾取半径

-- 自定义包装行为：Lua 子类继承官方 Wrapper（空壳即合法——继承即获得全部拾取逻辑）
---@class ItemTestPickupWrapper_C:BandageWrapper_C  -- 以绷带包装类为父类
```

**品质图标三件套**（品质框 UI 标准素材）：`GetQualityTexturePath(QualityRank)` / `GetBigQualityTexturePath` / `GetQualityBarTexturePath`。

> 关键认知：**拾取交互/进包/UI 表现全在官方 Wrapper 基类里**——自定义掉落物只需"选对父类 + 空壳继承"，脚本拾取用 `DoPickWrapper`，不要重写走近拾取逻辑。

---

## 掉落选点与检测调参（BP_PickupManager， 补录）

Pawn（`UGCPlayerPawn`）上的 `BP_PickupManager` 组件管**拾取检测与掉落选点**，属性可直接改：

| 属性 | 语义 | SOURCE |
|---|---|---|
| `PickUpZLimit` | 垂直拾取范围（楼上楼下能不能捡到） |:24 |
| `CheckPickUpInterval` | 拾取检测间隔（默认 0.2s；调大省性能、调小跟手） |:24-25 |
| `DrawTime` | 拾取栏显示时长 |:24-25 |
| `debuggetlockwithoutclamp` | 调试用：拾取锁不钳制 |:24 |

- 掉落选点语义（主干参照）：`UPickupProxy` 策略族 `GetDropLocation` / `GetPutDownZValue` / `GetTraceGroundDeep`（默认 100cm 落地探测）+ 可见性射线；**V2 掉落链路内部即调 `PickupManager->GetRandomPutDownLocation()`**——掉落物扎堆/穿地问题从"落点策略 + TraceGroundDeep"两头调。依据 wiki《V2 背包系统 — 子功能业务流程图》:1027、player-pawn-components.md:37。
- 配套：包装物改半径 `SetWrapperPickUpRadius`（§PickupWrapper 包装物链）；拾取列表/自动拾取规则在 PC 的 `BP_UGCPickUpListComponent`（上文）。

## 拾取能力边界（补录）

| 需求 | 结论 |
|---|---|
| 拾取到**指定槽位**（弹药进弹匣/医疗包进医疗格等 12 种 PickupType） | ❌ UGC 无对应（主干 `FCustomPickupAdditionalInfo` C→S 协议未暴露）。替代：`TryPickupWrapperItem` 跳检查 + 手动 `AddItemV2` 到指定槽位链（`backpack.md` §2 装备族） |
| 跳过拾取条件直接进包 | ✅ `TryPickupWrapperItem(..., CheckPickupCondition=false)` |
| 自定义拾取半径 | ✅ `SetWrapperPickUpRadius(Wrapper, Radius)` |
| 程序化拾取（脚本触发） | ✅ `DoPickWrapper(PlayerPawn, WrapperActor)` |

---

## 关联机制

- `craft`：合成产物掉落
- `world-play`：空投物品落地 = SpawnPickupWrapper
- `scene-spawn`：刷怪点掉落物
- `datatable`：拾取物 ID/数量配置
- `backpack.md` §5：拾取进包后的事件联动（UGC_ItemOperationDelegate）
