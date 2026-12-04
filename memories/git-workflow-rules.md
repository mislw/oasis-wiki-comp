---
name: git-workflow-rules
description: 提交纪律：只在用户明确要求时 commit；提交前按约定恢复编辑器生成文件，并抽查批量重存是否回退了别人的资产修复
metadata:
  node_type: memory
  type: feedback
  modified: 2026-11-24T00:45:47.730Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

## 只在明确要求时提交
不要自动 `git commit`/`push`。改完先汇报改动清单和待提交内容，等用户发话。这条优先于任何"完成任务"的默认流程。

## 提交前恢复编辑器生成文件
- `ue_enum_custom.lua`：不提交。
- `ue_struct_custom.lua`：随表结构改动一起提交。
- `UGCLuaBindFiles.txt`：团队约定要提交。
- 其他纯噪音（编辑器重存产生、diff 为空的 .lua 等）：`git checkout --` 还原。

## 大批量 uasset 重存要抽查
编辑器会自动重存大量 uasset 并整文件覆盖，可能回退同事近期的修复（已发生 3 次，见 [[ugc-asset-operations]]）。提交前抽查关键资产（怪物蓝图是否含 `MonsterTargetProducer`、文件大小是否异常缩小），看 `git log` 近期有没有人改过同一批资产。`.ugcproj`、`UGCmap.umap`、`Thumbnail.png` 通常一起重存，要整批提交，漏了下次还会再重存。

相关 [[responsibility-boundary-own-only]]、[[ugc-asset-operations]]。
