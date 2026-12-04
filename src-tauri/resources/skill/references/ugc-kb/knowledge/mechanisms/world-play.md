---
source_type: methodology
module: ugc-gameplay/mechanism
title: 世界玩法机制（信号圈/空投/电磁区/空袭/导航/门/复活塔）
status: active
meta:
 source_repo: 内部机制知识库（内容已内置于本包 knowledge/）
 source_path: 源仓库溯源（原始文档未随包提供，结论已内联于本文）
 generated_at: 
 evidence_mode: local-readonly-mainline
---

# 机制：world-play（世界玩法）

> 引用方：大逃杀/吃鸡/生存。解决「缩圈、空投、电磁区、空袭、导航」等地图级玩法的选型问题。

---

## 1. API 族（8 库）

### UGCCircleManagerSystem（信号圈/毒圈）

| API | 生效范围 | 用途 |
|-----|---------|------|
| `GetBlueCircleCenter()` / `GetWhiteCircleCenter()` | 双端 | 蓝/白圈中心（Vector2D） |
| `GetBlueCircleRadius()` / `GetWhiteCircleRadius()` | 双端 | 蓝/白圈半径 |
| `GetCurrentCircleIndex()` / `GetAllCircleConfig()` | 服务器 | 当前圈序号 / 所有圈配置 |
| `GetCurrentConfigCircle()` / `GetNextConfigCircle()` | 服务器 | 当前/下一圈配置 |
| `TogglePoisonCircle()` / `StartCircle()` | 服务器 | 开关/启用信号圈 |

### UGCAirDropManagerSystem（空投）

| API | 生效范围 | 用途 |
|-----|---------|------|
| `GenerateAirDrop(ID, DroppingLocation, DroppingSpeed)` | 服务器 | 生成空投 |
| `DestroyAirDrop(InsID)` | 服务器 | 销毁空投 |
| `GetAirDropItemList(InsID)` | 服务器 | 空投物品列表 |
| `GetAllAirDropConfigs(ID)` / `GetAllAirDropInstanceIDs()` | 服务器 | 空投配置/实例 ID |

### 其他世界库

| 库 | 用途 |
|----|------|
| `UGCLevelFlowSystem` | 关卡流程（切关/读关/玩家进出） |
| `UGCMapMarkManagerSystem` | 地图标记（点位/标线） |
| `UGCEMPZoneSystem` | 电磁区（范围伤害/干扰） |
| `UGCAirAttackSystem` | 空袭（区域轰炸） |
| `UGCNavigationSystem` | 导航（寻路/路径） |
| `UGCWeatherSystem` | 天气（见 `weather-time.md`） |

---

## 2. 关键规则

- **信号圈**：`GameState:GetCircleMgrComponent()` 是底层，`UGCCircleManagerSystem` 是封装；配置走 `FCirCleCfg`（圈序/半径/时间）。
- **空投**：配置走 GamePart（`UGCGamePartSystem.GetGamePartConfig("AirDropManager")`），含 `LifeSpan`（存活时长）。
- 空投/电磁区/空袭都是 **GamePart（游戏部件）**，需在 GameMode 启用对应部件才生效。

---

## 3. 门（APUBGDoor，UGC Lua 可直用）

主干 `APUBGDoor` 在 UGC 场景蓝图变量直接引用后，Lua 可调开/关门方法：

```lua
-- 场景蓝图中声明 APUBGDoor 类型变量（如 ExitDoor），Lua 侧：
if self.ExitDoor and UE.IsValid(self.ExitDoor) then
  self.ExitDoor:CloseDoor()  -- 怪触发刷怪时关门
  -- ... 刷怪 ...
  self.ExitDoor:OpenDoor()  -- 怪全灭后开门
end
```

> ⚠️ **铁律：该变量必须为 `APUBGDoor` 类型，否则 `OpenDoor()` / `CloseDoor()` 调用无效**（非 APUBGDoor 类型时方法解析不到，静默不生效）。
> 依据 wiki/cjugcwiki/实体/怪物/实体编辑器/刷怪点模板与改造使用说明.md:354-381（守城 BOSS 房「区域触发刷怪点 + 全灭开门」实测改造范式，含原话警示）。

补充认知：

- 主干原型映射：APUBGDoor = Opened/Closed 两状态 + link 自动转换的最简状态机门，配套 StaticMesh + ClickActor；做自定义门交互物时以此做结构参照 —— `{AGENT_ROOT}/skills/ugc-workflow-interactive-actor/knowledge/component-catalog/component-catalog.md:97`。
- 无 APUBGDoor 时的开门按钮范式（纯交互物自建）：`ClickActorComponentBase` 的 Check/Execute 双函数（`CheckOpenDoor` 返回 `not self.bIsOpen`，Execute 里转门 Mesh Rotation），Actor 勾 Static、CheckType 用 Event —— wiki/cjugcwiki/交互物/功能组件/ClickActorComponent.md:66-88；完整交互物骨架见 `knowledge/modules/interactive-actor/interact.md`。

