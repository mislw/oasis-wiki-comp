---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：TaskManager（任务系统）
---

# GamePart：TaskManager（任务管理）

> 注册：`RegisterGamePart("TaskManager", "任务管理", "GP_TaskManager_C", "TaskManager", {Task=TaskPlayerComponent})`——GlobalActor ✔ / PlayerComponent ✔（组件名 `Task`）。
> 需求词：任务 / 每日任务 / 成就任务进度。

## 1. 用法（quest.md 表驱动范式直接给）

```lua
-- 取玩家任务组件（quest.md 主链）
local TaskPlayerComp = UGCGamePartSystem.GetGamePartPlayerComponent("TaskManager", PC, "TaskPlayerComponent")
TaskPlayerComp:UpdateDailyTaskByTaskID(TaskID, 1)     -- 加进度（DefendOasis DailyTaskComponent 实装调用）
```

- 配置读取：`UGCGameData.GetTaskConfig(TaskID)` / `GetAllTaskConfig()`；
- 进度 UI 派发：`OnPlayerDataUpdated` 事件 → 客户端刷新（quest.md）。

## 2. 实例

- 🔶 **RAG 样本实例**：DefendOasis `DailyTaskComponent` 全链（表驱动注册监听 → 消息分流 → 本组件加进度）——见 `quest.md` §表驱动任务监听；
- ❌ 本地模板工程零调用（grep 验证）。

## 关联

- `quest.md`（表驱动范式主文档）/ `gamepart-access.md`（组件获取）
