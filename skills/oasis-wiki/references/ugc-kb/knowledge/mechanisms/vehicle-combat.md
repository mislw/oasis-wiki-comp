---
source_type: methodology
module: ugc-gameplay/mechanism
title: 载具战斗（冲撞伤害链路 / 撞击处理器 / 载具武器 / 交互物被撞）
meta:
 source_repo: 内部机制知识库（内容已内置于本包 knowledge/）
 source_path: 源仓库溯源（原始文档未随包提供，结论已内联于本文）
 generated_at: 
 evidence_mode: local-readonly-mainline + ugc-codewiki-wiki
---

# 机制：vehicle-combat（载具战斗）

> 载具作为**伤害来源/武器载体**的机制：冲撞伤害、自定义撞击处理、载具武器。驾驶/座位/上下车在 `vehicle.md`。
> 伤害结算通用规则（倍率/部位/护甲）见 `damage.md`（载具撞人伤害类型 = `VehicleDamage=4`）。

## 1. 冲撞伤害链路（主干语义参照）

```
DamageEvent（载具撞到 Actor）
 → UVehicleDamageComponent 判定 VehicleDamage
 → ModifyVehicleDamage（虚函数，主干侧伤害修改点）
 → 目标 HP 扣减
```
UGC 侧不直接改链路，通过下面的**撞击处理器映射**定制。

## 2. 自定义撞击处理器（BP_HitHandleConfigs ✅ 反射确权）

载具撞击对角色/怪物的伤害行为可按"**Actor 类 → 处理器**"映射定制：

| 步骤 | 做法 |
|---|---|
| ① 建处理器 | 新建蓝图继承 `UUGCVehicleDamageToAliveProcess`（通用角色撞击处理器） |
| ② 重写钩子 | `CalHitDamage`（算伤害）/ `ApplyImpluse`（施加冲击）/ `CalHitVelocity`（撞击速度口径） |
| ③ 注册映射 | 在 **`UUGCVehicleComponent.BP_HitHandleConfigs`**（`TArray<FUGCVehicleHitHandleSingleConfig>`，[Edit] 可编辑数组）里加"Actor 类 → 处理器"条目；`UUGCMVehicleHandle` 负责运行时缓存查找 |

- ✅ 确权（编辑器反射）：`schema:UUGCVehicleComponent` 输出 `BP_HitHandleConfigs : TArray<FUGCVehicleHitHandleSingleConfig>` [Edit]，同组件上还有 `ExplosionRadiusInner/ExplosionRadiusOuter/ExplosionDamageFalloff`（爆炸伤害双半径+衰减）与 `bCanBoostSpeed`（加速冲刺配置开关，见 `vehicle.md` §9）。
- 依据 codewiki/pc-ugc/game/runtime-character-ai-tasks.md:179-180,359,404-405。
- `[待验证]`：`FUGCVehicleHitHandleSingleConfig` 内部字段（编辑器 `schema:FUGCVehicleHitHandleSingleConfig`）；自定义处理器重写后对**玩家**是否生效（PIE 载具撞玩家/撞怪对照）。

## 3. 交互物被车撞（GetBeVehicleDamageSpeed_BP）

交互物（ActivityBaseActor 系）可响应载具撞击：

```lua
-- 交互物 Lua 内覆写，返回被撞判定
function BP_Xxx:GetBeVehicleDamageSpeed_BP(Vehicle)   -- 触发被撞的速度阈值判定
function BP_Xxx:GetBeVehicleDamagedCoefficient_BP(Vehicle) -- 伤害系数
```
依据 {AGENT_ROOT}/skills/ugc-workflow-interactive-actor/knowledge/interactable-reference.md:231-232。可做"车撞开路障/撞碎箱子"类玩法。

## 4. 载具武器

| 能力 | 用法 | SOURCE |
|---|---|---|
| 启用载具武器 | 载具配置 `EnableVehicleWeapon` | wiki《载具的创建和编辑》:60-101 |
| 座位武器 | `UGCVehicleSeatSystem.SetPassengerVehicleWeapon(Vehicle, Passenger, Weapon)`——给指定乘客座位挂武器 | 同上 |
| 武器禁用/切换 | 按座位武器配置面（数据结构等同 `VehicleWeaponConfig`） | wiki《载具模板配置》:62-124 |

开火/瞄准的行为拦截 → `player-controller.md` 钩子族；武器本体配置 → `contracts/weapon.contract.md`。

## 5. 与伤害体系的关系

- 载具撞人 = `VehicleDamage` 伤害类型（damage.md 的类型表）——吃通用倍率链（距离衰减不适用，部位伤害不适用）。
- 载具被打：走 `UGC_OnVehicleHPChangedDelegate` / `SetVehicleHP`（→ `vehicle.md` §6）；打载具的部位（轮胎）→ `SetWheelHP`（轮子有独立血量）。
- 载具爆炸对周边的伤害半径在 `UUGCVehicleComponent` 配置面（爆炸伤害半径，→ `vehicle.md` §3）。

## [待验证]

| 项 | 查证方式 |
|---|---|
| `BP_HitHandleConfigs` 资产结构 | 编辑器搜资产 → 导出 schema |
| 自定义处理器重写后对**玩家**是否生效（还是仅怪物） | PIE：自定义处理器 + 载具撞玩家/撞怪对照 |
| 载具撞载具的伤害路径是否走同一处理器 | PIE 实测 |
