---
source_type: methodology
module: ugc-gameplay/mechanism
title: 载具驾驶机制（上车/驾驶/血量/油量/座位）
---

# 机制：vehicle（载具驾驶）

> 引用方：竞速/大逃杀/沙盒/经营。解决「载具生成、上下车、驾驶操控、血量油量轮胎、座位」的选型问题。

---

## 1. API 族（4 库）

### UGCVehicleSystem（驾驶核心）

| API | 签名 | 生效范围 | 用途 |
|-----|------|---------|------|
| ⭐ 上车 | `EnterVehicle(Pawn, Vehicle, SeatType, IsForce)` | 服务器&客户端 | 进载具（仅普通角色） |
| 前进后退 | `MoveForward(Vehicle, Throttle)` | 客户端 | 每帧调用，Throttle ∈ [-1,1] |
| 传送 | `TeleportVehicleTo(Vehicle, Location, Rotator)` | 服务器 | 传送（勿 Spawn 后立即传） |
| 能否操控 | `CanDrive(Vehicle)` | 服务器&客户端 | 返回 bool |

### UGCVehicleSystemV2（实验性）

| API | 用途 |
|-----|------|
| `MoveTurn(Vehicle, Throttle)` | 转向（[-1,1]，左负右正），每帧调用 |

### UGCVehicleCommonSystem（血量/油量/轮胎）

| API | 生效范围 | 用途 |
|-----|---------|------|
| `SetVehicleHPMax` / `GetVehicleHPMax` | 服务器 / 双端 | 最大血量 |
| `SetVehicleHP` / `GetVehicleHP` | 服务器 / 双端 | 当前血量 |
| `SetVehicleFuelPercent` / `GetVehicleFuel` / `GetVehicleFuelMax` | 服务器 / 双端 | 油量 |
| `GetVehicleFuelConsumeFactor` / `IsDontConsumeFuel` | 双端 | 油耗系数/是否不耗油 |
| `SetWheelHP` / `GetWheelHP` | 服务器 / 双端 | 轮胎血量（WheelIndex 从 1） |
| `IsDontDamage` | 双端 | 是否无敌 |

### UGCVehicleSeatSystem（座位）

| API | 用途 |
|-----|------|
| `GetSeatNum(Vehicle)` | 座位数 |
| `ChangePassengerSeat(Vehicle, Passenger, SeatIndex)` | 换座（目标空） |
| `ForceChangePassengerSeat(Vehicle, Passenger, SeatIndex)` | 强制换座（目标有人） |

---

## 2. 关键规则

- `MoveForward` / `MoveTurn` 需**驾驶员所在客户端每帧调用**。
- 传送不要在 Spawn 后立即执行（等载具落地停稳），否则失败。
- 载具事件：`BP_UGCVehicleRefresherTool:AddVehicleDriveAwayEventListener(callback)` 监听载具被开走（刷新点工具）。

---

## 3. 组件三分体系（载具配置的入口）

载具功能按组件分三层配置（编辑器载具蓝图内 / 载具模板）：

| 组件 | 承载 | 说明 |
|---|---|---|
| `UUGCVehicleComponent` | 物理形状 / 座位配置 / 武器挂载 / 爆炸伤害半径 / 碰撞处理 / 全量属性 GetSet | 载具总控（`IVehicleAttrProxy` + `IUGCVehicleInterface`），属性读写统一走 `GetAttributeValueByName` 中间层。反射确权字段：`ExplosionRadiusInner/ExplosionRadiusOuter/ExplosionDamageFalloff`（爆炸双半径+衰减）、`BP_HitHandleConfigs`（撞击处理器映射数组，→ `vehicle-combat.md` §2）、`bCanBoostSpeed`（加速冲刺开关）、`AdditionalPhysicsShapes`（附加物理形状数组） |
| `UUGCWheeledVehicleComponent` | 发动机 / 转向 / 轮胎 / 差速器 | 轮式载具动力面 |
| `UUGCFloatingVehicleComponent` | 水面/飞行：最大速度 / 加速 / 转向角 | 浮动类载具（含通用水面/空中能力） |