## 4. 复活塔拼装范式（UGC 无现成复活塔 Actor）

**现有能力先行**（这已覆盖"复活点怎么设"的大多数需求）：

- 复活**方式**运行时切换：`UGCPlayerPawnSystem.SetDefaultPlayerRespawnPointSelectionMethod(Method, FVector)`，写 `GameState.UGCRunTimeGeneralCampConfig.UGCPlayerRespawnPointSelectionMethod` —— `parachute-respawn.md:25`（枚举全集待确权见该文：67）。
- 复活**执行**：`RespawnPlayer(PlayerKey, RespawnDelayTime, IsDestoryAlivePawn, DestroyDelayTime)` / `RespawnAllPlayers(...)` —— `pawn-lifecycle.md:90-91`；GameMode DA 侧出生/复活点选择配置 —— `knowledge/modules/scene/gamemode-camp-config.md:106-108`。

**缺口**：主干 `ARevivalPointActor`（复活塔：就绪→复活中→完成→CD 状态机 + 靠近交互 + `UseRevivalCD`/`UseRevivalCount` + 小地图图标联动）在 UGC **无对应 Actor API**。

**拼装配方**（四块，全部用现有文档锚点）：

| 块 | 方案 | 锚点 |
|----|------|------|
| 交互入口（读条+打断） | 交互物传送门读条范式：Normal→Show(读条)→ShowCheck→…→End(CD)，三路打断；读条时长替代 `UseRevivalCD` | `{AGENT_ROOT}/skills/ugc-workflow-interactive-actor/knowledge/_index.md:20` + `skeletons/interactable-portal.interactable.ir` |
| 复活执行 | 读条完成回调里调 `RespawnPlayer(倒地者PlayerKey, 0, false, 0)` | `pawn-lifecycle.md:90` |
| 小地图图标 | PC UGC「普通 Actor 图例」体系：图例 UMG 配 `UI资源路径`，自定义蓝图手动加 **ActorMark 组件**；塔状态切换图标/描边色走图例回调 | `map-mark.md:19-31`（图例体系 + 非实体编辑器 Actor 的 ActorMark 段） |
| CD / 使用次数 | Actor Replicated 变量自管理，或数据表配置 + 存档 | `datatable.md` / `archive.md` |
| 阵营/队友校验 | `GetGeneralCampRelationWithActor(Actor)` 判断是否同阵营可复活 | `knowledge/modules/scene/gamemode-camp-config.md:63-69` |

> 主干边界（勿找 UGC 等价 API）：`UPlayerRevivalComponent` 复活流程协调、`CurRevivalPC` 单操作者语义、`UMarkDispatchManager` 小地图同步均为主干内部管线 —— 源 `ARevivalPointActor/class_summary.md`。

## 5. 现状注记（防重复调研）

- **篝火（ABonfireActor）**：UGC **无篝火 Actor API**。可复用：`P_bonfire_01` 粒子 + 营地/安全区套装（篝火粒子/燃烧音效/治疗地砖）—— `knowledge/modules/asset/common-asset-catalog.md:83,395-402`；「篝火点燃/休息」状态驱动按钮显隐提法 —— `{AGENT_ROOT}/skills/ugc-workflow-interactive-actor/knowledge/_feature-index.md:107`。主干语义（剩余寿命倒计时熄灭 + 烤肉 + AUAEBuffApplierActor 施加 Buff）需交互物 + Lua 定时器 + UGC Buff 系统拼装 —— 源 `ABonfireActor/full_depth.md`。
- **紧急呼叫（AEmergencyCallActor，气球召唤飞机）**：UGC **0 证据**（全域检索仅命中无关的热气球载具 case）。主干为 `AActivityBaseActor` 派生（4 槽位挂接 + 气球高度曲线 + 召唤飞机 + 断连检测）；如需自制，可用多人挂接交互物（checkin 模板）+ `SpawnActor` 飞机 Actor 拼装 —— 源 `AEmergencyCallActor/full_depth.md`。

---

## 关联机制

- `random-pool`：空投物品随机
- `swimming-water`：水域/游泳（本分类下另一世界物件，承接 pawn-lifecycle 未覆盖的游泳段）
- `map-mark`：小地图标记（复活塔/目标点图标）
- `datatable` / `archive`：圈配置/空投配置/复活塔 CD 次数
- `scene-spawn`：空投落点、空袭范围
- `weather-time`：缩圈常配昼夜/天气
