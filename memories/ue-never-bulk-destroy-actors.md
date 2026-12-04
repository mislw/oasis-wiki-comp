---
name: ue-never-bulk-destroy-actors
description: 编辑器里绝不能按类批量销毁 Actor，会误删关卡角色；只能按精确名字或持有的引用删
metadata:
  node_type: memory
  type: feedback
  originSessionId: c3e025e1-f2f7-4de0-b992-f167a5910366
  modified: 2026-12-03T02:12:50.860Z
---

在编辑器世界清理临时 Actor 时，绝对不要 `world.all_actors()` 遍历再按类（如 `is_a(SkeletalMeshActor)`）销毁。2026-12-03 我这么干，一次删掉了关卡里 6 个 Actor，其中 `CH_Base_SK_2`、`CH_Base_SK2..5` 是场景角色，不是我的临时对象。靠事务栈 `ue.transactions()` 里有 "清理临时 Actor"，`ue.editor_undo()` 把它们撤回来了。

**Why:** `is_a` 匹配到的不只是自己生成的那个，Character 和蓝图 Actor 都可能继承到同一个基类；删了不保存虽然重启能恢复，但用户当场就会看到场景少东西。

**How to apply:** 只删自己 spawn 出来的那个对象引用，并且放在 `try/finally` 里保证一定执行；要兜底清理也只按精确名字匹配。删之前先 `ue.begin_transaction(...)`，万一误删还能 `ue.editor_undo()`。

补充：编辑器世界里 `K2_DestroyActor()` 调了不一定真删（对象还在 `all_actors()` 里），`actor_destroy()` 才稳。删完要把关卡标脏，`package_is_dirty()` 会变 True——内容其实跟原来一样，但别顺手保存关卡。
