---
source_type: methodology
module: ugc-gameplay/mechanism
title: 区域检测组件（OverlapCheckAreaComponent）配置语义与陷阱
meta:
 source_repo: 内部机制知识库（内容已内置于本包 knowledge/）
 source_path: 源仓库溯源（原始文档未随包提供，结论已内联于本文）
 generated_at: 
 evidence_mode: local-readonly-mainline + ugc-reference-actors
---

# 机制：area-detection-component（区域检测组件配置语义）

> `OverlapCheckAreaComponent`（区域检测组件）的**配置语义**：三运行模式判定、StartCheck 分支、休眠与首检陷阱、回调限定。补 `collision-overlap.md` §0 只有"选型决策树"没有"配置语义"的洞。
> 选哪个组件做检测 → `collision-overlap.md`；本篇 = 选定本组件后怎么配才不踩坑。
>
> ⭐ 写入形态规范单源：agent-profiles/skills/ugc-basic-editor-ops/knowledge/property-write-toolset.md（ObjectToolset 优先，含标量）。

## 0. 回调面源码勘误 + VM 支持（源码 h:93-95 / cpp:143-161 全核）

**三个真委托**（BlueprintAssignable，h:93-95）：

| 委托 | 参数 | 触发条件 | VM 派发 |
|---|---|---|---|
| `OnOverlapCheckChange` | `FOverlapCheckActorArray{InActorList, OutActorList, Comp}`（**单参结构体**，进/出二选一填充，cpp:155-161） | 名单变化（IN/OUT） | ✅ `py_to_lua` 递归转真 Lua 表（裸 dict 嵌套 list 进 lupa 是 POBJECT，Lua 侧 `#` 取长失败——实测坑） |
| `OnOverlapCheck` | `FOverlapActorArray{OverlapActorList}` | `bNotifyOverlapActorPerCheck=true` 门控；`bNotifyOverlapActorPerCheckWhenNoActor=true` 时空名单也通知（cpp:141-143 HasValidData 判定） | ✅ 同上 |
| `OnChangeCheckState` | `EAreaOverlapCheckState` | StartCheck/StopCheck 启停 | ✅ |

🔴 **勘误**：`OnActorIn/OnActorOut`（h:123-124）**不是 Lua 钩子**——组件内部 C++ 调
`Character->Enter/LeaveOverlapCheckArea(this)`（角色身上登记"我在哪些区域"）。Lua 侧不存在
这两个回调，VM 曾误派发已移除。Lua 收区域进出**只用 OnOverlapCheckChange**。

**其他源码事实**：`CheckTime` 默认 **0.2f**（h:162）；`CheckSide` 默认 **OnlyServer**（h:136）；
`IgnoreActorList`（cpp OnOverlapRegionActorsChanged 首个过滤，名单内 Actor 直接 continue）；
`bAutoStartCheck=true` 默认自启；`ObjectTypes/ChannelTypes/bStatic/StartCheckMethodInEventMode`
可声明、VM 记录不模拟（trace WARN）。

**DSL 白名单**（clickactor_profile.component_props.OverlapCheckAreaComponent）已登记全部上述键；
`Radius` 为 VM 抽象字段（真机区域形状由 `OverlapComponentSelector` 指定的碰撞体决定）。


## 1. 两种运行模式（CheckType，枚举反射确权 ）

`EAreaOverlapCheckType`：`AreaOverlapCheckType_Tick=0` / `AreaOverlapCheckType_Event=1`

| CheckType | 实际行为 | 适用 |
|---|---|---|
| `Tick(0)` | 按 `CheckTime` 间隔轮询比对区域内容（we just use object query, the channel is useless——官方 ToolTip） | **动态区域 / 检测载具**（载具移动不触发他人 Overlap 事件——collision-overlap.md 铁律）；`CheckTime` 仅 Tick 模式生效（EditCondition） |
| `Event(1)` | 引擎 Overlap 事件驱动（进/出触发）；`bStatic` 仅 Event 模式生效 | 静态区域、低频 |

