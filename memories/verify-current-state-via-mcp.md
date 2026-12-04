---
name: verify-current-state-via-mcp
description: 项目数值/配置/资产状态以 MCP 实查编辑器为准，旧对话和记忆只当线索，避免过期结论误导
metadata:
  node_type: memory
  type: feedback
  originSessionId: a22b3d88-ef9f-42aa-8fbe-07f5e1540b4e
  modified: 2026-11-24T02:39:49.217Z
---

用户 2026-11-24 明确要求：后续涉及项目现状（攻击距离、技能范围、碰撞参数等）先通过 MCP 实查当前编辑器/资产，不要直接引用旧对话或记忆里的旧值。

**Why:** 记忆和之前的对话会过期。例：行为树攻击距离记忆里是 450，实际已改成 650，照旧值给建议会误导。

**How to apply:** 回答前用 UGCAskQ MCP 读当前资产/蓝图/运行时数据；旧对话和记忆只用来定位文件和线索，结论以实查为准。MCP 读不到时说明情况，再退到 PIE 实测，不拿旧结论凑数。相关 [[careat-car-movement-and-collision]]、[[oasis-context-locations]]。
