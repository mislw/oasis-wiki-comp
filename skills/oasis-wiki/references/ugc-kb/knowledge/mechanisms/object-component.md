---
source_type: methodology
module: ugc-gameplay/mechanism
title: 对象与组件操作（加载族/创建族/生命周期/Attach 三件套/弱指针）
---

# 机制：object-component（对象与组件操作）

> 引用方：全域（加载资产/生成 Actor/挂接/组件查询）。解决「找类/加载资产/创建对象/挂接/判型/生命周期」的底层操作问题。

---

## 1. 加载族（UGCObjectUtility）

| API | 说明 |
|-----|------|
| `FindClass(InClassName)` / `LoadClass(InClassPath)` | 同步找/加载 UClass（`/Game/.../BP_X.BP_X_C` 格式带 `_C`） |
| `AsyncLoadClass(Path, Callback, Self)` / `AsyncLoadObject(Path, Callback, Self)` | 异步版（回调式，非 PromiseFuture） |
| `FindObject(InObjectName)` / `LoadObject(InObjectPath)` | 非 UClass 资产（音效/贴图/表） |
| `LoadObjectBySoftPath` / `AsyncLoadObjectBySoftPath` / `MakeSoftObjectPath` | 软引用族 |
| `NewObject(Outer, InClass, InObjectName)` | 运行时创建 UObject |
| `NewStruct(InStructName, ...)` / `NewStructAsTable(...)` | 构造脚本结构体（AsTable 版返回 table） |
| `GetClassDefaultObject(Class)` | **取 CDO**（类默认对象——读默认配置的标准入口） |

### ⭐ 蓝图变量实例覆写静默失败（CPF_DisableEditOnInstance）

`blueprint_add_member_variable` 创建的变量默认 PropertyFlags 常含 **CPF_DisableEditOnInstance(0x10000)**——
关卡实例上 `setattr`/`set_property` 写入**不报错但读回恒 CDO 默认值**（实测：写 TeamID=2 读回 1）。
编辑器默认 flags 形如 65541 = Edit(1) | BlueprintVisible(4) | DisableEditOnInstance(0x10000)。

修法（**低层备用例外**：变量描述数组整体写回被 MCPPropertyGuard 拦 + clone 坑，故保留活视图直改；正规属性写入一律走 ObjectToolset）：

```python
bp = ue.load_object(ue.find_class('Blueprint'), '<蓝图路径>')
for v in bp.NewVariables:
  if str(v.VarName) == '目标变量':
    v.PropertyFlags = int(v.PropertyFlags) & ~0x10000  # 低层例外：活视图直改，保留 Edit|BlueprintVisible
ue.compile_blueprint(bp); bp.save_package()  # 然后实例覆写并回读验证
```

> ⭐ 常规属性赋值规范单源：`agent-profiles/skills/ugc-basic-editor-ops/knowledge/property-write-toolset.md`
> ——一律 ObjectToolset `SetProperties`（含标量）；保留例外 = "独立 struct 值构造" + "**回读证实**写不动的个案字段"（⛔ 不要按 schema 预判，见 `property-write-toolset.md §5.4`）。

> 场景：需要关卡里按实例配不同值（如场景摆两份同蓝图各配不同队伍号）。仅 CDO 级统一默认值则无需处理。

## 2. 判型与查询

```lua
UGCObjectUtility.IsObjectValid(InObject)   -- 判活（替代直接 ~= nil，防悬空）
UGCObjectUtility.IsA(InObject, InClass)    -- 实例判断
UGCObjectUtility.ClassIsChildOf(Test, Parent) -- 继承链判断
UGCObjectUtility.GetObjectsOfClass(Class, bIncludeDerived) / GetObjectsWithOuter(Outer)
UGCActorComponentUtility.GetAllActorsOfClass(WC, ActorClass) / GetAllActorsWithTag(WC, Tag)
UGCActorComponentUtility.HasAuthority(InActor) -- 权威判定（双端）
```

## 3. 生命周期（GC 安全）

```lua
UGCObjectUtility.MarkAsGarbage(InObject)         -- 标记可回收（主动放弃引用）
UGCObjectUtility.MakeWeakObjectPtr(Obj) / GetObjectFromWeakObjectPtr(Ptr) / IsWeakObjectPtrValid(Ptr)
UGCObjectUtility.RemoveReferencedObject(Object)     -- 移除强引用
```

> 长列表缓存 Actor/Widget 用**弱指针**存（防 GC 悬空崩溃）；对局结束时对自建对象 MarkAsGarbage。