- `ObjectTypes` 空数组 = **AllDynamicObjects**（官方 ToolTip）；特殊通道（如轮胎 wheelcollision）用 `ChannelTypes` 追加（空数组 = 无特殊增加）。
- 检测范围绑定哪个碰撞体：`OverlapComponentSelector`（FActorComponentSelector，按组件名选择）。
- `bAutoStartCheck`（BeginPlay 自动开始检测）默认控制启动。
- UGC 配置实例（reference-actors 实证）：`BP_AKArea` 用 `CheckType=Tick` / `CheckSide=OnlyClient` / `ObjectTypes` / `CheckTime=1.0`。

## 2. Event 模式启动策略（官方推荐值 2，反射 ToolTip 确权）

`StartCheckMethodInEventMode`：`NoCall=0（不主动检测）` / `CallOverlapInCheckAreaCompoment=1（组件自己的检测，**兼容默认**）` / `CallOverlapInPrimitiveComponent=2（调用 PrimitiveComponent 的检测，**官方推荐**）`

官方 ToolTip 原话：*"推荐选择'调用 PrimitiveComponent 的检测'，并同时勾选 OverlapComponent 的 bUpdateOverlapEventsWhenMove。这里为了保持兼容才使用的 CallOverlapInCheckAreaCompoment"*。

### 🔴 陷阱：兼容默认（值 1）有首次抖动

默认值 1 走"先清后建"（先对已缓存者发 Out 再发 In）→ **组件启动/启用瞬间产生一轮 Out→In 回调**。做"进入区域触发一次"必须自己去重；**新资产建议显式设 2 + 勾 `OverlapComponentCache` 的 `bUpdateOverlapEventsWhenMove`**。

### 区域内名单轮询回调（新确权字段）

`bNotifyOverlapActorPerCheck`（每次检测都通知检测到了哪些 Actor）+ `bNotifyOverlapActorPerCheckWhenNoActor`（空也通知，EditCondition 依赖前者）——Tick 模式下做"区域内人数/名单实时同步"直接用这对开关，不用自己轮询比对。

## 3. 🔴 休眠陷阱：bStopCheckWhenHibernation（官方 ToolTip 亲承有 bug）

官方 ToolTip 原话（反射确权 ）：*"**这里建议设置为 true**，当周围没有玩家时会 StopCheck，踢出里面所有的 Actor。**false 可能有 bug**：AI 玩家在里面，如果再休眠之后移出去，会触发不了 Out。这里是为了兼容旧物体不想背锅还保留为 false，**新的 Actor 还是建议为 true**"*。

| 配置 | 后果 |
|---|---|
| `false`（旧默认，兼容旧资产） | 区域 Actor 休眠后，区域内 Actor 移出**不触发 Out**（缓存冻结）→ 回到区域也不发 In。触发条件还叠加"区域内有 AI"场景 |
| `true`（官方建议，新资产必设） | 周围无玩家 → 自动 StopCheck 并踢出所有缓存 Actor → 唤醒后重新检测，In/Out 成对 |

**结论**：新写的区域蓝图一律 `bStopCheckWhenHibernation=true`。上线前 PIE 验证：进区 → 远离等休眠 → 回区，看 In/Out 是否成对。

运行时检测状态可读：`CurrentCheckState`（`AreaOverlapCheckState_Checking=0` 正在检测 / `_NotChecked=1` 关闭检测，BPReadOnly）。

## 4. 🔴 回调限定：OnActorIn/Out 只回角色

主干实现里 `OnActorIn/Out` **仅 Cast `ASTExtraBaseCharacter`**——载具/投掷物/掉落物进区域**无回调**。

| 检测目标 | 能力 |
|---|---|
| 玩家角色（ASTExtraBaseCharacter 系） | ✅ In/Out 回调 |
| 载具 | ❌ 无回调 → 用 `CheckType=Tick` 轮询（collision-overlap.md:36 铁律）+ 自行比对 |
| 投掷物/子弹 | ❌ 无回调 → BoxTrace 轮询方案 |

