---
name: tencent-docs-read-only
description: 腾讯文档里的策划案/数值表只读，且一律以线上最新版为准，禁止通过 MCP 修改
metadata:
  node_type: memory
  type: feedback
  originSessionId: ac48a4f8-4a49-4f06-9bab-7d4283aa307d
  modified: 2026-11-23T03:00:06.478Z
---

腾讯文档（docs.qq.com）里的策划案、数值表等共享文档，我们只能读，不能改；需要变更时由策划（如 yedda）自己改。

2026-11-23 用户再次明确：以后策划案**先查线上最新版**（例如《【吞噬战车】- 策划案汇总》 `https://docs.qq.com/sheet/DYkp0Z3F1cnV0YXR6`），线上为准；本地 `Docs/` 下的设计案只是派生稿，可以改本地稿，但不能回写腾讯文档。

**Why:** 2026-11-02 我未经允许把《我在山海当阁主》数值文档V1 的「参数与概率」F6:F13 改成引用离线页，用户明确制止并要求还原。这些文档是策划的共享资产，改动会出现在他人的协作视野和版本历史里。

**How to apply:** 对 tencent-docs MCP 的任何写操作（sheet_set_*、sheet_delete_*、doc_insert_*、doc_replace_*、manage_rename/move 等）一律不做；只读查询可以。需要改文档时，把建议内容整理给用户，由用户转给策划。相关：[[tencent-docs-mcp]]、[[git-workflow-rules]]。