## 4. Actor 与组件（UGCActorComponentUtility）

> ⭐ 挂接的**机制层规则**（Movable 前置 / Socket 来源 / EAttachmentRule 语义 / 碰撞陷阱 / 位置采样滞后）见 `collision-overlap.md` §3——本节只留 API 速查。

```lua
-- 生成/销毁（服务器）
SpawnActor(WC, ActorClass, Location, Rotation, Scale3D, Owner)  -- 6 形参（Owner 可选，Scale3D 必传 {1,1,1}）
DestroyActor(InActor)
-- 动态组件（服务器）
CreateAndRegisterComponent(InComponentClass, InOuter, InComponentName) -- 运行时注册组件（monster 域加灯/组件的底层）
DestroyComponent(InActor, InComponent)
-- 挂接三件套（服务器）
AttachToActor(InActor, InAttachTo, LocationRule, RotationRule, ScaleRule, InSocketName)
AttachToComponent(InActor, InAttachTo, ..., InSocketName, bWeldSimulatedBodies)
DetachFromParent(InComponent, bMaintainWorldPosition, bCallModify)
-- 变换
GetActorTransform / SetActorTransform(InActor, InTransform)   -- Set 服务器
GetSceneComponentWorldTransform(InSceneComponent)
-- 组件查询（双端）
GetRootComponent / GetComponentsByOwner / GetComponentsByClass(Actor, Class) / GetComponentsByTag(Actor, Class, Tag)
-- overlap（组件级）
GetOverlappingActorsWithPrimitiveComponent(PrimComp, Transform, ObjectTypes, ActorClassFilter, ActorsToIgnore)
```

### 4.1 玩家可挂接 Socket（官方配置实证， ）


**可挂接插槽只有 3 个**，来自 CDO 的 `MeshSocketSelectorConfig`（TArray，3 项）：

| Socket | 语义 | 典型用途 |
|---|---|---|
| `head` | 头顶 | 头顶图标/标记 |
| **`spine_01`** | 脊椎/躯干上部 | **背旗/背包/背后挂件** |
| `calf_r` | 右小腿 | 脚踝挂件 |

- struct 字段：`{Object, bUsePartType, PartType, Socket, Offset(FTransform)}`——`Offset` 可微调挂件的相对位置
- ⚠️ **不能从 CDO 反查骨骼**：CDO 的 `Mesh` 实为 `CharacterMesh0`（SkeletalMeshComponentBudgeted），其 `SkeletalMesh` 为**空**——角色是运行时部件化 Avatar 装配，CDO 上没有固定 SkeletalMesh。`MeshSocketSelectorConfig` 是唯一可靠来源
- ⚠️ `PlayerAttachActorConfigs` / `AttachActors` / `AttachActorUniqueKey` 看似现成的「玩家挂接物」配置通道，但**无 Lua API**（RAG 查无、`find_struct` 找不到定义），属引擎/蓝图侧内部配置，不要指望它
- ⭐ 上述 3 槽是**业务挂接官方通道**；挂骨架其它具名 Socket（背人 `BodyCarrySocket`、手部 `Throw_Socket`、头盔 `HelmetSocket`、相机锚 `FirstPersonCameraPoint` 等）走下方 AttachToActor 同款写法传对应 SocketName 即可——主角常用槽速查：pawn 域 `ugc-workflow-pawn/knowledge/attach-sockets.md`

**官方实证写法**（`template::TestRequire3` 官方 AutoRobotAPITest）：

```lua
-- 挂到背上
UGCActorComponentUtility.AttachToActor(
  self, CarrierPawn,
  EAttachmentRule.KeepRelative, EAttachmentRule.KeepRelative, EAttachmentRule.KeepRelative,
  "spine_01"
)
local Parent = self:GetAttachParentActor()     -- 校验挂接结果

-- 掉落（Detach 收组件不收 Actor，必须先取根组件）
local RootComp = UGCActorComponentUtility.GetRootComponent(self)
UGCActorComponentUtility.DetachFromParent(RootComp, true, true) -- bMaintainWorldPosition=true 保持世界位置
```

## 关联机制

- `scene-spawn`：SpawnActor 的刷怪/刷物应用；`payload-escort`（gamemode）：AttachToActor 运载
- `camera-view`：GetAllActorsOfClass 等相机
- `backpack`：NewStruct 与 DefineID 实例化
- `gamepart-access`：Actor/组件访问的 GamePart 层包装