依据 codewiki/pc-ugc/game/runtime-character-ai-tasks.md:175-177,391；wiki《载具编辑器》:26、《载具模板配置》:27-28。

## 4. 座位配置

- `UGCVehicleSeat` 组件：**蓝图内排列顺序即座位索引 0,1,2…**（跑 `GetSeatNum` 与索引一致）。
- `UGCVehicleSeatDataAsset`：座位模板；Seat Data 结构与经典载具 `VehicleSeat.Seats` 元素等同。
- 座位武器：数据结构等同 `VehicleWeaponConfig`，运行时 `UGCVehicleSeatSystem.SetPassengerVehicleWeapon`（→ §8 载具战斗）。
- 依据 wiki《载具模板配置》:62-124。

## 5. 下车（与上车对称）

```lua
UUGCVehicleFunctionLibrary.LeaveVehicle(Pawn, Vehicle) -- 与 EnterVehicle 同库静态方法
```
主干链路：`TryExitVehicle → ReqExitVehicle RPC → DoExitVehicle → FindProperLeaveLocation（主线程寻下车点）→ ClientSetLeaveVehicleLocation`。依据 codewiki runtime-character-ai-tasks.md:178；lua-api-wrappers.md:128。

## 6. 血量事件 / 无敌 / 自爆与重生

| 能力 | 用法 | SOURCE |
|---|---|---|
| 血量变化事件 | `UGC_OnVehicleHPChangedDelegate`（官方答疑给出的标准监听入口）；替代方案：DS 侧每秒 `GetVehicleHP` 轮询对比 |:24、官方答疑:24 |
| 血量 Get/Set | `UGCVehicleCommonSystem.GetVehicleHP(Vehicle) -> number`（**服务器&客户端**，RAG 确权）/ `SetVehicleHP(Vehicle, HP)`（服务器） | RAG api_index（high 样例） |
| 无敌 | `SetCanDamage(Vehicle, false)`（在 UGCVehicleSystemV2，实验性；查询 `CanDamage(Vehicle)`） | 官方答疑:24 + RAG 确权 |
| 上限 | `SetVehicleMaxHP` | codewiki runtime-character-ai-tasks.md:358 |
| 自爆状态 | `RequestsExplodeState`；销毁查询 `WasBeedestroyed` | 官方答疑:28 |
| 重生 | `UGCVehicleSystem.Respawn(...)` | 官方答疑:28（Lua 代码实证） |
| 刷新点监听 | `BP_UGCVehicleRefresherTool:AddVehicleEventListener(callback, context)`（生成）/ `AddVehicleDriveAwayEventListener(...)`（被开走），均服务器 | RAG 确权（ObjectLibrary 样例） |

主干语义参照：血量状态机 Normal→Broken→Exploding→Destroyed 四阶段广播 `VehicleHealthStateChangedDelegate`——UGC 侧经 `UGC_OnVehicleHPChangedDelegate` 消费，**是否区分阶段（Broken/Destroyed）[待验证]**（编辑器 Lua 搜委托名 → PIE 挂一次打印状态）。

## 7. 动力与属性调参

| 手段 | 说明 | SOURCE |
|---|---|---|
| `UGCAttributeSystem.SetGameAttributeValue` | 改载具速度属性（载具属性经 `IVehicleAttrProxy` 中间层，所有 Get 走 `GetAttributeValueByName`，支持运行时改） |、官方答疑；snippets/entity/D4-attribute-system.md:16-17,101-103 |
| `SetBoostModifier` | 加速倍率 | 官方答疑:24 |
| `MaxCanterAcceleration` | 加速度上限 | 官方答疑:24 |
| `ModifyWheeledVehicleMaxRPMScale` / TorqueScale | 极速/扭矩三维缩放。⚠️ **与 `PlayMusicRandomly` 连用有悬空崩溃坑**（SIGSEGV 0x610，全链路复盘见 experience） | 源仓库踩坑记录（未随包提供，结论已内联于本文）:17-51 |

