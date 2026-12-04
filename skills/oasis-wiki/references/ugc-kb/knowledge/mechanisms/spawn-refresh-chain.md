---
source_type: methodology
module: ugc-gameplay/mechanism
title: 刷新触发链（怪/物资/载具三类刷新的启动档位与域归属）
---

# 机制：spawn-refresh-chain（刷新触发链）

> 需求词：刷怪触发 / 刷物资触发 / 刷载具触发 / 刷新启动方式 / 关卡加载 / 事件触发 / 手动调用 / 刷新归 gamemode 还是 scene / 刷怪点摆哪 / 补点位 / **什么时候刷怪 / 什么时候刷物资 / 刷怪时间 / 何时开始刷 / 布置物资 / 物资布置 / 摆物资点 / 刷怪点位 / 塔防刷怪 / 大逃杀物资**

> 引用方：怪物 / 物品 / 载具 / 场景 / gamemode。解决「**谁触发刷新、谁摆点位、谁配内容**」的三层归属判定。
> 与 `scene-spawn.md` 的分工：本文件只管**触发与归属**；刷怪点字段、波次配置、运行时刷怪 API 见 `scene-spawn.md`，不在此重复。

---

## 0. 结论先行：三层分工（最易混的一处）

刷新不是一件事，是**三层**，各归各的域：

| 层 | 回答的问题 | 归谁 | 载体 |
|----|-----------|------|------|
| ① **点位层** | 在哪刷 | **scene 域** | 编辑器里摆 Actor 实例（刷怪点 / 物资刷新点 / 载具刷新器） |
| ② **内容层** | 刷什么、几个、多久一轮 | **各资产域**（monster / item / vehicle） | 管理器与刷新点的 CDO / 实例字段 |
| ③ **触发层** | 什么时候开始 | **平台三档**（其中仅 2 档需玩法逻辑介入） | `StartCondition` 枚举 / `BeginPlay` 自驱 |

> ⚠️ **"刷新 = GameMode 触发"不成立**。GameMode 只在 `Event` / `FunctionCall` 两档作为**触发源之一**出现，且不是唯一来源。三条反证见 §1、§3、§4。

---

## 1. 启动档位模型（怪与物资逐字同构）

两个管理器各有一个三态枚举，**值名与语义完全同构**，只是前缀不同：

```cpp
// UGCMobSpawnerManager.h:22-28
UENUM(BlueprintType)
enum class EUGCMobSpawnerManagerStartCondition : uint8
{
  None     UMETA(DisplayName = "关卡加载"),
  Event     UMETA(DisplayName = "事件触发"),
  FunctionCall UMETA(DisplayName = "手动调用")
};
// UGCItemSpawnerManager.h:41-47 —— EUGCItemSpawnerManagerStartCondition，值同名同义
```

`Init()`（`BeginPlay` 调用）对三档的处理：

| 档位 | 显示名 | `Init()` 行为 | 实际驱动者 | GameMode 参与？ |
|------|--------|--------------|-----------|----------------|
| `None` | 关卡加载 | `bManagerStarted = true`（**直接开刷**） | **Actor 自己**（BeginPlay 时点） | ❌ **不参与** |
| `Event` | 事件触发 | `RegisterEvent()`（BP 实现，挂 GMP 监听） | 任何广播该 GMP 名的系统 | 🟡 可以，但非必须 |
| `FunctionCall` | 手动调用 | **什么都不做**，等外部调 | 玩法脚本调 `StartSpawnerManager()` | 🟡 通常 |

<!-- 依据 UGCMobSpawnerManager.cpp:27-47（Init 三分支）、UGCItemSpawnerManager.cpp:159-172（同构）、UGCItemSpawnerManager.cpp:129-144（OnEventTrigger → StartSpawnerManager） -->

**关键**：`None` 档全程不接触 GameMode —— 关卡加载即刷，这就是"摆放即生效"的机制底座。

---

## 2. 三类系统对账表

| 系统 | 类 | 档位 | 关键源码 |
|------|-----|------|---------|
| 怪 | `AUGCMobSpawnerManager` | ✅ 三档 | `UGCMobSpawnerManager.cpp:27-47` |
| 物资 | `AUGCItemSpawnerManager` | ✅ 三档（同构） | `UGCItemSpawnerManager.cpp:159-172` |
| 载具（场景刷新器） | `AUGCVehicleRefresher` | ❌ **无档位** | `UGCVehicleRefresher.cpp:29-42` |
| 载具（Lua 权重工具） | `BP_UGCVehicleRefresherTool` | `bActiveBegin` + 手动 API | 见 vehicle 域 `vehicle-refresher.md` §B |

