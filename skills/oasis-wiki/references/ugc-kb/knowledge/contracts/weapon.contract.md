---
name: contract-weapon
description: 枪械域对外契约（状态/消息/委托/接口）。HUD 弹药条、切枪栏、开火拦截等场景引用其 public 面，不碰枪械内部装配细节。owner=ugc-workflow-entity（weapon 域知识继任者）。
metadata:
 layer: knowledge-contract
 kind: contract
 entity: weapon
 owner: ugc-workflow-entity
---

# 枪械域契约

> **用途**：其他域/模块需要与枪械交互时读本文件，不需要读枪械域的完整知识。
> **范围**：只列**对外公开**的状态、事件、可调用接口。域内私有实现不在此处。

## 1. 公开状态（其他模块可读）

| 状态 | 获取方式 | 端 | 说明 |
|------|---------|-----|------|
| 玩家当前武器 | `UGCWeaponManagerSystem.GetCurrentWeapon(PlayerPawn)` | SC | 返回 `ASTExtraWeapon`，可能为 nil |
| 玩家当前武器槽位 | `UGCWeaponManagerSystem.GetCurrentWeaponSlot(PlayerPawn)` | SC | `ESurviveWeaponPropSlot` |
| 上一把使用的武器 | `UGCWeaponManagerSystem.GetLastUsedWeapon(PlayerPawn)` | SC | |
| 指定槽位的武器 | `UGCWeaponManagerSystem.GetWeaponBySlot(PlayerPawn, Slot)` | SC | |
| 武器的物品 ID | `UGCWeaponManagerSystem.GetWeaponItemID(Weapon)` | SC | 对应物品表中 ID |
| 武器名称 | `UGCWeaponManagerSystem.GetWeaponName(Weapon)` | SC | |
| 当前使用的弹药 ID | `UGCWeaponManagerSystem.GetCurrentUsingAmmoID(PlayerPawn)` | SC | |
| 武器数值（伤害/射速/射程/弹速/弹匣/后坐力/散布/换弹时间/冲量） | `UGCGunSystem.Get*(Gun)` | SC | 完整列表见 `knowledge/component-catalog/gun-system-catalog.md` |
| 武器管理组件 | `UGCWeaponManagerSystem.GetWeaponManagerComponent(PlayerPawn)` | SC | 需要更底层操作时用 |
| 武器配件列表 | `UGCGunSystem.GetWeaponAllAttachmentIDList(Gun)` | S | |
| 武器可用配件槽位 | `UGCGunSystem.GetAvailableWeaponAttachmentSocketTypeList(Gun)` | S | |

## 2. 公开事件（其他模块可监听）

### 2.1 全局消息（`UGCGenericMessageSystem.ListenRemoteMessage`，均 S 端、无 ListenedObject）

| 消息名 | 参数 | 典型用途 |
|--------|------|---------|
| `UGC.Weapon.Fire` | `Gun` | 开火计数、能量消耗 |
| `UGC.Weapon.StopFire` | `Gun` | 停火判定 |
| `UGC.Weapon.Reload` | `Gun` | 换弹期间禁用某能力 |
| `UGC.Weapon.BulletHit` | `Gun`, `Data: FBulletHitInfoUploadData` | 命中加分、掉落、连杀统计 |
| `UGC.Weapon.PostEquipWeapon` | `bIsEquip: boolean`, `Player: ASTExtraCharacter`, `Weapon: ASTExtraWeapon` | 按枪型校准玩家属性/移速/HUD |
| `UGC.Weapon.SwitchWeapon` | `NewGun`, `OldGun`, `Player` | 切枪时刷新 UI |
| `UGC.Weapon.ScopeIn` | `Gun` | 开镜时改灵敏度/UI |
| `UGC.Weapon.ScopeOut` | `Gun` | |

### 2.2 武器实例委托（需先拿到 `Gun`，`Gun.XxxDelegate:Add(fn, self)`）

| 委托 | 端 | 典型用途 |
|------|-----|---------|
| `OnBulletHitDelegate` | S | 自定义命中结算 |
| `OnCurBarrelBulletChangeDelegate` | C | 弹药 HUD 刷新 |
| `OnWeaponEquipDelegate` / `OnWeaponUnEquipDelegate` | SC | UI/属性切换 |
| `OnStartFireDelegate` / `OnStopFireDelegate` | SC | 开火状态机 |
| `OnWeaponReloadStartDelegate` | SC | 换弹进度条 |
| `OnShootTypeChangeDelegate` | — | 射击模式 UI |

