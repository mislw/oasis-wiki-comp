---
name: careat-turret-base-class-plan
description: CarEat 炮塔改「一塔一蓝图 + 公共 Lua 基类」（抄赤壁模式）的方案、分工、迁移顺序与风险，2026-12-04 定案未开工
metadata:
  node_type: memory
  type: project
  originSessionId: f9ca26ab-d1c9-48e9-8241-799a9ef5e38a
  modified: 2026-12-04T10:10:43.003Z
---

2026-12-04 定案：炮塔从「一个 Pawn 管七种塔」改成「一种塔一个蓝图（整塔资产）+ 公共 Lua 基类」，照赤壁「一种塔一个蓝图 + 对应技能」的做法。用户明确要求先做基类、后续按它扩展；但当场说了「你先别动」，所以一行代码没改。

**为什么要改**：现在 `BP_CarTurretPawn`（父类 `BP_UGC_GenericMobPawn_Base_C`，Lua 1310 行）一个类服务 7 种塔，模型/动画/朝向/特效全靠 `TurretMeshPathsByType`、`TurretDirAnimByType`、`TurretYawByType`、`TurretMuzzleFx` 这类表按 `nTurretType` 分支；车上的炮位只存一个 int。后果：塔没有"实体"，模型是 Lua 运行时 `SetTurretType` 挂的，离开运行时在编辑器里什么都不是；专属参数越加越乱（喷火塔已经开了 `TurretFlameXxx` 全局名的坏头）。见 [[careat-turret-add-type-sop]]。

**目标结构**：
- 蓝图：每个塔一个蓝图，自带 SkeletalMesh + AnimBP + `InitialPersistEffect`（技能），参数用蓝图变量/DataAsset。新塔做法 = 复制一个塔蓝图换网格换参数 → 表加一行。
- Lua：`Script/Common/TurretBase.lua` 放公共逻辑——转向/甲板倾斜/炮管俯仰、索敌、锁定、开火节拍、模型动画特效、复制字段；子类只提供 profile 表（模型/动画/朝向/特效路径）和钩子（`OnFire`、`UpdateSpecial`、`IsFlameTurret` 之类）。

**两条硬约束**：
1. 通用数值（射界/索敌半径/CD/倍率/连发数）继续走 `Car_Turret` 表按 Type 读，别搬进蓝图，否则调一次平衡要开 7 个蓝图。
2. 公共逻辑必须抽基类，不能复制 7 份；否则后期最痛。

**技术坑（动手前先记住）**：
- `BP_CarTurretPawn.lua` 里 `ReceiveBeginPlay`、`ReceiveTick` 用了 `BP_CarTurretPawn.SuperClass.xxx(self)`（第 235、369-370 行）。纯 Lua 基类模块没有 `SuperClass`，所以子类壳要自己先调 `ClassName.SuperClass.xxx(self)`，再调 `Base.xxx(self)`，基类里不能留 SuperClass 调用。
- UGC Lua 绑定可能只枚举返回表的 key，不能依赖 `setmetatable({}, {__index=Base})`。子类要用 `for k, v in pairs(Base) do T[k] = v end` 复制函数，再覆盖自己的。
- 迁移顺序：闪电塔先做样板（它本来就在原型阶段，顺手验基类）→ PIE 验证 → 再逐个迁 1/2/3 号塔。老类在样板跑通前保持原样，避免没验证就动三种在用的塔。

**Why**：用户要的是后期加塔、换模型、挂技能都别再改同一个大脚本，也别让没验证的重构把 1/2/3 号塔搞坏。
**How to apply**：接到"做基类/重构炮塔"的任务时，先按上面的蓝图+Lua 分工做闪电塔样板，改完必须 PIE 验证转向/开火/喷火/动画四项，再谈迁移老塔。

相关 [[careat-turret-add-type-sop]]、[[careat-turret-lightning-skill]]。
