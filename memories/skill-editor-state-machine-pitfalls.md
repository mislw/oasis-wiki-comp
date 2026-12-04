---
name: skill-editor-state-machine-pitfalls
description: UGC 技能编辑器状态机与 UGCAskQ 实操坑：入口状态不能带 Sequence（崩DS）、迁移自动带事件、RPC 不传 FVector、MCP 已改 streamable HTTP
metadata:
  node_type: memory
  type: project
  originSessionId: 18f547db-47fd-4de0-8e58-8913eb95190f
  modified: 2026-11-09T06:32:06.946Z
---

2026-11-09 CarEat（吞噬战车）战车炮击技能实操结论，重做技能时必看：

**Why:**
- 带 Sequence 的状态设为入口 → 技能 OnApply 时 `UPersistEffectWithState::EnterState` 原生断言崩 DS（PersistEffectWithState.cpp:628）。官方标准结构：入口 Normal（无序列）-(PESkillEvent_Skill)-> CastSkill（序列）-(PESkillEvent_SequenceEnd)-> 技能退出（参照官方模板 BP_Skill_MGL、BP_Skill_SpawnFireWork）。
- `pskill_add_transition` 会自动创建一个类型正确的默认事件，再手动 add_transition_event 会变双事件；删除迁移/事件后 UID 重编号，每次操作前重读。
- 「发射抛体」Task 的 ProjectileClass 为空 = 静默不发射（最常见“没效果”原因）；Section 要拖到 0 秒。
- `UnrealNetwork.CallUnrealRPC_Multicast` 传 FVector 参数会把 DS 打崩（CallLuaUnrealRPC_Multicast 致命错误）→ 只传 int/float/bool/string，客户端重组向量。
- 1.39 编辑器 UGCAskQ 已改为 streamable HTTP（POST http://127.0.0.1:12463/mcp，Accept 带 text/event-stream，Mcp-Session-Id 复用），不是 SSE /sse；helper 脚本在 C:\Users\Administrator\.codex\tmp\mcp_call.mjs 和 pie_ctrl.mjs。PIE 启动必须 simulation_platform=mobile。
- 编辑器面板（状态列表/UMG 设计器）不随接口改动刷新 → 关页签重开；改完 .uasset 可靠生效 = 重启编辑器。

**How to apply:** 重做/做新技能先对照官方模板结构照抄状态机；用 pskill_* 接口批量配置时带 plan、每次增删后重读；教学场景让用户自己点 UI，MCP 只做只读排查。见 [[careat-car-anim-reference-asset-list]]。
