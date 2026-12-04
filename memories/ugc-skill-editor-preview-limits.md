---
name: ugc-skill-editor-preview-limits
description: 技能编辑器预览看不到东西的四条原因（预览 Actor 只列预设、模型是运行时加载、选目标才有粒子、Lua 在预览不跑）与打开页签的正确姿势
metadata:
  node_type: memory
  type: reference
  modified: 2026-12-04T10:10:35.188Z
  originSessionId: f9ca26ab-d1c9-48e9-8241-799a9ef5e38a
---

在技能编辑器里"什么都看不到"通常不是资产坏了，是预览本身的能力边界。

1. **预览 Actor 只能选内置预设**：`SPreview Actor Setting` 里的 `Actor类型` / `施法目标蓝图` 只列几个内置项（默认人形 + `BP_UGC_GeneralStart`），不扫工程蓝图，选不到 `BP_CarTurretPawn` 这类自己的资产。
2. **模型是运行时加载的也看不到**：`BP_CarTurretPawn` 的网格由 Lua `SetTurretType` 在运行时按类型挂，编辑器预览不跑 Lua，就算选中也是空壳。同理，凡是"模型/特效路径写在 Lua 词串里"的 Actor，编辑器里都看不到它的真身。
3. **粒子任务要有选中目标才生成**：`PESkillTask_SpawnParticle` 的 `SpawnTarget = SelectTarget` 时，没选到目标就不生成；预览里要先把 `施法目标蓝图` 放一个靶子。
4. **技能 Lua 在预览里基本不执行**：`DoDamage` 里 `UGCGameSystem.IsServer()` 为假直接 return，所以靠 Lua + RPC 做的表现（比如电弧 `MulticastRPC_PlayLightningBeam`）在编辑器预览里永远不会出现。

**打开页签的正确姿势**：`ue.pskill_open_skill_asset(path, True)` 会打开并锁定目标技能，但技能编辑器窗口的页签不一定马上出现，要再调一次 `ue.update_ui()`（或重开一次）才会看到 `编辑<资产名>` 标签；它同时可能弹出一个独立的蓝图默认值窗口，那个不是技能编辑器面板。

**headless 限制**：这个 MCP 跑在 headless 模式，`desktop_mouse_click` 会被 `POLICY_DENIED` 拒绝，UE 编辑器又没有 UIA 树（`desktop_snapshot` 只有一个 window 节点），所以任何需要点鼠标的编辑器操作都得交给用户。

**Why**：用户在预览里看不到炮塔/特效时会以为资产做坏了，实际是预览不支持。
**How to apply**：要验证塔的技能/特效一律走 PIE；在编辑器里只核对时间轴、任务属性和资产引用。

相关 [[careat-turret-lightning-skill]]、[[ugc-pie-verification-pitfalls]]、[[skill-editor-state-machine-pitfalls]]。
