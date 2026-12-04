---
source_type: methodology
module: ugc-gameplay/mechanism
title: 受控 SpawnActor/LoadClass 子 Actor 生成（源码精度版）
meta:
evidence_依据 引擎源码实读（源码未随包提供，结论已内联）
 verified_at: 
---

# 机制：spawn-actor-loadclass（运行时 Actor 生成与类加载）

> Lua 侧运行时**加载类**与**生成 Actor** 的全链源码语义。选型：静态摆场 → 场景编辑器摆放；运行时动态生成 → 本篇。
> 刷怪三件套（怪物专用）见 `scene-spawn.md`；本篇是通用 Actor 生成。

---

## 1. LoadClass 家族（UGCObjectUtility.lua:60-133 源码）

| API | 底层 | 特点 |
|-----|------|------|
| `UGCObjectUtility.LoadClass(InClassPath)` | `UE.LoadClass(规范化路径)` | **主入口**。路径=右键资产 Copy Reference；路径 nil 时 print_dev 后仍继续（返回 UE 层错误） |
| `UGCObjectUtility.FindClass(InClassName)` | `ScriptGameplayStatics.FindClass` | 短类名（如 `"BP_MyActor_C"`），无路径 |
| `UGCObjectUtility.AsyncLoadClass(InClassPath, Callback, Callback_self)` | `CommonUtils:AsyncLoadClass(GameState, ...)` | **异步**加载，完成后回调携带类引用；`Callback_self` 兼容冒号/点号两种函数定义 |
| `UGCObjectUtility.LoadObject(InObjectPath)` | `UE.LoadObject` | 加载非类对象（材质/曲线/数据资产）；比 FindObject 快（不走全包检索） |
| `UGCObjectUtility.FindObject(InObjectName)` | `ScriptGameplayStatics.FindObject` | 按对象名遍历所有包——**性能差**，冲突时警告并返回其一 |

- LoadClass 失败返回 nil——**必须判空再用**（SafeBox 官方样板：LoadClass FAILED → logE + return）。
- 路径规范化：`GetNormalizedObjectPathAndPrintError` 统一处理 + 出错打印。

## 2. SpawnActor 主 API（UGCActorComponentUtility.lua:13-23 源码）

```lua
local Cls = UGCObjectUtility.LoadClass("UGCmap.BP_MyActor_C")
local A = UGCActorComponentUtility.SpawnActor(
  self,          -- WorldContextObject（nil 时 fallback UGCGameSystem.GameMode）
  Cls,
  {X=0, Y=0, Z=100},    -- Location
  {Pitch=0, Yaw=0, Roll=0},-- Rotation
  {X=1, Y=1, Z=1},     -- Scale3D（默认 Vector(0,0,0) 会塌缩！务必显式传 1）
  self)          -- Owner
```

源码事实：
- 内部 = `ScriptGameplayStatics.SpawnActor(WorldContextObject, ActorClass, Location, Rotation, Scale3D, Owner, ESpawnActorCollisionHandlingMethod.AlwaysSpawn)`——碰撞处理**硬编码 AlwaysSpawn**（无视碰撞，直接落在给定位置）；
- `UGCGameSystem.SpawnActor`（lua:705）**已废弃**，注释指向 UGCActorComponentUtility.SpawnActor；
- C++ 层（ScriptGameplayStatics.h）：`SpawnActor(WorldContextObject, Class, Location, Rotation, Scale3D, Owner, CollisionOverride, LevelContextObject)`；另有 `SpawnActorByLocationAndRotator`（无 Scale）与 `SpawnActorByTrans(..., bUseDeferedSpawn=true)`——**C++ 默认延迟生成**。

## 3. ⭐ 受控生成范式：Deferred 两段式（UGCAirDropManagerSystem.lua:103-129 官方实装）

先生成未初始化的 Actor → **在 Finish 前设置任意属性** → Finish 落世界（BeginPlay 在 Finish 时才触发）：

```lua
local SpawnTransform = CreateStruct("Transform")
SpawnTransform.Translation = DroppingLocation
SpawnTransform.Rotation = { Roll=0, Pitch=0, Yaw=0 }
SpawnTransform.Scale3D = { X=1, Y=1, Z=1 }

local Box = GameplayStatics.BeginDeferredActorSpawnFromClass(
  UGCGameSystem.GameMode, UE.LoadClass(ClassPath),
  SpawnTransform, ESpawnActorCollisionHandlingMethod.AlwaysSpawn, UGCGameSystem.GameMode)

Box.AirDropID = ID     -- ← 生成后立即可写属性（Replicated 字段在首次同步前就位）
Box.DroppingSpeed = DroppingSpeed
Box.bIsSuperAirdrop = false -- ...（官方样板一口气设 10+ 字段）

GameplayStatics.FinishSpawningActor(Box, SpawnTransform) -- ← Finish 后 BeginPlay/网络同步启动
```

**何时用 Deferred**：生成的 Actor 的 BeginPlay/构造脚本依赖某些实例参数时（普通 SpawnActor 时 BeginPlay 可能早于你写参数）。官方空投全链是标准答案。

## 4. 配套生命周期

| API | 源码语义 |
|-----|---------|
| `UGCActorComponentUtility.DestroyActor(InActor)` | `K2_DestroyActor()` + IsValid 守卫（无效时 WARNING 不崩） |
| Owner 链 | SpawnActor 的 Owner 参数决定归属；Owner 销毁**不会**级联销毁子 Actor（需自行管理，如监听 Owner 消息清理） |
| `UGCGameplayTaskSystem.General.SpawnActor`（lua:160-176） | GameplayTasks 框架异步生成任务（`/Script/GameplayTasks.GameplayTask_SpawnActor`），AI/任务链用 |

## 5. 端职责与坑

- **SpawnActor 双端可调**（注释"服务器&客户端"）——但生成的 Actor 是否网络同步由**类的 bReplicates** 决定；DS 专用玩法实体应在服务器生成；
- **Scale3D 默认 (0,0,0)**：Lua 包装不补默认值，漏传=零缩放不可见；
- AlwaysSpawn = 不做位置合法性检测（可能卡进墙）——需要落点合法用 Deferred + Finish 前自检，或引擎 `AdjustIfPossibleButAlwaysSpawn` 等枚举（C++ 支持但 Lua 主包装未暴露）；
- LoadClass 是同步阻塞加载——大蓝图在 DS 启动期批量 Load 会拉长加载时间，运行期热生成建议 AsyncLoadClass 预热；
- `FindClass` 短名可能撞名（不同包同名 _C），优先 LoadClass 全路径。

## 关联机制

- `scene-spawn.md`：刷怪三件套（怪物专用，内部即 Deferred 生成 MobPawn）
- `messaging.md`：生成后的跨模块通知（广播 `UGC.*` 消息）
- `object-component.md`：非 Actor 的 UObject 生成走 `NewObject`（ScriptGameplayStatics.h，Outer+Class+Name+Template）
