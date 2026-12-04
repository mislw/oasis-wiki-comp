---
name: feature-reference-order
description: 做功能的参考顺序：先官方 wiki 模板/示例，再睿哥(HeQirui)的做法，两者都没有示例才自己设计
metadata:
  node_type: memory
  type: feedback
  originSessionId: 485bb6b7-e572-4780-b0cc-3e27a6f91a0a
  modified: 2026-11-19T03:20:21.782Z
---

用户 2026-11-19 明确要求：**做功能优先参考官方 wiki 的模板/示例，其次参考睿哥(HeQirui)的做法，都没有示例的情况下再自己设计实现。**

**Why:** 官方 wiki 是引擎侧口径，照做最稳、后期升级/打包风险最低；睿哥是项目里被认可的写法基准；自己设计的方案容易和引擎约定冲突（CarEat 炮塔的 CopyProjectile 参数、资源路径写法都是踩过才知道）。

**How to apply:**
1. 动手前先搜 `~/.claude/skills/oasis-wiki/references/wiki/*.md`（用 rg 定位，别整篇读），关键词用功能名 + 类名/API 名 + 同义词。
2. 再搜睿哥同类型实现，路径写法按 [[heqirui-asset-path-convention]]（定义时 `UGCGameSystem.GetUGCResourcesFullPath('Asset/...')`，使用处直接 Load）。
3. 有 wiki 依据的部分**按 wiki 改**，不要保留自己的写法；wiki 示例与实测冲突时（如 `CreateProjectile` 第 8 个参数在本版报 LuaException）以实测为准，并在代码注释里写明偏离原因。
4. 只有前两者都查不到示例（如 PoseableMesh 转骨骼、`SetSkeletalMesh` 参数个数）才自己实现，实现后补一条记忆或注释说明依据。
5. 回答里说明依据来源：wiki 命中给出文章链接，睿哥代码给出文件/函数。
