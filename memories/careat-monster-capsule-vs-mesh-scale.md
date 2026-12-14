---
name: careat-monster-capsule-vs-mesh-scale
description: CarEat 怪物索敌/命中都按胶囊（actor 原点），模型放大只改 Mesh 缩放，两者不联动
metadata:
  node_type: memory
  type: project
  originSessionId: 87abdc92-1b0c-45c6-8543-da4b71f103de
  modified: 2026-12-08T07:44:50.876Z
---

结论：炮塔索敌（`BP_CarTurret` / `BP_CarTurretPawn` 的 `FindTarget`）、炮弹追踪（`CarCannonShell` / `BP_TurretShell`）、伤害命中都基于 `K2_GetActorLocation()`（= CapsuleComponent 中心）和胶囊碰撞。模型大小只由 Mesh 的 `RelativeScale3D` 决定，胶囊尺寸是组件属性，不会跟着缩放。

典型例子 Elite_4：Mesh 缩放 15×，胶囊仍是半高 90 / 半径 24，瞄准点落在脚下，炮弹从身体穿过。

**Why:** 2026-12-08 用户发现大模型怪锁的是脚下小胶囊，查代码确认索敌/命中链路没有读模型包围盒。

**How to apply:** 修法三种：① 蓝图里直接改 CapsuleComponent 半高/半径，按 (新半高-旧半高) 上移 Mesh 相对 Z 让脚底贴地；② `MonsterBase` 里按 Mesh bounds 统一自动同步胶囊+偏移（适合多只怪都放大）；③ 不靠 Mesh 缩放，换原尺寸模型。注意 `BP_Monster_Car:EnforceMeshScale` 注释提到怪物系统运行时可能重置 Mesh 缩放，改蓝图缩放前先在 PIE 确认运行时实际缩放值。相关 [[careat-carcannon-autotarget-damage]]。
