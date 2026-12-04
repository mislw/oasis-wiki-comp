---
name: careat-turret-lightning-skill
description: 闪电塔「炮塔做成技能、时间轴到点结算伤害」原型：Skill_Turret_Lightning 资产结构、DoDamage 链式伤害、电弧 RPC、资源登记与未完成项
metadata:
  node_type: memory
  type: project
  originSessionId: f9ca26ab-d1c9-48e9-8241-799a9ef5e38a
  modified: 2026-12-04T10:10:20.857Z
---

2026-12-04 做的原型（未开 PIE、未提交）：照星穹「武器做成技能、播动画时按时间点出伤害」的机制，把 CarEat 闪电塔（Type=4）做成一条技能。

**资产**：`/CarEat/Asset/Blueprint/Prefabs/Skills/Turret/Skill_Turret_Lightning`（由 `Skill_CarTurret` 复制，父类 `PESkillTemplate_Base_C`，槽位 `Skill.Slot.Slot0`，CD 2s）
- 状态：`Normal`（入口，无 Sequence）+ `CastSkill`（1.2s，有 Sequence）
- 三条任务轨（都是 `MovieScenePESkillTaskTrack`，没有动画轨）：
  - `PESkillTask_SelectTargets` 0–1.2s，Sphere 选择器，Interval 0.2
  - `PESkillTask_Lua` 0.3–0.45s，`ActivateFunction.FunctionName = 'DoDamage'`
  - `PESkillTask_SpawnParticle` 0.3–0.6s，`P_Turret_SDT_A_01`，`SpawnTarget = SelectTarget`

**脚本**：`Script/Blueprint/Prefabs/Skills/Turret/Skill_Turret_Lightning.lua`
- `DoDamage`：仅服务端；伤害取 owner 的 `GetShellDamage()`（战车攻击力 × 表倍率）；对选中目标逐个 `ApplyDamage`，然后最多再链 4 跳、每跳搜索半径 600，排除自己（`M.nSlot == nil`）和已打过的目标。
- 每跳调 `UGCGameState:MulticastRPC_PlayLightningBeam(Prev, M)` 画电弧。

**表现**：`Script/Blueprint/UGCGameState.lua` 末尾的 `MulticastRPC_PlayLightningBeam`，客户端在 `Prev` 位置 +100Z 生成 Beam 粒子 `P_Turret_SDT_C_02`，按两点距离/角度设旋转，`BeamTarget = {X=距离,Y=0,Z=0}`。

**登记**：`UGCLuaBindFiles.txt` 已加技能 Lua；`ReferenceAssetList.txt` 已加 `P_Turret_SDT_A_01`、`P_Turret_SDT_C_02`。

**已知缺口**：
- SDT 塔只有 Idle 动画（`.../Anim/SDT/UGC_SDT_Idle_A/B/C`），没有攻击动画，所以没有动画轨——「播动画的同时出伤害」要等美术。
- 技能还没挂到炮塔（需要 `InitialPersistEffect` 或 `UGCGameState` 侧 `UGCPersistEffectSystem.AddSkillByClass`）。
- 现有闪电塔的正式实现仍是炮弹链：`FireShell` 写 `nChainLeft/fChainRadius/tbChainHit`，`BP_TurretShell:ReceiveOnImpactBP` 调 `TryChain` 从爆点再发一颗（见 `D:\tools\careat-docs\炮塔新增与接表流程.md` 第 7 节）。技能版是并行的第二条路，用来验证「塔 = 蓝图 + 技能」这个方向。

**Why**：用户想确认星穹那套「技能驱动武器」能不能搬到塔上，并且倾向用它替掉塔里的手写开火逻辑。
**How to apply**：继续这个原型时先决定挂载方式（蓝图 `InitialPersistEffect` 还是运行时 `AddSkillByClass`），再开 PIE 验电弧/伤害；编辑器预览看不到炮塔模型和电弧，原因见 [[ugc-skill-editor-preview-limits]]。

相关 [[careat-turret-base-class-plan]]、[[careat-turret-add-type-sop]]、[[skill-editor-state-machine-pitfalls]]。
