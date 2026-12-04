---
source_type: methodology
module: ugc-gameplay/mechanism
title: 合成生产机制（材料扣除 + 产物 + 配方表 + 建造）
---

# 机制：craft（合成/生产）

> 引用方：模拟经营/RPG 打造/塔防升级。解决「材料合成、配方校验、运行时建造」的选型问题。

> ⭐ 核心结论：引擎无「合成系统」成品，但**物品系统原生支持合成**（扣材料 + 加产物），配方表自建即可。

---

## 1. 物品增删 API（合成基础）

| API | 签名 | 用途 |
|-----|------|------|
| 扣材料 | `UGCBackpackSystemV2.RemoveItemV2(Player, ItemID, Count)` | 合成时扣除材料 |
| ⭐ 加产物 | `UGCBackpackSystemV2.AddItemV2(Player, ItemID, Count, PresetIdx)` | 加普通产物（自动堆叠） |
| 高级加物品 | `UGCBackpackSystemV2.AddItemByDefineIDV2(Player, DefineID, Count, AllowMerge)` | 指定实例 ID（随机属性装备） |
| 预设实例化 | `UGCItemSystemV2.GetItemDefineIDByPreset(ItemID, PresetIdx)` | 按预设创建实例（随机词条） |
| 查数量 | `UGCBackpackSystemV2.GetItemCountV2(Player, ItemID)` | 校验材料是否足够 |

---

## 2. 合成流程（WarTycoon CraftUI / XiuXianJiYuan 炼丹范式）

```lua
-- 1. 读配方表（DataTable）：材料列表 + 产物 + 成功率
local Recipe = CraftConfig:GetConfig(TabIndex, SubIndex)
-- 2. 校验材料足够（材料 + 资金）
if not CraftConfig:IsCraftPropEnough(PD, Recipe) then
  UGCWidgetManagerSystem.ShowTipsUI("合成所需材料不足")
  return
end
-- 3. 扣材料
for _, mat in ipairs(Recipe.Materials) do
  UGCBackpackSystemV2.RemoveItemV2(Player, mat.ItemID, mat.Count)
end
-- 4. 成功率判定（走 random-pool.md 的 RandomBoolWithWeight）
if UGCMathUtility.RandomBoolWithWeight(Recipe.SuccessRate) then
  -- 5. 加产物（随机属性用 GetItemDefineIDByPreset + AddItemByDefineIDV2）
  UGCBackpackSystemV2.AddItemV2(Player, Recipe.ProductID, Recipe.ProductCount)
else
  UGCWidgetManagerSystem.ShowTipsUI("合成失败")
end
```

---

## 3. 建造（运行时放置建筑）

引擎无「建造系统」成品，但有建造物概念 + 生成能力：

| 能力 | 说明 |
|------|------|
| `UGCPickupRules.IsBuildUseful(self, ItemDefineID, Count)` | **建造物拾取规则**（引擎有「建造物」物品类型） |
| `UGCActorComponentUtility.SpawnActor` / `ScriptGameplayStatics.SpawnActor` | 运行时生成建筑 Actor |
| 建筑资产 | find_assets 建筑类（水泥屋/基础墙/哨塔/塔楼） |

> 建造完整链路 = 建造物物品（背包）→ 玩家选点 → `SpawnActor` 生成建筑 → 记录位置（存档）。网格对齐/蓝图预览/放置确认需自建。

---

## 4. 关键规则

- 配方/材料/成功率走 DataTable（`CraftConfig`），不硬编码。
- 成功率判定走 `random-pool.md` 的 `RandomBoolWithWeight`。
- 随机属性产物走 `GetItemDefineIDByPreset` + `AddItemByDefineIDV2`（不是普通 AddItemV2）。
- 建造物 = 背包物品 + `SpawnActor` 生成，位置持久化需存档系统。

---

## 关联机制

- `random-pool`：成功率/随机词条
- `datatable`：配方表
- `item`：物品增删
- `weather-time`：经营类的时间驱动生产
