---
source_type: methodology
module: ugc-gameplay/mechanism
title: 逻辑归属分层（Actor 自管 / GameMode 全局 / 独立 Manager）
---

# 机制：logic-placement（逻辑归属分层）
> 需求词：逻辑放哪 / Manager 骨架 / 新玩法骨架 / 组装配方 / 周期产出 / 接触点

> 引用方：全域（任何带逻辑的新物/新模式）。解决「一段逻辑写在 Actor 绑定 Lua 上，还是写进 GameMode 全局逻辑，还是独立 Manager Actor」的归属判定问题。

---

## 1. 三路径

| 路径 | 放什么 | 典型例 |
|------|--------|--------|
| **Actor 自管**（`Script/Blueprint/BP_X.lua`） | 单个物**自身**的状态与行为：生命周期内自己管得完的事 | 旗子拾取/掉落/归还状态机、球受击弹飞、门开合、宝箱四态 |
| **GameMode / GameState 全局** | **跨物调度**：规则/计分/回合/胜负/全局计时——需要唯一权威裁判的事 | 夺旗比分与先到 N 分获胜、缩圈节奏表、轰炸调度、波次推进 |
| **独立 Manager Actor** | 仅当子系统需要「策划在场景手摆 / 跨模式复用」时才造 | 签到 BP_QiriQiandaoManager 类业务；默认不造 |

> UGC 正统结构：GameMode（规则裁判）→ GameState（全局共享状态，Rep）→ PlayerState（每玩家状态）→ Pawn/Actor（自身行为）。GameMode Lua 本身就是天然单例，**不需要**再造一个"场景里的全局管理器"来当单例。

---

## 2. 判据问题清单（按序自问）

1. 这段逻辑服务于**单个物的自身生命周期**吗？（是 → Actor 自管）
2. 需要**跨物读写 / 全局唯一裁判**吗？（是 → GameMode/GameState）
3. 它的状态需要**跨端同步**吗？（是 → 权威端写 + Rep 三件套，通道选型见 `network.md` §1.5）
4. 这个子系统需要**策划手摆场景 / 多模式复用**吗？（是 → 独立 Manager Actor；否则一律不造）

> 1 和 2 同时成立的拆法：状态机留在 Actor（自管），触发条件/结算回调上抛 GameMode（监听/回调注入）。例：旗子自己管"被谁拿着"，GameMode 管"拿着多久得一分"。

---

## 3. 判定例（本仓库讨论实录）

| 例子 | Actor 自管 | GameMode 全局 |
|------|-----------|---------------|
| BP_Flag 旗子 | FlagState 四态 / 拾取检测 / 掉落 / 归还倒计时 / 挂接 | 持旗计分、胜负判定、回合计时 |
| 轰炸区 | 预警圈表现、落弹粒子、区域伤害结算（本体） | 何时何地轰炸的调度表、随机选点、频率 |
| 队伍管理器 | —（默认不造 Actor） | 官方 TeamSystem/CampSystem 拼装，先查 `team-camp.md` |
| 受击物理球 | 受击事件 → AddImpulse 弹飞（`movement.md` 冲量） | 计分规则（如击球入洞） |
| 刷怪 / 物资刷新管理器 | 管理器自身：波次推进、刷新点调度、存活检查（`StartCondition = None` 档自驱，不依赖 GameMode） | 仅"全灭进下一关 / 计分 / 通关数值"类规则；启动时机只在 `Event`/`FunctionCall` 档才需 GameMode 侧介入——详见 `spawn-refresh-chain.md` |

---

## 4. 组装配方（服务端玩法系统 Manager 骨架）

> 引用方：体力/挂机收益/副本槽位/修炼/传送阵/图鉴收集等一切"服务端玩法子系统"。
> 定版： 。批量玩法子系统模拟验证收敛——几乎所有玩法子系统共用同一副骨架，此处收敛一次，各系统文档只写领域差异。

### 4.1 骨架三段式