- 属性 key 枚举名 `[待验证]`：查 `E_VehicleAttributeType` 或载具组件属性面板。
- 主干语义参照：弹射起步 `ELaunchControlState`、MaxRPM/TorqueScale/DragCoefficient 三维缩放 Rep 同步——UGC 侧只暴露上表入口。

## 8. 生成 / 销毁（V2 动态刷车）

```lua
-- 依据 codewiki/pc-ugc/game/lua-api-wrappers.md:174-178,237,329
UGCVehicleSystemV2.SpawnVehicle(VehiclePath, Location, Rotation, SnapFloor, IsForce) -- 实验性
UGCVehicleSystemV2.DestroyVehicle(Vehicle)
-- 底层：STExtraGameplayStatics.SpawnVehicleByPath
```
⚠️ Spawn 后**勿立即 TeleportVehicleTo**（等落地停稳，见 §2）。静态摆车用刷新器 `BP_UGCVehicleRefresher_Base`（wiki《载具刷新器》:19,25，含被开走事件）。

## 9. 能力边界（官方口径，防重复调研）

| 能力 | 状态 | 依据 |
|---|---|---|
| 加速冲刺（Boost） | ⚠️ **配置面有开关 `UUGCVehicleComponent.bCanBoostSpeed`**（反射确权 ）——载具蓝图里可开"是否允许加速冲刺"；但运行时动态触发弹射起步官方答复"目前不支持"（gap-c04 C1）。结论：静态配置可用，动态触发不支持 | 反射 + 官方答复 |
| 弹射起步/烧胎/原地掉头/陡坡停车 | ❌ 不支持（官方答复"这个目前不支持"）；主干有完整状态机但 UGC 无暴露 | gap-c04 C1（cjugcwiki+knowledge+case 全 0 命中） |
| 无人机/遥控侦察车/机器狗（远程遥控） | ❌ 暂不支持，上车接口对其无效 | gap-c04 C2 |
| 热气球/救援直升机/飞行器角色/大飞艇等**具体主干空中资产** | ❌ "和平的蓝图物件不一定兼容绿洲，老旧资源不在主版本，后续重做替代" | gap-c04 C3；踩坑记录 → `源仓库踩坑记录（未随包提供，结论已内联于本文）` |
| 通用水面/飞行能力 | ✅ `UUGCFloatingVehicleComponent`（与 C3 区分：缺的是具体资产，不是能力） | gap-c04 B1 |
| 载具皮肤带入绿洲 | ✅ 默认支持；阵营描边接口未暴露 | gap-c04 C8 |
| 轮胎印/漂移痕迹 | ❌ 无对应（UGC 的 TrailMark 是小地图路径绘制，非轮胎印） | gap-c04 C5 |

## 10. 网络现象（无接口，只有口径）

官方答复：**载具服务端一旦移动起来，DS 侧触发响应会延迟甚至丢失，事件响应换客户端做**。运动权威/距离降 Tick（`bEnableServerAuthorize`/`bEnableDistanceBasedTickScale`）为主干内部机制，UGC 不开放配置。依据 gap-c04 C7。

---

## 关联机制

- `damage`：载具血量走 `UGCVehicleCommonSystem`（非 GA 属性）；载具作为伤害来源 → `vehicle-combat.md`
- `vehicle-combat`：冲撞伤害/载具武器/撞击处理器
- `archive`：载具购买/改装持久化
- `scene-spawn`：载具刷新点（BP_UGCVehicleRefresherTool）
- `源仓库踩坑记录（未随包提供，结论已内联于本文）`：调参崩溃坑全链路
- `源仓库踩坑记录（未随包提供，结论已内联于本文）`、`vehicle-remote-control-unsupported.md`：能力边界踩坑