### 2.1 两层字段归属（易错点：别把管理器字段挂到刷新点上）

物资与刷怪都是"刷新点 + 管理器"两层，字段不通用：

| 字段语义 | 刷怪 | 物资 |
|---------|------|------|
| 独立运作开关 | `SpawnerContrMode`（三值） | `bNeedSpawnerManager`（bool） |
| 独立运作时的重刷 | `MaxAliveCount` + `SpawnCD` | `bLoopSpawn` + `SpawnCD` |
| 波次数量区间 | 管理器 `SpawnWaves[]` | 管理器 `Min`~`MaxSpawnerNumPerWave` |
| 总次数 / 轮数 | 管理器 `SpawnWaves.Num()`（无独立字段） | 管理器 `TotalSpawnWaveCount`（-1=无限） |
| 触发档位 | 管理器 `StartCondition` | 管理器 `StartCondition` |

> ⛔ 反面教材：把"波次 Min-Max / `TotalSpawnWaveCount`"写进 `UGCItemSpawner`（刷新点）的字段清单——这两个字段**只在 `AUGCItemSpawnerManager` 上**（`UGCItemSpawnerManager.h:172-185`），刷新点上不存在。

---

## 3. 载具是最强反例：摆放即刷，无任何档位

```cpp
// UGCVehicleRefresher.cpp:29-42
void AUGCVehicleRefresher::BeginPlay()
{
  Super::BeginPlay();
  if (IS_SERVER && TargetVehicle != nullptr)
  {
    FString VehiclePath = TargetVehicle->GetPathName(nullptr);
    USTExtraGameplayStatics::SpawnVehicleByPath(this, VehiclePath, GetActorLocation(), GetActorRotation(), false, true);
    TargetVehicle = nullptr;
  }
  Destroy();     // ← 无论是否刷出都自毁
}
```

源码级事实：**无** `StartCondition`、**无** `SetTimer`/间隔字段、**无**数量上限、**无** `BlueprintImplementableEvent`/Delegate 钩子。

结论：拖进场景 → 关卡加载 → 出车 → 自己销毁。**"刷新归 GameMode"对载具 A 方案完全不成立**，它连触发层都没有。

---

## 4. 刷怪点自身的第二层档位（`SpawnerContrMode` ≠ `StartCondition`）

刷怪点**没有** `StartCondition` 字段（它只在管理器上）。刷怪点开不开刷由 `SpawnerContrMode` 决定，而"独立运作"的实现方式是**自建一个内部管理器并硬编码成 `None` 档**：

```cpp
// UGCMobSpawner.cpp:30-43
if (GetWorld() && (!bNeedSpawnerManager || SpawnerContrMode != EUGCMobSpawnerContrMode::SpawnerManager))
{
  SpawnerManager = GetWorld()->SpawnActorDeferred<AUGCMobSpawnerManager>(...);
  if (SpawnerManager.IsValid())
  {
    SpawnerManager->StartCondition = EUGCMobSpawnerManagerStartCondition::None;  // ← 硬编码"关卡加载"
    if (SpawnerContrMode == EUGCMobSpawnerContrMode::MaxCountLimit)
      SpawnerManager->OnAliveActorRemoved.AddUObject(this, &AUGCMobSpawner::OnAliveActorRemoved);
    AddSpawnWave();   // 把自己塞进一个单波次
    SpawnerManager->FinishSpawning(GetActorTransform());
  }
}
```

| `SpawnerContrMode` | `bNeedSpawnerManager` | 关卡加载后 | 谁决定开刷 |
|--------------------|----------------------|-----------|-----------|
| `None`（无控制） | True（**默认**） | 自建内部管理器（`None` 档）→ 立即刷 | 刷怪点自己 |
| `MaxCountLimit`（最大数量控制） | True（默认） | 自建内部管理器（`None` 档）+ 挂存活监听 → 维持 `MaxAliveCount` | 刷怪点自己 |
| `SpawnerManager`（管理器控制） | **True**（默认） | **不刷**，等场景里手摆的管理器指令 | 管理器的 `StartCondition` |
| **任意值** | **False** | **一律自建**（`!False` 短路，`SpawnerContrMode` 被忽略） | 刷怪点自己 |

