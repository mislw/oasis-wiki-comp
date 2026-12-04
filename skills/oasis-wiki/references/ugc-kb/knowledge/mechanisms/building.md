---
source_type: methodology
module: ugc-gameplay/mechanism
title: 建造框架（地块 + SpawnActor + 动态 NavMesh + 建造物规则）
---

# 机制：building（建造框架）

> 引用方：模拟经营/塔防/RPG 家园。引擎无「建造系统」成品，范式来源分三级：
> **① 主干源码蒸馏（最高级）**：`Survive/Source/Lua/gameplay/MyHome/GamePlay/Farm/`（和平精英家园正式玩法，HomeFarm 种植系统）——**已迁至 gamemode 域 `snippets/farm/home-farm-planting.md`**（玩法系统级设计，按机制层纯度纪律迁出 mechanisms）；
> **② 有平台实证的**：`UGCPickupRules.IsBuildUseful`（建造物规则，BackpackV2 GamePart 源码）+ `UGCNavigationSystem` 动态寻路族（UGCAPI）+ SpawnActor 族；
> **③ 仅项目蒸馏、未本地验证的**：`Planting`（地块解锁+围栏+施肥）、`GoldHunter`（SpawnActor+动态 NavMesh）——来自 UGCLUARAG 收录的项目工程源码蒸馏，**非本地模板（UGCProjects 模板池无种植类）、非平台 API（api_index 0 命中， 查证）——其函数名只作结构参考，落地按 §4 骨架 + §3.5 摆放循环 + 锚点格子（board-grid-camera）自建，禁直接抄名**。

---

## 1. 建造本质（4 要素）

建造 = **建造物物品（背包）+ SpawnActor（生成）+ 地块状态（存档）+ 动态 NavMesh（寻路）**。

| 要素 | 引擎能力 |
|------|---------|
| 建造物物品 | `UGCPickupRules.IsBuildUseful(self, ItemDefineID, Count)`（BackpackV2 拾取规则，标记哪些物品是「建造物」） |
| 生成建筑 | `ScriptGameplayStatics.SpawnActor` / `UGCActorComponentUtility.SpawnActor` |
| 地块状态 | `UGCPlayerStateSystem` 存档（地块 ID → 建筑 ID/位置，见 `archive.md`） |
| 动态寻路 | `UGCNavigationSystem`（见下 §2） |

---

## 2. 动态 NavMesh（GoldHunter PCGBase:BuildNavigation 范式）

运行时建建筑后，需重建寻路（否则怪物/玩家会穿墙）：

```lua
-- ① 动态创建/缩放 NavMeshBoundsVolume 覆盖新建筑区域
local NavMeshVolume = ScriptGameplayStatics.SpawnActor(self, NavMeshBoundsVolumeClass, Center, Rot, {}, self)
NavMeshVolume:SetActorScale3D(Scale)  -- 默认 200³，按区域缩放

-- ② 监听构建完成
UGCNavigationSystem.GetNavigationGenerationFinishedDelegate(self):Add(self.BuildNavmeshFinished, self)

-- ③ 增量重建（比全图 BuildNavmesh 快，配合 AddDynamicNavAffect 标记区域）
UGCNavigationSystem.AddDynamicNavAffect(self, "Mannequin", InBounds)  -- 标记影响区域
UGCNavigationSystem.AsyncIncrementalBuild(self, "Mannequin")      -- 只增量更新该区域
```

> `BuildNavmesh`（同步全图，阻塞）/ `AsyncBuildNavmesh`（异步全图）/ `AsyncIncrementalBuild`（异步增量，推荐）三选一。`ProjectPointToNavigation` 用于把放置点投影到寻路面（网格对齐）。

---

## 3. 农田/种植系统 → 已迁至 gamemode 域

> 农田/种植/偷菜是**玩法系统级设计**（含具体业务字段），按机制层纯度纪律（`conventions/knowledge-authoring.md` §一之二）迁至 gamemode 域 `knowledge/snippets/farm/home-farm-planting.md`（主干 HomeFarm 源码蒸馏， ）。
> 本文件只保留"建造/摆放"积木——**地块上"放建筑"看本文件（§3.5/§4），地块上"种东西长东西"看 gamemode 片段**。

---

## 3.5 摆放交互循环（PlaceBuilding 的前置四步）

> §4 骨架从"拿到 Location"开始；本节补 Location 怎么来。**平台无摆放预览/世界拖拽专用 API**（RAG 查证——查到的 DragDrop 族是背包 UI 内拖拽），交互层自建，积木如下：

```
① 选点 ──► ② 预览幽灵 ──► ③ 吸附+合法性 ──► ④ 确认 → §4 PlaceBuilding 六步
                    └─► 取消 → 销毁幽灵（零残留）
```