```lua
-- 一段：配置常量（数值全部表驱动或 Config 常量，禁止散在逻辑里）
local CFG = { Interval = 3, MaxXxx = 100 }     -- ← 数值留占位，策划回填

-- 二段：活动表（per-player 状态，PlayerKey 索引）
self.ActiveXxx = self.ActiveXxx or {}        -- [PlayerKey] = {状态字段...}

-- 三段：Enter / Exit / tick 三件套
function M:EnterXxx(PC) -- ① HasAuthority 守卫 ② 前置校验（资源/互斥态） ③ 挂表 ④ 起定时器
function M:ExitXxx(PC)  -- ① 从表摘除 ② 清定时器（进出场配对清理，防泄漏）
function M:OnXxxTick(PC) -- 每玩家循环 tick（见 4.2 防线清单）
```

驱动：`UGCTimerUtility.CreateLuaTimer(Interval, OnTick, true)` 循环定时器（句柄入 `ActiveTimers[PlayerKey]`，Exit 配对清除——用法见 `performance-tick.md`）。
> ⚠ **计时方式先选型再落码**：循环 Tick 是最重方案（高频 Lua 回调+Rep）。低频收益/懒更新场景优先考虑零定时器的时间戳差值结算或一次性延时定时器——三方式对比与选型见 gamemode 域 `snippets/state-machine/phase-timer.md`。

### 4.2 tick 防线清单（每玩家 tick 开头按序过一遍）

1. **失效重取**：PlayerState 失效则按 PlayerKey 重取，取不到即清理退出
2. **状态复核**：玩家已不满足条件（换了状态/离场）→ 自动清 timer
3. **死亡中断**：死亡即中断本周期结算
4. **资源校验**：消耗型先验资源，不足拦截（拦截动作 = 清 timer，不是静默跳过）
5. **失败回滚**：结算入口内先消耗后加值，加值校验不过则回滚消耗

### 4.3 结算入口统一化（顺序纪律）

```
Add(统一入口) → Check(互斥态/状态校验，不过则回滚) → 改值 → Sync(RepLazyProperty 标脏) → Save(存档) → 排行/埋点
```

双货币/多维度数值共用同一入口签名（外网实证：XiuXianJiYuan AddXiuWei/AddShenShi 完全同构）——入口一变多，回滚/同步/存档必漏一处。

### 4.4 平台接触点挂接表（查证过才写，避免凭记忆编 API）

| 需求 | 平台接触点 | 详情 |
|------|-----------|------|
| 每日/每周/每月刷新 | **无广播事件**——`UGCTimeSystem.GetStartOfCurrentDay/Week/Month()` 锚点比对自判 | 官方签到/任务系统同款做法（RAG 查证）；范式见 `ugc-workflow-gamemode/knowledge/snippets/ops/achievement-rank.md` §4 |
| 定时器 | `UGCTimerUtility.CreateLuaTimer` | `performance-tick.md` |
| 客户端同步 | `UnrealNetwork.RepLazyProperty` 标脏 | `network.md` Rep 三件套 |
| 存档 | UGCPlayerStateSystem 存档族 | `archive.md` |
| 传送 | `UGCPlayerControllerSystem.TeleportTo(PC, X, Y, Z)` + **自管锚点表** | **无锚点传送专用 API**（RAG 查证）；坐标双轨：显式 XYZ 直传 / 换算地图标记点（`map-mark.md`）；传送后可配短时无敌 |
| 发奖 | `VirtualItemManager:AddVirtualItems` | `economy.md` |
| 拦截提示 | `ShowTipsUIByServer` | `ugc-workflow-ui/knowledge/tips-system.md` |

> ⚠️ 外网工程的 `EventDefine.PlayerDailyRefreshed` 等事件名是**工程自建**（EventDefine.lua 内自定义 + 广播），不是平台事件——抄外网工程时勿当成平台 API。

### 4.5 纪律

- 新写玩法子系统：先对 4.1-4.3 自查骨架与顺序，再只写领域差异；接触点一律查 4.4 表，不凭记忆编。
- 悬而未决的平台 API（当时未查证的）：落笔前用 RAG `find_api_by_intent` 查证一次再写。

---

## 5. 配套知识

- GameMode 空壳骨架（8 条框架契约）：`{AGENT_ROOT}/skills/ugc-workflow-gamemode/skeletons/`
- 复制通道选型（Lua 声明制 vs 蓝图变量三场景兜底）：`network.md` §1.5
- 队伍/阵营官方系统族：`team-camp.md`（先查官方，不自建管理器）
- 官方 GamePart 部件（缩圈/空投/轰炸等先反查）：`gamepart-access.md` §3
