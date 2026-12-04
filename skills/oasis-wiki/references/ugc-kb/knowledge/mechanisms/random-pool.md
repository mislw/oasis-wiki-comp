---
source_type: methodology
module: ugc-gameplay/mechanism
title: 概率池 / 抽卡机制（权重抽取 + 奖池表）
---

# 机制：random-pool（概率池/抽卡）
> 需求词：抽卡 / 随机 / 奖池 / 概率 / 掉落率 / 三选一 / 权重

> 引用方：自走棋/抽卡/肉鸽/掉落。解决「按权重从奖池抽取、随机数量、发奖」的选型问题。

---

## 1. 随机 API 族（UGCMathUtility）

| API | 签名 | 用途 |
|-----|------|------|
| 权重布尔 | `RandomBoolWithWeight(Weight)` | 概率 0~1 判定（60% → true） |
| 随机浮点 | `RandomFloat()` / `RandomFloatInRange(Min, Max)` | 权重抽取的随机种子 |
| 随机整数 | `RandomInteger(Max)` / `RandomIntegerInRange(Min, Max)` | 随机数量/索引 |
| 随机点/向量 | `RandomPointInBoundingBox` / `RandomUnitVector` / `RandomRotator` | 随机位置/朝向 |

---

## 2. 权重抽取算法（官方 RandomDayGift 范式，直接抄）

```lua
-- 遍历奖池累加权重 → 随机 [0, TotalProb) → 再遍历命中
local TotalProb = 0
for _, v in pairs(Pool) do TotalProb = TotalProb + v.Prob end
if TotalProb == 0 then return nil end

local RandomProb = UGCMathUtility.RandomFloatInRange(0, TotalProb)
local CurrentProb = 0
for _, v in pairs(Pool) do
  CurrentProb = CurrentProb + v.Prob
  if RandomProb <= CurrentProb then return v end  -- 命中
end
```

---

## 3. 奖池表 + 发奖（官方 Server_DrawLottery 范式）

```lua
-- 奖池表 → 掉落表 → 随机数量 → 虚拟物品管理器发奖
local LotteryConfig = DataMode.UGCLotteryTable[tostring(PoolIndex)]      -- 奖池表
local DropConfig = DataMode.UGCDropTable[tostring(LotteryConfig.OverrideDropID)] -- 掉落表
local ItemID = DropConfig.DropItemInfo[Index].ItemID
local Num = UGCMathUtility.RandomIntegerInRange(ItemNumMin, ItemNumMax)

local VM = UGCGamePartSystem.GetGamePartGlobalActor("VirtualItemManager")  -- 虚拟物品管理器
VM:AddVirtualItems(self, {[ItemID] = Num}, DataMode.VirtualItemShowStr.ShowGet) -- 发奖
```

---

## 4. 选型决策

| 需求 | 方案 |
|------|------|
| 简单概率判定 | `RandomBoolWithWeight` |
| 按权重多选一 | 权重抽取算法（§2） |
| 抽卡发奖 | 奖池表 + 掉落表 + `VirtualItemManager`（§3） |
| 不放回抽取（卡池递减） | 抽取后从 Pool 移除该项（自建 Lua table 维护，服务器侧） |

---

## 5. 关键规则

- 奖池/掉落数值走 DataTable（`UGCLotteryTable` / `UGCDropTable`），不硬编码。
- 发奖走 `VirtualItemManager`（`UGCGamePartSystem.GetGamePartGlobalActor`），不是直接背包。
- 共享卡池（多人抽同一池）需服务器统一维护 Pool 状态 + Rep 同步。

---

## 官方三层随机池范式（Template_SpawnItem DropItemConfig， 源码蒸馏）

刷物/掉落的标准池结构（859 行官方配置文件验证）：

```
ItemKey（大类：RewardBox / RandomItem / Monster）
 └─ GroupId（场景方案号）
    └─ AddItemGroup(Data, Pro, Count)   —— 组级：0-100 触发概率 Pro，掷中抽 Count 次
      └─ AddItem(Data, ItemID, Count, Weigth, ...) —— 物品级：组内权重抽取
```

- **组级概率**：`math.random(1,100) <= Pro` 才进组，组内 `WeightAccumulator` 累加权重后 `math.random(1, Accumulator)` 命中首个 `>= RandomWeight` 的条目（前缀和法）；
- **伴生物（Concomitants）**：`AddItem` 第 5 参起可变参数，每项 `{ItemID, StackCount, CountMin, CountMax}`——"枪附带 30 发子弹 1~2 堆"官方实现；
- ⚠️ 官方拼写就是 **`Weigth`**（少一个 g）——抄官方配置/遍历字段时勿"纠正"；
- 配置 **require 即建表**（文件尾直接 `InitConfig()`），无手动初始化步骤。

## 官方掉落表运行时库 UGCDropSystem（源码 343 行全读）