| 步 | 做法 | 平台接触点 |
|----|------|-----------|
| ① 选点 | PC 鼠标：屏幕坐标 → `DeprojectScreenToWorld` → 向地面 LineTrace 取落点；棋盘式玩法直接反算格索引（`board-grid-camera.md` B 形态） | PC 钩子见 player-controller 机制；触屏用触摸回调 |
| ② 预览幽灵 | `SpawnActor` 生成建筑实例 → 动态材质实例（MID）半透明（`CreateDynamicMaterialInstance` + `SetVectorParameterValue` 调色：合法绿/非法红）；跟随 ① 的落点逐帧刷新 | 无专用 API，MID 自建；也可 `SetActorHiddenInGame` + 地面贴图占位 |
| ③ 吸附 | 二选一：**寻路面吸附** `UGCNavigationSystem.ProjectPointToNavigation`（官方，§4 骨架在用）／ **自建格子** `floor(Pos/CellSize)*CellSize`（纯数学）——棋盘式玩法不用坐标吸附，按格索引即吸附 | ProjectPointToNavigation（官方） |
| ③ 合法性 | 三层：**碰撞预检**（落点 BoxTrace/Overlap 查重叠，`collision-overlap.md`）＋ **占用账本**（格索引/地块 Map 查已占）＋ **资源/前置**（材料/等级/解锁，craft.md 前置门） | — |
| ④ 确认 | 进 §4 PlaceBuilding（扣料 → Spawn 真体 → 存档 → `AsyncIncrementalBuild` 重建寻路）；取消 = `DestroyActor` 幽灵 | — |

RTS 式附加件（按需）：**旋转预览**（R 键/双指旋转 → `K2_SetActorRotation` 步进 90°）；**拖拽连续摆放**（①~④ 状态机化，确认后不退出建造模式）；**框选多单位**（PC 输入钩子拉矩形 → 投影选 Actor——单位操控类才需要，纯建造不需要）。

> 边界提醒：动态物理建造（部件吸附/承重）UGC 无对应 API——需求先降级"预设拼装"再评估（见 §5 生命周期三档）。

---

## 4. 建造管理器框架（蒸馏骨架）

```lua
BuildingManager = {}

function BuildingManager:PlaceBuilding(Player, BuildID, Location, Rot)
  -- 1. 校验建造物在背包 + 材料足够
  if not UGCPickupRules.IsBuildUseful(self, BuildID, 1) then return false end
  -- 2. 扣建造物/材料（craft.md 的 RemoveItemV2）
  UGCBackpackSystemV2.RemoveItemV2(Player, BuildID, 1)
  -- 3. 投影到寻路面（网格对齐）
  local bOk, SnapLoc = UGCNavigationSystem.ProjectPointToNavigation(self, Location, {X=200,Y=200,Z=200})
  -- 4. 生成建筑
  local Building = ScriptGameplayStatics.SpawnActor(self, BuildingClass, SnapLoc, Rot, {}, self)
  -- 5. 记录地块状态（archive.md 存档）
  self:SavePlotState(Player, PlotID, BuildID, SnapLoc)
  -- 6. 动态重建寻路
  UGCNavigationSystem.AsyncIncrementalBuild(self, "Mannequin")
  return Building
end
```

---

## 5. 关键规则

- 建造物是**背包物品类型**（`UGCPickupRules.IsBuildUseful`），不是凭空 Spawn。
- 建造后必须**重建 NavMesh**，否则 AI 寻路失效（`AsyncIncrementalBuild` 增量最稳）。
- 地块/建筑状态必须**存档**（`archive.md`），否则跨局丢失。
- 放置点用 `ProjectPointToNavigation` 做**网格/寻路面吸附**（替代自建网格对齐）。

---

## 临时建筑生命周期（补录，主干 USGBuildingActor 语义蒸馏）

主干把"建筑"按生命周期分三档；UGC 侧按同口径选承载：

| 档 | 主干语义 | UGC 承载 | 边界 |
|---|---|---|---|
| 静态摆放 | 关卡预摆，永存 | 场景编辑器摆件 / 蓝图 Actor | 无生命周期问题 |
| 半动态预生成 | 开局按配置 Spawn 预生成建筑（模板+点位表） | BeginPlay 批量 `SpawnActor`（点位表驱动，→ `scene-spawn.md`）+ `batch-level-setup` | 销毁走 DestroyActor；不复活 |
| 动态物理建造 | 玩家实时搭积木、部件间吸附与承重 | ❌ **UGC 无对应**（无部件吸附/承重 API）——用"预设部件拼装"近似：有限部件（墙/门/窗各 N 种）+ 吸附点位预埋 + 状态存档（`archive.md`） | "自由建造"类需求先降级为"预设拼装"再评估 |

- 碰撞开关/显隐控制（半动态档的"可见但不可撞"阶段）→ `object-component.md`。
- 建筑被破坏的表现与掉落 → `pickup.md` + `on-hurt-effects.md`。
- 与 `zone-actor.md` 的关系：建筑**围出**的区域用区域范式管规则。

## 关联机制

- `archive`：地块/建筑状态持久化
- `craft`：建造材料/合成
- `world-play`：`UGCNavigationSystem` 同属 world 分类
- `vehicle`：载具刷新点（`BP_UGCVehicleRefresherTool`）也是「放置型」生成