> ⚠️ **两字段是"或"关系，不是"与"**（源码 `if (GetWorld() && (!bNeedSpawnerManager || SpawnerContrMode != EUGCMobSpawnerContrMode::SpawnerManager))`）：
> `bNeedSpawnerManager = False` 会**短路整个判断**——此时无论 `SpawnerContrMode` 配成什么，刷怪点都会自建内部管理器并自刷。
> 想用"管理器控制"档，**必须同时**满足 `bNeedSpawnerManager = True`（默认即是）**且** `SpawnerContrMode = SpawnerManager`。

### 4.1 PIE 实证（qiuqiu / UGCmap，三组对照）

三个测试刷怪点（`MobClass=Grunt_C`、`Min/MaxSpawnCount=3`），PIE 重启后读 DS 日志：

| 组 | `bNeedSpawnerManager` | `SpawnerContrMode` | `AUGCMobSpawnerManager::Init` | `SpawnMob` 次数 | 结论 |
|----|----------------------|--------------------|------------------------------|----------------|------|
| A | False | `None`(2) | 2（含 B） | 3 | ✅ 关卡加载即自刷 |
| B | False | `SpawnerManager`(0) | 2（含 A） | 3 | ✅ **也自刷**（`!False` 短路） |
| C | **True** | `SpawnerManager`(0) | **1**（仅 A） | **0** | ✅ **不自刷**，等管理器 |

- 刷怪时刻：`20:27:45` 启动 → `20:27:56` 刷出（**~11s，关卡加载阶段**）——全程无任何外部触发、不经过 GameMode
- 刷出坐标均落在各自刷怪点 `Range=500` 内，Z≈101（`bTraceGround=True` 贴地生效）
- C 组 `Init` 仅 1 次 = 只有 A 组自建 → **证实 `SpawnerContrMode` 单独不决定行为，必须与 `bNeedSpawnerManager` 联合判定**

> ✅ **已固化为门禁与工具**（避免下次重新踩/重新查）：
> - **编译期**：monster 域落地工具链的 **L6 门禁** —— spawner 配置段若同时出现
>  `bNeedSpawnerManager=False` + `SpawnerContrMode=SpawnerManager` → **ERROR 拦截**（回归 `tools/test_spawner_l6_gate.py`，9 例含字符串/枚举名写法）。
> - **验收期**：`ugc-workflow-monster/tools/spawner_log_check.py <DS FullLog>` —— 聚合 `Manager::Init` 次数与按 label 的 `SpawnMob` 次数，
>  判定某刷怪点是否"关卡加载即自刷"；`--expect <label>=<次数>` 逐条对账（0 = 期望不刷）。

> 这条源码**闭合了 monster 域 `spawner-catalog.md` §S1.1 的 `UNVERIFIED`**：此前"`None`/`MaxCountLimit` 下关卡加载即自刷"是推断，现升为源码实证。

---

## 5. 误判速查

| 误判 | 实际 |
|------|------|
| 刷新由 GameMode 触发 | 仅 `Event`/`FunctionCall` 两档可能；`None` 档纯 Actor 自驱，载具更是无档位 |
| 刷新管理器 = 场景里的"全局单例" | 它是 `logic-placement.md` §1 的**独立 Manager Actor** 路径（策划手摆 / 跨模式复用），不是 GameMode 替代品 |
| 摆放和刷新是一件事 | 三层分离：scene 摆点位 / 域配内容 / 平台定触发 |
| 物资刷新和刷怪是两套机制 | **触发层完全同构**（同三态枚举 + 同 `Init()` 分支），只有内容配置不同 |
| 载具刷新器也要配启动方式 | 场景 Actor 刷新器**没有这个字段**，摆放即刷 |

---

## 6. 端与网络

- 两个管理器构造：`bNetLoadOnClient = 0; bReplicates = 0;` → **纯 DS 对象**，客户端不加载
- 载具刷新器：`SetReplicates(true)`，但 `BeginPlay` 内有 `IS_SERVER` 守卫
- 全部刷新动作 **S 端专属**（所有 `StartSpawnerManager` / `SpawnMob` 注释均标"生效范围 服务器"）

<!-- 依据 UGCMobSpawnerManager.cpp:9-11、UGCItemSpawnerManager.cpp:8-10、UGCVehicleRefresher.cpp:26 -->

---

## 7. 引用

- 刷怪点字段 / 波次配置 / 运行时刷怪 API：`scene-spawn.md`
- 逻辑归属三路径判定：`logic-placement.md` §1
- 载具三条刷新路径：`ugc-workflow-vehicle/knowledge/vehicle-refresher.md`
- 点位摆放纪律（贴地 / 边界 / 批量黄金流）：`{KNOWLEDGE_ROOT}/modules/scene/scene.md` + `batch-level-setup.md`
