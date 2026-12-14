---
name: careat-flame-fx-range-tiers
description: CarEat 喷火塔火柱按射程分四档粒子，TurretFlameRadius 改档即换，含粒子复制与校验方法
metadata:
  node_type: memory
  type: project
  originSessionId: 12efa539-d2a2-4739-ab3e-49caf678acb2
  modified: 2026-12-08T10:16:13.387Z
---

CarEat 喷火塔（Type=3）的火柱长度原本写死在粒子资产里，`TurretFlameFxScale` 只改粗细。2026-12-08 按方案 A 做成四档，射程一改特效就换。

- 四份粒子在 `Asset/Particles/Turret/`：`P_Turret_PHT_A_Len400/600/800/1000`，火柱发射器（Emitters[1]、Emitters[2]）的 `StartVelocity` 上限分别是 300/275、450/412.5、600/550、750/687.5，其余参数（寿命、粒径、材质）完全一样，所以火柱变长不变粗。
- `BP_CarTurretPawn.lua` 的 `TurretFlameFxByRange`（按 fRange 升序）+ `GetFlameFxPath()`：取不小于 `TurretFlameRadius` 的最近一档，超过 1000 用 1000 档；`StartFlameFx` 用它取路径，路径变了会重建粒子组件。
- 加档位只需新建一份粒子 + 往 `TurretFlameFxByRange` 插一行 + 登记 `ReferenceAssetList.txt`。
- 改 `StartVelocity` 要同时写 `MaxValue`、`MaxValueVec` 和内置 `Table.Values[0]`（它是 FDistributionLookupTable，只改 MaxValue 不生效）。
- **复制粒子资产的坑**：`ue.duplicate_asset` 在这个构建里只建出空 Package（落盘 1KB 空资产，还占住名字，Delete/Move/rename 都清不掉）。正解是资产工具集 `Duplicate`，`NewPath` 必须带 `.资产名`，例如 `{'Path':'/CarEat/.../P_Turret_PHT_A_Len800.P_Turret_PHT_A_Len800','NewPath':'/CarEat/.../P_Turret_PHT_A_Len1000.P_Turret_PHT_A_Len1000'}`。
- 校验有没有真写进 uasset：粒子的包围盒是固定值，不随速度变，不能拿来验；直接扫 uasset 二进制里 `struct.pack('<f', 速度值)` 的出现次数最可靠（每份文件里出现 3 次即 MaxValue/MaxValueVec/Table.Values 都改了）。

数值目前仍在 `GlobalConfig.lua`（`TurretFlameRadius/Arc/Time/Interval`），还没迁进表；方案见 `D:\tools\careat-docs\喷火塔射程与特效同步方案.md`。相关 [[careat-turret-shell-fx]]、[[careat-turret-skill-spec-2026-11]]。

## 2026-12-08 喷火伤害判定改成火柱体

用户反馈"喷到了没伤害、像是只打一个"。实测 `DealFlameDamage` 本来就是循环打所有目标（两只怪放 300/700 都各掉 75 血），真正的问题是按 30° 扇形（半角 15°）判定，火柱画面很粗，怪稍微偏一点就漏掉。

- `DealFlameDamage` 改成圆柱判定：沿炮塔前向 `TurretFlameRadius`（800）长、横向 `TurretFlameWidth`（180）以内都吃伤害，`TurretFlameArc` 只留给索敌。
- PIE 实测四组：横向 100 命中、170 命中、300 漏、纵向 900 漏，符合预期。
- 一次喷火 5 秒、每秒 1 跳，每跳 15（攻击力 10 × 150%），整轮 75 伤害。
