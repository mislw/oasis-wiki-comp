---
name: careat-car-model-upgrade-2026-12
description: 外观/成长分离（nCarModelID/nCarGrowthModelID）、Car_Level 108 行每级增量、删 Car_Model 表、挂件 Parts 1~9 与炮位解锁 1/2/4/5/7/8、GM S_LevelUpCar；12-15/16 段落为历史
metadata:
  node_type: memory
  type: project
  originSessionId: 047e4f8d-bc1f-4433-b6cd-fd8e99f64a25
  modified: 2026-12-21T00:48:20.000Z
---

## 2026-12-18 最终口径（覆盖下面 12-15/16 旧段落）

- **外观与成长分离**：`nCarModelID` 是装备外观（只决定外观），`nCarGrowthModelID` 是成长档（决定尺寸/成长模型）；已获得属性永久生效，换车保留装好的炮塔。`UGCPlayerPawn` 复制 `nCarModelID / nCarProgressLevel / nCarGrowthModelID`；`UGCPlayerController:SetEquippedCarModel / ApplyEquippedCarModel`（`nGrowthID = CarModelConfig.GetModelIDByTier(CarLevelConfig.GetTier(self.nCarLevel))`；`bPlayFx and nGrowthID > Pawn.nCarGrowthModelID` 才播升级落车 FX，延时 `CarUpgradeFallTime + CarUpgradeSwapDelay` 再 `Pawn:SetCarModel(nModelID, nGrowthID)`）。
- **Car_Model 表已删**（uasset 删除），车型名来自 `Car_Level.LevelName`；车型/属性统一由 `Car_Level` + `CarModelConfig` 管，`CarModelConfig.GetRuntimeModel(nCarModelID, nCarGrowthModelID)`。
- `Car_Level` 108 行改**每级增量**（相邻差，含解锁车型奖励）；`AttType / AttValue` 每级增量。键：30/31 级 4660/174200、7295/304400；1/2/3 级 20/200、40/600、70/1400。跨键切换（2、31）用负增量清掉旧键。`att_add → att`、`hp_add → hp` 的映射只在 `CarLevelConfig.tbLevelAttrKeys` 做，不要全局改 `AttributeConfig`（它把 `att_add/hp_add` 当百分比）。
- 挂件：每级一个青铜件，`CarModelConfig.GetUnlockedParts(Model, nLevel)` 按 `(nLevel-1)%9+1`；炮位槽位解锁等级在 `GlobalConfig`（289~306）`nUnlockLevel = 1,2,4,5,7,8`，含 `PadOffset / szBone / fArcCenter / fArcAngle`。2 号车型用 `TankModel`（TK_Bind 坦克 + 9 个 Parts 1~9、履带 Track），其余 11 个用皮卡 `BaseCarModel`（PK_Bind，Parts 1~9）；`SizeFactor = 1+(nID-1)*0.2`；`TankPadOffsets` + `GetMountLocation(Mesh, szBone, PadOffset)` 先加 offset 再 scale/yaw（Pawn/PlatformTurret/TurretPanel 共用）。
- GM 新增「战车升一级」`S_LevelUpCar` 调 `AddCarExp`（`S_SetCarLevel` 是直接设级）。
- 坑：`uobject is not an UPackage` → `get_outer().package_is_dirty()`；运行中 PIE 缓存的 DataTable 是旧内存，改表 save→回读→重开 PIE；编辑器页签可能残留旧内存（外部还原磁盘后只同步改动列、save、回读、重开页签）。
- 未修：血量百分比 PIE clamp 1000；`HPBar_Small.lua:127` 报错不属本模块。

以下 2026-12-15/16 段落为历史口径。

2026-12-15 按策划案【战车】第 4 节「车型获取&属性增加」做了车型升级闭环（未提交 git）：

- 新表：`Asset/Data/Table/Car/Struct_CarModel` + `Car_Model`（12 行 `Model_1..12`），字段 `ID / ModelName / Quality / UnlockLevel / AttType / AttValue`；AttType 用 `|` 分隔属性库短名（如 `att|hp`），AttValue 同位置用 `|` 分隔数值。当前全是**占位数据**：青铜~永恒战车，UnlockLevel 1/10/19/.../100（每 9 级一档，对应 Car_Level 的 12 个名字），Quality 1..12，属性 att 30 递增 / hp 1500 递增。
- `CarModelConfig.lua`：12 阶视觉现由 `BaseCarModel` 按 `SizeFactor` 生成，颜色 1~12 阶各自对应（原 Models[1..2] 硬编码已替换）；新增 `LoadTable()/GetAll()/GetNextModelByLevel(nLevel)/Has()`，Get 会覆盖 szName/nQuality/nUnlockLevel/tbAttr。
- `UGCPlayerController.lua`：新字段 `nCarEquippedModel`（复制变量，进 GetReplicatedProperties 和 ARCHIVE_MEMBER_NAME）、`tbCarModelOwned`（进存档）、`tbCarModelAttr`；`AddCarExp` 升级后 `GrantCarModelsByLevel(nLevel,true)` 自动获得并自动装备最高新车型（播 CarUpgradeFX 落车再 SetCarModel）；`EquipCarModel/SetEquippedCarModel/ApplyEquippedCarModel`；`RebuildCarModelAttr` 把所有已获得车型属性累加进 `ApplyCarAttr`，**装备与否都生效**；`SyncCarModelsByLevel` 开局/读档/清档补发、修装备位、换车壳；`ServerRPC_EquipCarModel`（未拥有弹「未获得该车型」）。删掉了旧 `CheckCarTierUpgrade`/`SyncCarModelByLevel`。
- `MainUI.lua:UpdateCarInfo`：车型名取 `nCarEquippedModel`，下一车型和「再升 N 阶」改按 `CarModelConfig.GetNextModelByLevel`。
- `GM.lua`：新增「装备车型」`S_EquipCarModel`，`S_SetCarLevel` 改调 `GrantCarModelsByLevel`。
- PIE 实测（2026-12-15 RemoteDS + 客户端）：开局 1 级获得 Model 1（Attack 10+30=40，HealthMax 1200+1500=2700）；设等级 10 → 获得 2 号并自动装备，Attack 415 / HP 25500；设等级 19 → 获得 3 号，Attack 1225 / HP 66000；装备旧车型 1/2 后属性不变、Pawn 车壳与客户端 nCarEquippedModel 同步；装备未拥有的 5 号被拒；存档→篡改内存→读档恢复 Level=19/Equip=2/Owned=3；清档回到 1 级/Model 1。客户端 MainUI 实测显示「青铜战车 / 白银战车 / 再升9阶 / Attack 40」。客户端日志无本次新增 Lua 报错（HPBar_Small 的 `Event_UpdateOutScreen` 报错是既有问题）。