## 5. CheckSide 与网络语义

组件**无网络复制**，"谁检测、谁回调"完全靠 `EOverlapCheckSide` 分流（反射确权：`OnlyClient=0 / OnlyServer=1 / BothSide=2`）：

| CheckSide | 行为 | 典型用途 |
|---|---|---|
| OnlyClient(0) | 仅客户端回调 | 纯表现（区域 BGM/特效开关） |
| OnlyServer(1) / BothSide(2) | 服务器权威回调 | 玩法判定（禁入/计分） |

服务器回调 = 权威玩法判定；客户端回调 = 表现。**同一区域两端各挂一份逻辑时注意幂等**（两端都会触发）。

## 6. UGC 侧 API 面（反射确权）

**三个回调委托**（`schema:UOverlapCheckAreaComponent` 反射实证，挂组件直接 `:Add(fn, self)`）：

| 委托 | 语义 |
|---|---|
| `OnOverlapCheck` | 检测结果回调（区域内 Actor 变化 / 名单通知） |
| `OnOverlapCheckChange` | 进出变化回调（In/Out） |
| `OnChangeCheckState` | 检测状态切换回调（配合 `CurrentCheckState`） |

| 其余 API | 状态 |
|---|---|
| `StartCheck` / `StopCheck` | 主干语义同源存在；UGC Lua 侧函数签名 `[待验证]`（`bLogicStartCheck` 字段已反射确认——脚本侧启停开关有落点） |
| 区域内名单 | Tick 模式用 `bNotifyOverlapActorPerCheck` 开关让引擎推（推荐），或 Lua 轮询 `[待验证]` |
| 动态改区域尺寸/偏移 | 组件 Shape 配置面，运行时改 `[待验证]` |

## 7. 配置速查（反射字段精确名）

```python
# 编辑器反射确权（schema:UOverlapCheckAreaComponent?level=full）
# ❌ 旧（comp.X = v 直赋；ObjectTypes/ChannelTypes 是数组，Strict 守卫直接拦）
# ✅ 新：字段名如下，值一次性走 ObjectToolset 写（字段名以 ue_read queries=["schema:UOverlapCheckAreaComponent?level=full"] 为准）
from toolset_proxy import ToolsetProxy
obj_ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')
obj_ts.SetProperties(InstancePath=comp.get_path_name(), ValuesJson='''{
  "bAutoStartCheck": true,         // BeginPlay 自动开始检测
  "CheckType": 0,             // EAreaOverlapCheckType：Tick=0 / Event=1
  "CheckSide": 0,             // EOverlapCheckSide：OnlyClient=0 / OnlyServer=1 / BothSide=2
  "ObjectTypes": [],            // 空=AllDynamicObjects；填 EObjectTypeQuery
  "ChannelTypes": [],           // 特殊碰撞通道追加（如轮胎 wheelcollision）
  "CheckTime": 1.0,            // Tick 模式间隔（EditCondition=Tick）
  "bStopCheckWhenHibernation": true,    // ⭐ 官方建议 true（false 有 Out 丢失 bug）
  "StartCheckMethodInEventMode": 2,    // Event 模式官方推荐 2 + 勾 bUpdateOverlapEventsWhenMove
  "bNotifyOverlapActorPerCheck": true   // Tick 模式每次检测推区域内名单
}''')
# ⚠️ JSON 不允许注释——上面 // 仅作阅读注记，实际传参必须去掉
```

## 8. 与其他机制的关系

- 选型（TriggerBox / OverlapCheckArea / BoxTrace）→ `collision-overlap.md` §0 决策树
- 枚举数值（EAreaOverlapCheckType 等 4 个）`[待验证]` → `ue.find_enum` 反射后回填 interactive-actor 域 `enums-reference.md` §3
- 区域类玩法拼装（安全区/禁用区/区域 BGM）→ `zone-actor.md`
