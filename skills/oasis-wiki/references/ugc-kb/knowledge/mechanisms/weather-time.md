---
source_type: methodology
module: ugc-gameplay/mechanism
title: 时间天气机制（昼夜循环 + 天气序列 + 时间推进）
---

# 机制：weather-time（时间/天气/昼夜）
> 需求词：天气 / 昼夜 / 时间 / 下雨 / 白天黑夜

> 引用方：模拟经营/生存/沙盒。解决「昼夜循环、天气切换、游戏内时间推进」的选型问题。

---

## 1. API 族

### UGCWeatherSystem（天气序列 = 昼夜循环载体）

| API | 签名 | 生效范围 | 用途 |
|-----|------|---------|------|
| ⭐ 加载天气 | `LoadWeatherSequence(PlayerController, WeatherSequence, BlendTime)` | 服务器 | 加载天气序列（含过渡时间） |
| 卸载天气 | `UnloadWeatherSequence(PlayerController, WeatherSequence)` | 服务器 | 卸载 |
| 暂停/继续 | `PauseWeatherSequence` / `ResumeWeatherSequence` | 服务器&客户端 | 暂停/继续播放 |
| ⭐ 跳转时间 | `SeekWeatherSequence(PlayerController, WeatherSequence, Time)` | 服务器&客户端 | 跳到天气序列指定时间（昼夜推进） |
| 取当前序列 | `GetCurrentWeatherSequence(PlayerController)` | 服务器&客户端 | 返回 WeatherSequence 资源 |
| ⭐ 取天气时间 | `GetCurrentWeatherTime(PlayerController)` | 服务器&客户端 | 返回 **0~24**（当前昼夜时间） |
| 取播放进度 | `GetCurrentWeatherPlayPercentage(PlayerController)` | 服务器&客户端 | 返回 0~1 |

### UGCTimeSystem（真实时间/日期）

| API | 签名 | 用途 |
|-----|------|------|
| 取星期 | `GetCurrentWeekDay(TimeZone)` | 返回 1~7（周一~周日），时区默认 UTC+8 |
| 取日期 | `GetDate(TimeStamp, TimeZone)` | 时间戳 → 日期 |
| 取当天起点 | `GetStartOfDay(Date, TimeZone)` | 当天 0 点时间戳（签到/重置用） |

### UGCGameSystem（服务器/游戏时间）

| API | 签名 | 用途 |
|-----|------|------|
| 服务器时间 | `GetServerTimeSec()` | 服务器 UTC 秒（跨局真实时间） |
| 游戏时间 | `GetTimeSeconds(WorldContext)` | 游戏开始后秒数（受时间膨胀，不受暂停） |

---

## 2. 关键规则

- **天气序列资源 = WeatherSequence**（美术资产路径，如 `/Game/Arts_Scenes/WeatherV2.../xxx_WeatherSequence`），昼夜本质是"天气序列播放进度"。
- **时间推进**：`SeekWeatherSequence` 跳时间 + `GetCurrentWeatherTime` 读 0~24 昼夜，实现"游戏内时间"。
- **真实时间**：签到/活动/每日重置走 `UGCTimeSystem` + `GetServerTimeSec`，不是游戏时间。
- **参考实现**：XiuXianJiYuan 项目 `UGCTools.RandomWeather`（随机天气列表 + 卸载旧/加载新 + 全部玩家同步），`UGCGameState:CalculateLifeTime`（定时器驱动寿命/年龄递增）。

---

## 官方时间库 UGCTimeSystem（源码 194 行全读，全双端）

```lua
-- 现在时刻（= GetServerTimeSec 的官方封装，Unix 秒）
UGCTimeSystem.Now()
-- 日期/星期（时区 [-12,14] 可传，缺省 UTC+8；返回 os.date("!*t") 表：year/month/day/hour/min/sec）
UGCTimeSystem.GetDate(Timestamp, TZ) / GetCurrentDate(TZ)
UGCTimeSystem.GetWeekDay(Timestamp, TZ)     -- 1=周一 … 7=周日
UGCTimeSystem.GetTimestamp(DateTable, TZ)    -- 缺 year/month/day 字段直接 error 抛异常
-- 日/周/月/年 起始锚点（每日重置/周任务/月卡的标准姿势，比手算 /86400 稳）
UGCTimeSystem.GetStartOfCurrentDay(TZ) / GetStartOfCurrentWeek(TZ) / GetStartOfCurrentMonth(TZ) / GetStartOfCurrentYear(TZ)
-- FDateTime 转换
UGCTimeSystem.DateTimeToUnixTime(DateTime, TZ)
```

| 特性/坑 | 说明 |
|---------|------|
| UTC 基准实现 | 全部 = UTC 偏移计算，**不采用夏令时** |
| 时区默认 UTC+8 | 不传 TZ 就是北京时区；范围 [-12,14] 越界 error |
| ⚠️ 32 位上限 | 官方注释原话（Y2038）——存档里存时间戳要意识到这个上限 |
| Date 表缺字段 | `error()` 抛异常（不是返回 nil）——调用前保证字段齐全 |

---

## 天气调度策略（补录）

UGC **无内建调度器**，三种策略自管（Lua 定时 + 本篇 §1 API）：

| 策略 | 做法 | 参考 |
|---|---|---|
| 固定序列 | 时间轴按分钟表切天气（`ChangeWeatherSequence`） | 官方时间库 + DataTable 配天气表 |
| 随机权重 | 按权重抽下一天气 + 持续时长（随机池 → `random-pool.md`） | external::XiuXianJiYuan `RandomWeather` 蒸馏：权重表 + Timer 链 |
| 真实时间映射 | `UGCTimeSystem` 现实时间 → 天气档位 | §官方时间库 |

- 随机模式下**查询类语义注意**：`GetCurWeather` 类查询返回的是"当前配置"，刚切未 Blend 完时视觉与配置不一致——业务判断以配置为准。
- 调度 Timer 治理（长局低频）→ `performance-tick.md`。

## 切换前预通知与混合阶段

主干语义参照：每天气配置可带**切换前 UI 提示 ID + Wwise 事件**（切雨前打雷预警类）；UGC 替代 = 自己倒计时 + `ShowTipsUIByServer` 预告，到点切序列。

混合阶段（主干 WeatherSequence 四阶段语义，UGC 资产是否带阶段配置 `[待验证]`——编辑器开 WeatherSequence 资产核对）：

```
BlendIn（渐入，两天气混合）→ Saturate（完全生效）→ BlendOut（渐出）→ Ended
```

- ⚠️ **雾是独立混合通道**（不随主序列同步渐变）——做"雨天+浓雾"要分别控两条混合。
- 切换瞬间表现处理（黑屏/白闪过场）→ 屏幕空间特效 UGC 无独立 API，用全屏 UMG Widget（→ `ugc-workflow-ui/knowledge/widget-runtime.md`）或 Buff 表现（PEScreenParticle 系）。

---

## 关联机制

- `datatable`：天气序列路径/时间点配置
- `random-pool`：随机天气选择
- `quest`/`datatable`：签到/每日任务依赖真实时间
- `performance-tick`：调度 Timer 治理
