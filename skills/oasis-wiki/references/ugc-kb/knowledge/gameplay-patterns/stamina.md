---
source_type: methodology
module: ugc-gameplay/pattern
title: 体力系统整机范式（刷新双保险/值载体/消耗挂点/服务端校验）
---

# 玩法模式：stamina（体力/次数限玩）

> 引用方：gamemode/闯关/塔防/经营——一切"每日限玩 N 次/进本扣体力/体力不够拦截"的需求。
> 需求词：体力 / 精力 / 次数限制 / 每日回满 / 限玩 / 每日次数 / 体力不足 / 重试扣体力
> 定版： 。
> **骨架不重复**：Manager 单例/tick 防线/结算顺序遵循 `../mechanisms/logic-placement.md` §4 组装配方，本稿只写体力领域差异。
> 层级说明：本篇是"整机"范式（完整子系统设计），区别于 `mechanisms/` 的效果积木；检索入口见 `../mechanism-dimensions.md` 维度 24「体力限玩」。

---

## 1. 定性

引擎无体力系统，无"每日刷新"广播事件（平台接触点查证见 `../mechanisms/logic-placement.md` §4.4）。标准实现 = **锚点刷新（双保险）+ PC 属性承载 + 存档持久化 + 服务端校验扣减** 四件拼装。

## 2. 每日刷新双保险结构（范式核心）

```
保险① 定时器调度（在线玩家 0 点即时刷新）：
    Init 时计算距次日 0 点秒数，挂一次性定时器：
    NextZero = UGCTimeSystem.GetStartOfCurrentDay() + 86400
    CreateLuaTimer(NextZero - GetServerTimeSec(), 触发 → 遍历全部在线玩家逐个 CheckAndRefresh → 重新调度明天)
保险② 锚点比对兜底（登录补刷/漏刷防护）：
    CheckAndRefresh(Player) 判：
    UGCTimeSystem.GetStartOfCurrentDay() > Player.LastRefreshDay ?
    → 命中：更新 LastRefreshDay + 触发"每日刷新"业务事件（参数=PlayerKey）
    （覆盖：登录补刷 / 定时器漏刷 / 掉线跨日）
周/月同构：零点换 GetStartOfCurrentWeek/Month 或自建零点工具，事件同形（参数统一 PlayerKey）。
```

- "每日刷新"事件为**业务自建**（工程事件总线广播），非平台 API——监听方各自订阅（体力/任务/签到各自响应），勿当平台事件（查证警示见 `../mechanisms/logic-placement.md` §4.4）。
- 变更后顺序纪律：改值 → Rep 标脏 → 存档（`../mechanisms/logic-placement.md` §4.3）。

## 3. 刷新语义选型（三种）

| 模式 | 语义 | 公式 | 适用 |
|------|------|------|------|
| **每日回满**（主证据实装） | 每天刷新拉满不累积 | `min(当前 + 每日量, 每日量)` —— **min 封顶**而非直接赋值，防客户端伪造当前值>上限 | 闯关/塔防"每日 N 次" |
| 离线按时恢复 | 按真实流逝时间回充 | 上次结算时间戳 + Interval × 速率，上限截断 | 卡牌/挂机体力条 |
| 上限累加 | 每日在上限基础上 +N | `min(当前 + N, 硬上限)` | 签到/活动叠加 |

> ⚠ **反面案例**：曾有实现把"离线恢复间隔"配进配置表但业务代码零读取——新增配置项必须核对业务代码是否真读取，勿默认配置生效。

## 4. 值载体与同步

- 值挂 **PC（PlayerController）字段**（非 Manager 内表）：`PC.Stamina`——生命周期随玩家、Rep/存档天然锚定 PC。
- 同步：`UnrealNetwork.RepLazyProperty(PC, "字段名")` 标脏。
- 持久化：随存档整体 Save（**存档窗口=对局进行中，结算后保存会失败**——规则见 `../mechanisms/archive.md`）。
- 载体选型边界：**局内短生命周期**的临时货币/次数也可走 GamePart 计数钱包（`../mechanisms/gamepart-access.md` VirtualItemManager 族）；**长驻养成限玩**用 PC 字段+存档。

## 5. 消耗挂点选型

| 挂点 | 做法 | 适用 |
|------|------|------|
| **关卡表字段**（主证据实装） | 逐关读消耗字段（无则回退全局默认），进本入口检查 | 每关消耗不同（逐关可覆盖） |
| Manager 常量 | 全局统一价 | 全关卡同价 |
| 交互物触发 | 交互物 Lua 校验+扣减后开门/进本 | 场景化入口（传送阵/副本门） |

消耗值**不写死在 Manager 内**——挂在数据侧，策划改表即改价。

## 6. 服务端校验纪律

- **扣减入口唯一**：`TryConsume(PC, Cost) → bool`；服务端权限校验；`Cost<=0` 直接放行；余额足→扣减+同步+存档+true；不足→false（**Manager 不弹 UI**，调用方负责拦截提示，提示走 Tips 系统机制（源文档未随包提供，结论已内联于本文））。
- 客户端只做预判（UI 置灰/拦截点击），不做事后扣——真值在服务端。
- "重试/下一关同价"需求：重开与推进统一走同一消耗入口；**"下一关"必须用目标关卡查消耗并在推进状态之前检查**（防扣款失败但关卡已推进）。

## 7. 最小骨架（去数值化）

```lua
-- 复用 logic-placement §4.1 骨架三段式；体力差异函数：
function M:OnDailyRefreshed(PlayerKey)          -- 保险②事件监听
  local PC = GetPC(PlayerKey); if not Valid(PC) or not PC:HasAuthority() then return end
  PC.Stamina = math.min((PC.Stamina or 0) + CFG.DailyMax, CFG.DailyMax) -- min 封顶
  RepLazyProperty(PC, "Stamina"); PC:SavePlayerArchiveData()
end
function M:TryConsume(PC, Cost)              -- 服务端唯一入口
  self:CheckDailyRefresh(PC)              -- 先判刷新再校验
  if (PC.Stamina or 0) < Cost then return false end   -- 调用方拦截
  PC.Stamina = PC.Stamina - Cost
  RepLazyProperty(PC, "Stamina"); PC:SavePlayerArchiveData()
  return true
end
-- 双保险调度见 §2（0 点定时器 ScheduleNextRefresh + 锚点比对 CheckAndRefresh）
```

## 8. 关联机制

- `../mechanisms/logic-placement.md` §4：Manager 骨架三段式/tick 防线/结算顺序/平台接触点表
- 成就排行机制（源文档未随包提供，结论已内联于本文） §4：日/周/月锚点比对范式（体力刷新同款）
- `../mechanisms/gamepart-access.md`：VirtualItemManager 计数钱包（载体选型对照）
- `../mechanisms/attribute.md`：体力换临时 Buff 类需求走属性系统
- `../mechanisms/archive.md`：持久化窗口规则
- Tips 系统机制（源文档未随包提供，结论已内联于本文）：体力不足拦截提示