完整委托表见 `knowledge/skill-reference.md` §3.4。

## 3. 公开接口（其他模块可调用）

### 3.1 发放武器（S 端）

```lua
-- 标准发枪三步
local addCount, defineIDs = UGCBackpackSystemV2.AddItemV2(PlayerPawn, weaponItemId, 1)
if defineIDs and #defineIDs > 0 then
  UGCBackpackSystemV2.EquipItemToAnySlotV2(PlayerPawn, defineIDs[1])
end
UGCBackpackSystemV2.AddItemV2(PlayerPawn, ammoItemId, ammoCount)
```

⚠️ 装备必须用 `defineIDs[1]`，不是 `weaponItemId`。不发弹药 = 打完初始弹匣就没子弹。

### 3.2 运行时改枪械数值（S 端）

```lua
local Gun = UGCWeaponManagerSystem.GetCurrentWeapon(PlayerPawn)
if Gun then
  UGCGunSystem.SetBulletBaseDamage(Gun, value)
  UGCGunSystem.SetShootIntervalTime(Gun, value)
  -- 其余 Set* 见catalog
end
```

### 3.3 无限子弹（S 端，三档互斥）

```lua
UGCGunSystem.EnableClipInfiniteBullets(Gun, true)  -- 无限弹药，无需换弹
-- 或 EnableInfiniteBullets（无限弹夹，仍需换弹）
-- 或 ForceReloadAndEnableInfiniteBullets
```

### 3.4 驱动开火/换弹/开镜（**C 端**）

```lua
UGCGunSystem.StartFire(Gun)
UGCGunSystem.StopFire(Gun)
UGCGunSystem.Reload(PlayerPawn)
UGCGunSystem.OpenScope(PlayerPawn, true)
UGCGunSystem.SetIsAutoAimEnabled(PlayerPawn, true)
```

⚠️ 这几个是 **C 端**，S 端调用无效。

### 3.5 槽位管理（SC）

```lua
UGCWeaponManagerSystem.SwitchWeaponBySlot(PlayerPawn, ESurviveWeaponPropSlot.SWPS_SubShootWeapon, true)
UGCWeaponManagerSystem.CurrentWeaponAttachToBack(PlayerPawn)
UGCWeaponManagerSystem.SetWeaponSlotVisible(PlayerPawn, Slot, false)
```

### 3.6 配件（S 端）

```lua
UGCGunSystem.CreateAndAddGunAttachment(Gun, attachmentItemId)
UGCGunSystem.RemoveGunAttachmentBySocketType(Gun, EWeaponAttachmentSocketType.OpticalSight)
UGCGunSystem.DisuseAllWeaponAttachmentsOnServer(Gun)
```

## 4. 本域依赖的外部契约

| 依赖 | 用途 |
|------|------|
| `backpack.contract.md` | 发枪/发弹药（`AddItemV2` / `EquipItemToAnySlotV2`）、货币购买 |
| `item.contract.md` | 武器物品/弹药物品/配件物品都是 Item |
| `player.contract.md` | 玩家属性校准、`PlayerPawn` 引用 |
| `projectile` 机制 | 自定义抛体本体制作 |
| `damage` 机制 | 伤害结算公式、部位伤害规则 |
| `attribute` 机制 | `*Wrapper` 推导属性、配件属性修改器 |
| `combat-skill.contract.md` | 武器技能绑定 |

## 5. 明确不对外提供

| 不提供 | 替代方案 |
|--------|---------|
| 直接改武器蓝图 CDO 的运行时接口 | 用 `UGCGunSystem.Set*`（改实例）或物编改 CDO（改类） |
| S 端强制某玩家开火 | `StartFire` 是 C 端，需走技能或客户端逻辑 |
| 查询"这把枪能装哪些配件"（初始化阶段） | `GetAvailableWeaponAttachment` 需武器加载完成后调用 |
| 抛体的飞行/命中表现控制 | 归`projectile` 机制 |

---

来源：`LuaHelper/Source/Lua/ugc/UGCAPI/` 下UGCGunSystem / UGCWeaponManagerSystem / UGCGenericMessageSystem；
`LuaHelper/Source/ShadowTrackerExtra/Weapons/STExtraShootWeapon.lua`；
`AIGC_RogueShooting/Script/Blueprint/UGCPlayerPawn.lua`。