---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：Activity（运营活动）
---

# GamePart：Activity（运营活动）

> 目录：`UGCGame/GamePart/Activity/`——**未出现在 RegisterGamePart 主注册表**（以目录形态存在，启用方式待确认）。
> 需求词：运营活动 / 活动查询。

## 用法（源码 BP_Activity_GlobalActor.lua 全读升级：占位→有完整启动链）

### 启动双源（GlobalActor ReceiveBeginPlay，服务器）

| 环境 | 数据源 |
|------|--------|
| PIE | `UGCGameSystem.AsyncGetTableData("Data/Table/UGCActivity")`（表字段：ID/Title/Desc，时间窗全开） |
| 真机 | `_G.g_gameplay_data.ugc_act_template`（**平台下发的活动模板数据**） |

### 启动链

```
ParseActivityParams(ActivityParams)     -- 解析进 UGCActivitySystemImplementation.ActivityInfos
→ UpdateValidActivityIDs()          -- 按服务器当前时间过滤生效期（bPermanentTime 永久 / Periods 时间窗）
→ UGCActivitySystem.bActivityInfoReady = true
→ OnActivityInfoReadyDelegate()        -- ★活动信息就绪委托（UI/玩法等这个再拉数据）
→ RepLazyProperty(self, "ActivityParams")   -- 参数 Rep 给客户端
```

周期机制：`NextCheckTime` 自动记录最近一次周期边界（开始/结束），到点重算 ValidActivityIDs。

### 查询（就绪后）

`UGCActivitySystem` 五卡照用（IsActivityInfoReady / GetAllActivityInfos / GetActivityInfo / GetValidActivityIDs / GetNearestPeriodIndex）。

## 关联

- `ugc-workflow-gamemode/knowledge/snippets/ops/achievement-rank.md`：活动与成就/商业化联动
- `weather-time.md`：官方时间库（周期判断同源）
