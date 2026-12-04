---
source_type: methodology
module: ugc-gameplay/mechanism
title: 任务系统机制（任务线 + 进度 + 状态）
---

# 机制：quest（任务系统）
> 需求词：任务 / 每日任务 / 任务进度 / 任务线 / 领奖

> 引用方：RPG/模拟经营/成长引导。解决「任务线组织、任务进度更新、任务状态查询」的选型问题。

> ⚠️ 命名澄清：`UGCGameplayTaskSystem` 是**异步任务系统**（GameplayTask：冲刺/击退/传送/换材质），**不是任务系统**。真正的任务系统是 `TaskManager`（任务线/进度/状态）。

---

## 1. API 族

### TaskManager（服务端全局 Actor，`BP_TaskManager_GlobalActor`）

| API | 签名 | 生效范围 | 用途 |
|-----|------|---------|------|
| 获取任务描述 | `TaskManager:GetTaskDesc(TaskID)` | 客户端&服务端 | 返回任务目标进度描述字符串 |
| ⭐ 更新任务进度 | `TaskManager:UpdateTaskProgress(TaskIndex, PlayerController, Progress, IsIncremental)` | 服务端 | 通用任务进度更新（`IsIncremental` 增量/覆盖） |
| 获取任务目标 | `TaskManager:GetTaskTarget(TaskID)` | 客户端&服务端 | 返回任务目标数值 |

### TaskPlayerComponent（玩家组件，`BP_TaskManager_PlayerComponent`）

| API | 签名 | 生效范围 | 用途 |
|-----|------|---------|------|
| ⭐ 设任务线进度 | `TaskPlayerComponent:SetTaskLineProgress(TaskLineName, Progress)` | 服务端 | 设置整条任务线进度 |
| 取任务线进度 | `TaskPlayerComponent:GetTaskLineProgress(TaskLineName)` | 客户端&服务端 | 返回 number |
| 取成长任务进度 | `TaskPlayerComponent:GetLevelTaskProgress(TaskLineName, LevelIndex, TaskIndex)` | 客户端&服务端 | 等级型任务 |
| 取活跃任务进度 | `TaskPlayerComponent:GetPercentTaskProgress(TaskLineName, Index)` | 客户端&服务端 | 百分比型任务 |
| 取活跃任务状态 | `TaskPlayerComponent:GetPercentTaskState(TaskLineName, Index)` | 客户端&服务端 | 返回 `EUGCTaskState` |
| 取成长任务状态 | `TaskPlayerComponent:GetLevelTaskState(TaskLineName, LevelIndex, TaskIndex)` | 客户端&服务端 | 返回 `EUGCTaskState` |
| 进度变更回调 | `TaskPlayerComponent.OnTaskLineProgressChangeDelegate` | 客户端 | 监听任务线进度变化 |

---

## 2. 核心概念

| 概念 | 说明 |
|------|------|
| TaskLine（任务线） | 任务按「线」组织，每条线用 `TaskLineName`（string）标识 |
| 任务类型 | `PercentTask`（活跃/百分比）+ `LevelTask`（成长/等级） |
| 任务状态 | `EUGCTaskState`（枚举，配合 `GetXxxState` 查询） |
| 任务索引 | `FUGCTaskIndex`（结构体，`UpdateTaskProgress` 用） |

---

## 3. 对话/剧情（无专门系统，需 UI 自制）

引擎无「对话/剧情」系统，两条替代路径：

1. **自制对话框**：`UserWidget` + 文本控件，参考 WarTycoon 项目 `ShowDialog`/`OnClick_DialogOK` 范式（含富文本、确认/取消、金额校验）。
2. **引导式剧情**：`NewbieGuideAPI`（`GetOnProgressChanged` / `GetOnGuideCompleted` / `SetProgressSaver`）可做「引导步骤 + 进度存档」，适合引导/剧情解锁。

---

## 4. 关键规则

- 任务进度更新走 `TaskManager:UpdateTaskProgress`（服务端），任务线整体进度走 `TaskPlayerComponent:SetTaskLineProgress`。
- 任务配置走 DataTable（TaskID / TaskLineName / 目标值），不硬编码。
- 进度变更监听用 `OnTaskLineProgressChangeDelegate`，UI 侧订阅刷新。

---

## ⭐ 表驱动任务监听范式（DefendOasis DailyTaskComponent 实装， 蒸馏）

**任务进度 = 消息驱动**，官方标准形（注册表 → 动态监听 → 按 Tag 分流加进度）：

```lua
-- ① 配置表（UGCGameData.GetTaskConfig(TaskID) / GetAllTaskConfig() 读全表）
--  TaskConfig.TaskEventType.TagName = 该任务的进度消息 Tag（如 "Event.KillMob"）

-- ② 按配置动态注册监听（server 侧）
for _, TaskConfig in pairs(self.TaskCfg) do
  local listener = UGCGenericMessageSystem.ListenUserDefinedGlobalMessage(
    self,                          -- Listener
    TaskConfig.TaskEventType.TagName,            -- 进度消息 Tag
    function(PlayerKey, TargetNum, Params)          -- 回调
      local TaskPlayerComp = UGCGamePartSystem.GetGamePartPlayerComponent(
        "TaskManager", UGCGameSystem.GetPlayerControllerByPlayerKey(PlayerKey), "TaskPlayerComponent")
      if TaskPlayerComp then
        TaskPlayerComp:UpdateDailyTaskByTaskID(TaskConfig.TaskID, 1)  -- 加进度
      end
    end)
  table.insert(self.Listeners, listener)
end

-- ③ 三态清理（官方实装的三种退订路径）
--  单任务完成退订 / 登录型任务跳过 / 全量退订（对局收尾）
--  ⚠️ 唯一退订 API 是 UnListenMessage(Listener, Message) 两参（源码 246 行验证；
--  此前所写 UnListenUserDefinedGlobalMessage 不存在）。Listener=注册时的监听者对象，
--  Message=注册时的消息串——所以注册循环里要把 Tag 存进表，退订按 Tag 逐个解：
for _, TagName in pairs(self.ListenedTags) do
  UGCGenericMessageSystem.UnListenMessage(self, TagName)
end
```

**配套 API**：`UGCGameData.GetTaskConfig(TaskID)` / `GetAllTaskConfig()`（配置读取）；进度 UI 由 `OnPlayerDataUpdated` 事件推送客户端（economy 商品同款事件总线派发）。

**关卡徽章**：`UGC.Task.Level.Badge` 消息（BPC_LevelPack 监听上报关卡达成）。

**成就/反挂机上报**：成就解锁走项目内 AddAchievement（DFW 购买联动实证）；结算数据 `UGCGameSystem.CollectPlayerAntiAFKData(UID, DataKey, DataValue)`（economy.md 系统族表）。

---

## 关联机制

- `datatable`：任务配置表
- `ui`：任务面板/对话框
- `attribute`/`damage`：任务目标常绑定击杀/属性类进度