> ⚠️ **名字与实际不符警示**：`UGCDropSystem` 名字带 Drop，但**它不做任何"掉落实物"**——六个 API 全部是"按配置表随机**算出** {ItemID=数量} 结果表"的纯数据计算，调用后场景里什么都不会出现。实物生成是另一条链：`UGCDropItemMgr.SpawnItems(结果, Loc, Rot, 0)`（生成地面拾取物）/ 背包直入（AddItemV2）/ 怪物掉落组件 StartDrop。**"算"用本库，"掉"走那三条**。

配置驱动的随机选取（双表 + 六 API），与上面 SpawnItem 自建池**数值单位不同，勿混**：

### 双表结构

| 表 | 字段 |
|----|------|
| `Data/Table/UGCDrop`（掉落表） | ID / **RollNum**（一次掉落掷 N 轮）/ Type（0=概率，nil 视同 0）/ DropItemInfo[{ItemID, **Parameter**, ItemNumMin, ItemNumMax, ItemPresetIdx}] |
| `Data/Table/UGCDropGroup`（掉落组） | Type / DropGroupItemInfo[{**DropID**, Parameter}]——组内掷的是掉落表 ID |

### Type 双模式（⚠️ 单位不同）

| Type | Parameter 含义 | 算法 |
|------|---------------|------|
| 0 概率 | **万分比**（0-10000，`RandomIntegerInRange(1,10000) <= Parameter` 独立掷） | 每项独立判定，可多项同时掉 |
| ≠0 权重 | 权重值（前缀和法，`rand <= curWeight`） | 每轮只掉一个 |

> 与 SpawnItem 自建池的组级 0-100 百分比是**两套体系**：官方库万分比，模板自建池百分比——抄配置先认体系。

### 六 API（双端标注，生成实物需配 UGCDropItemMgr.SpawnItems / AddItem）

```lua
UGCDropSystem.DropItems(DropID)             -- {ItemID=数量}
UGCDropSystem.DropItemsByGroup(DropGroupID)       -- 组→表级联，结果合并
UGCDropSystem.DropItemsByWeight(DropID)         -- 特化：概率表传进来返回空表
UGCDropSystem.DropItemsGroupByWeight(DropGroupID)    -- 特化同上
UGCDropSystem.DropItemsWithStackingInfo(DropID)     -- {ItemID={[{ItemID,ItemPresetIdx,ItemCount}]}} 保留预设实例（随机词条）
UGCDropSystem.DropItemsByGroupWithStackingInfo(DropGroupID)
```

> 选型：**纯数据结果**（直接入包/入奖励面板）用本库；**要地面拾取物**用 `UGCDropItemMgr.SpawnItems(结果, Location, Rotation, 0)`（DropItemV2 同链，pickup.md Wrapper 链）或怪物掉落组件（monster 域 StartDrop）。

---

## 分组竞争池（升级三选一，两层抽取的第二种结构）


### 与官方三层池（SpawnItem DropItemConfig）的辨析

| | 官方三层池 | 分组竞争池（本节） |
|---|---|---|
| 组级语义 | **触发概率**（0-100 掷中才进组，组间独立可多中） | **组间权重竞争**（累计组权重抽 1 个槽位，组间互斥） |
| 抽后行为 | 不移除 | **抽中的组从候选移除**（三选一保证来自 3 个不同组） |
| 资格过滤 | 无 | **动态奖池收缩**（不满足资格的组/条目剔除后再抽） |
| 典型场景 | 刷物掉落 | 升级三选一/抽卡保底组/肉鸽构筑 |

### 三件套范式（去数值化骨架）

```lua
-- ① 组级：按组权重竞争抽 1 个组（前缀和法，同 §2 算法，粒度换到组）
-- ② 组内：按条目权重抽 1 条（同 §2 算法）
-- ③ 资格过滤 + 移除：抽取前过滤，抽中后移除
function M:DrawGroupedCandidates(Pool, Count)
  local candidates = {}
  local groups = {}                 -- 复制一份做收缩，不动原池
  for _, g in pairs(Pool) do
    if M:IsGroupEligible(g) then table.insert(groups, g) end  -- 资格过滤（动态收缩）
  end
  for _ = 1, Count do
    if #groups == 0 then break end
    local group = M:DrawByWeight(groups, function(g) return g.GroupWeight end) -- ①
    local item  = M:DrawByWeight(group.Items, function(i) return i.Weight end) -- ②
    table.insert(candidates, item)
    M:RemoveFromList(groups, group)        -- ③ 抽中的组移除，下一候选换组
  end
  return candidates
end
-- IsGroupEligible(g)：资格谓词（如 Weight>0 且前置已激活）——奖池随玩家状态动态收缩
```

### 选型决策增补

| 需求 | 方案 |
|------|------|
| 掉落/刷物（组间可多中） | 官方三层池（上一节） |
| 三选一/抽 N 个互斥候选 | 分组竞争池（本节） |
| 抽 N 不重复且无分组 | §4 选型表"不放回抽取"（单层移除即可） |

---

## 关联机制

- `datatable`：奖池/掉落表
- `item`：发奖物品（虚拟物品）
- `network`：共享卡池的同步