待策划确认：车型属性真实数值/属性类型/品质、策划案提到的「车型道具 object 表」未建、3~12 阶真实车壳模型（目前全复用皮卡）。

**2026-12-16 表字段对齐策划案④**：`Struct_CarModel`/`Car_Model` 字段改为 `ID / ModelName(FriendlyName=Name) / AttType(Att_Type) / AttValue(Att_Value) / Exp`，旧 `Quality`/`UnlockLevel` 删除；12 行 AttType=`att|hp`、AttValue 仍 `30|1500` 递增。`Exp` 是**累计战车经验**门槛，取原每 9 级解锁（1/10/19/…/100）对应累计经验 `0/16500/114000/365400/843600/1621500/2772000/4368000/6482400/9188100/12558000/16665000`（`CarLevelConfig.GetTotalExp` 算），未直接抄策划示例的 100/1000（占位且和 Car_Level 不匹配）。代码改为 `CarModelConfig.GetNextModelByExp/GetAll 按 nExp 排序`、`UGCPlayerController:GrantCarModelsByExp(nTotalExp)`（原 ByLevel 删）、`MainUI:UpdateCarInfo` 用 `GetTotalExp`+`GetLevelByTotalExp` 换算「再升 N 阶」、`GM:S_SetCarLevel` 同步。PIE 实测：1 级 owned={1} equip=1 atk=40 hp=2700；GM 设 10 级 → owned={1,2} equip=2 atk=415 hp=25500；DS 与客户端日志无本次新增 Lua 报错。

**2026-12-15 车型逐阶放大 + 换色**：`CarModelConfig` 用 `SizeFactor = 1 + (nID-1)*0.2` 生成 12 阶（1 阶 1×、2 阶 1.2× …… 12 阶 3.2×；最初 0.5 觉得太大改为 0.2），按它缩放 `MeshTransform`（Loc 与 Scale 都乘 k，使车体绕地面放大）、`BoxExtent`、`Capsule`；`TierTintColors` 对齐青铜→永恒 12 色。联动改动：`UGCPlayerPawn:GetCarSizeFactor()`；`CarCannonShell` 炮口偏移/弹体缩放乘 k，服务端 `EnlargeHitBox` 按 `HalfHeight + 165.4*k - 456` 向下加长碰撞盒（底边恒定离地 456）；`BP_TransformCar:InitCamera` Offset 与 SpringArmLengthAdditive 乘 k；`CarCamera.GetCameraTransform` 俯视距离乘 k；`CarUpgradeFX` 落车高度乘 k。0.5 口径下 PIE 实测 1/2/12 阶联动正常、无 Lua 报错；主炮射击未在 2 阶以上实际开火复测。`ApplyCarModelTint` 沿用 `CreateDynamicMaterialInstance(0, GetMaterial(0))` 设 `Color_Modifier`，炮塔/挂件不改色。

**Why:** 车型升级三行（升级/装备/属性生效）从进度表「未完成」变成可验收骨架，所有数值和外形都是占位。
**How to apply:** 策划给数值后只改 `Car_Model` 表；给外形后改 `CarModelConfig.Models[3..12]` 并登记 ReferenceAssetList；做车型 UI 时调 `ServerRPC_EquipCarModel`，展示拥有列表读 `PC.tbCarModelOwned`。

相关 [[careat-car-model-config]]、[[careat-car-upgrade-recon-2026-11]]、[[careat-attribute-library]]。

## 2026-12-22~23 补充
- 下一级预览：`Struct_CarLevel.LevelDesc` 108 行补齐，PIE 全量校验 `LVDS_PASS 108/108`。
- `Car_Level.NeedExp`、`Car_Forge.Atk` 改字符串走大数（[[careat-bignumber-2026-12]]）。
- 外观造型解锁/皮肤规则见 [[careat-skin-and-vehicle-panel-2026-12]]。
- 12-29 升级回满血（`ApplyCarLevelAttr(true)` → `SetHealth(HealthMax)`，未 PIE）见 [[careat-progress-2026-12-29]]。
