---
source_type: methodology
module: ugc-gameplay/mechanism
title: 机制层总索引（一行一机制的中文关键词速查）
---

# 机制层（mechanisms/）

> 跨域可复用的运作规则。谁都不拥有——技能/怪物/物品都引用同一机制，不因此互相耦合。
>
> ⭐ **需求词检索入口**：按"创作者怎么说"（禁飞区/击杀播报/车炸了…）定位文档——①全域 search_content 搜需求词（各文档头部带"需求词：…"自述行，如 gamepart/ranking-list-manager.md）；②本 README 索引表按机制名组织，是第二入口。~~先查 需求词检索表（已废弃，未随包提供）~~（该表已于 退役删除）。
>
> **知识边界（定）**：技能系统知识（SkillManager / PESkill 编辑器 / 技能 DSL 语法）**不进机制层**——归 `ugc-workflow-combat-skill` 域 skill + `knowledge/contracts/combat-skill.contract.md` 契约层。机制层只保留**跨域效果积木**（buff/projectile/attribute/magic-field/pawn-state——怪物/场景/物品多域共用），其中提及的 PESkillTask_* 仅为"效果在技能载体上的挂接点"，细节一律指向域层。
>
> ⭐ **整机类需求指路**：体力/多副本槽位/挂机收益等"**从头到尾的玩法子系统**"设计不在本层——归 `../gameplay-patterns/`（入口：其 README 需求词自述行 + `../mechanism-dimensions.md` 维度 24/25）。本层只管效果积木与平台接触；整机范式的骨架一律引用本目录 `logic-placement.md` §4。

## 机制清单

| 文件 | 内容 | 谁引用 |
|------|------|--------|
| `damage.md` | 伤害结算/类型/三种声明路径选型 + **元素克制三件套**（实体元素字段+配置表参数串+全局公式判定，与伤害 Tag 并行选型） | 技能/怪物/陷阱 |
| `buff.md` | Buff 挂载/移除/四类形态/合并/状态互斥/运行时 API | 技能/怪物/物品 |
| `projectile.md` | 抛体机制：弹道选型决策/穿透弹射原理/EffectList 结构/端职责铁律。⚠️ 类与字段真值唯一真源在 `ugc-workflow-entity/knowledge/projectile/`（path-catalog + effect-catalog），本层不维护重复清单 | 技能/武器/物品 |
| `attribute.md` | 属性修改器五类型/叠算/全局公式/运行时 API + 伤害上下文四角色语义（SourceObject/TargetActor/Causer/Instigator）+ 修改器 ID 即句柄纪律 | 技能/怪物/玩家/武器 |
| `gameplay-tag.md` | Tag 注册/查询/匹配 | 全域 |
| `datatable.md` | 数据表结构/运行时查询 | 物品/怪物/技能 |
| `backpack.md` | 背包与装备：V2/经典双体系 + 增删装备 + ItemID/DefineID + Remove/Drop 语义 | 物品/玩家/武器/合成 |
| `network.md` | 网络同步：Rep 三件套/Lazy 标脏/RPC 双向白名单/私密分发（PIE 实测）+ 复制通道选型（Lua 声明制默认/蓝图变量三场景兜底）+ 运动物同步坑（联机抽动/时间源/精度） | 全域 |
| `logic-placement.md` | 逻辑归属分层：Actor 自管 / GameMode 全局 / 独立 Manager 三路径选型 + 判据清单 + **组装配方**（Manager 骨架三段式 / tick 防线清单 / 结算入口统一化 / 平台接触点挂接表：每日刷新**无广播事件**用时间锚点自判、传送**无专用 API** 用 TeleportTo+自管锚点表） | 全域（任何带逻辑的新物/新模式） |
| `scene-spawn.md` | 刷怪三件套/控制模式/怪物类型配置/波次流程/选型决策 | 怪物/物品/场景 |
| `spawn-refresh-chain.md` | ⭐ **刷新触发链三层分工**（点位=scene / 内容=资产域 / 触发=平台三档）：怪与物资的 `StartCondition` 三态同构（`None` 关卡加载自驱 / `Event` GMP / `FunctionCall` 手动）+ 载具 Actor 刷新器**无档位**反例 + 刷怪点 `SpawnerContrMode` 自建内部管理器源码——回答"刷新是不是 GameMode 触发的" | 怪物/物品/载具/场景/gamemode |
| `guard-target.md` | 守护目标选型（纯逻辑/建筑/NPC 三路径）+ 漏怪扣血判负 | gamemode/塔防 |
| `random-pool.md` | 概率池/抽卡：权重抽取算法 + 奖池表 + 发奖 + 官方三层随机池（组级触发概率）+ 分组竞争池（组间权重竞争+抽中移除+资格过滤收缩——升级三选一/互斥候选） | 自走棋/抽卡/肉鸽/掉落 |
| `quest.md` | 任务系统：TaskManager 任务线 + 进度更新 + 状态查询 | RPG/模拟经营/成长引导 |
| `craft.md` | 合成/生产：材料扣除 + 产物 + 配方表 + 运行时建造 | 模拟经营/RPG 打造/塔防升级 |
| `weather-time.md` | 时间天气：昼夜循环 + 天气序列 + 时间推进 | 模拟经营/生存/沙盒 |
| `vehicle.md` | 载具驾驶：上车/驾驶/血量/油量/座位（4 库） | 竞速/大逃杀/沙盒 |
| `archive.md` | 存档持久化：玩家数据/关卡解锁/天赋存档 | RPG/闯关/成长/肉鸽 |
| `world-play.md` | 世界玩法：信号圈/空投/电磁区/空袭/导航 | 大逃杀/吃鸡/生存 |
| `parachute-respawn.md` | 跳伞/降落伞/空降：空中选落点落地入场 + 复活方式切换 + 出生岛默认流 | 大逃杀/撤离/战场重生/吃鸡复刻 |
| `economy.md` | 局内经济：金币物品/自管大数/买卖操作链/击杀奖励/商店下单 + 官方配套系统族（商业化/段位/邮件/计分/反挂机） | 射击回合买枪/RPG 商店/打宝回收 |
| `gamepart-access.md` | GamePart 访问：Config/GlobalActor/PlayerComponent/加载等待（TaskManager/CommodityOperationManager 前置）+ **ExtendResource 官方扩展包反查**（签到/礼包/战令/抽奖/英雄选择/限时商城——与 GamePart 并列的第二官方体系，接入文档在 wiki【模板】功能模板） | quest/economy/backpack 前置 |
| `player-exit-chain.md` | 玩家生命周期链+存档队列（主干 UGCDSPlayerManager 蒸馏）：Handler 职责链+PF 前置强制顺序/分块脏标记/判重/限速/冷却/退出强刷——退出必存。⚠️ 与 pawn-lifecycle（玩家状态机）不同层 | 玩家退出/多步结算/存档组织 |
| `lua-oop-singleton.md` | Lua OOP 基座+单例骨架（主干蒸馏）：LuaClass New+ctor+**实例字段 lazy-clone 防共享污染** / Get() 惰性单例——UGC RAF 之外的纯 Lua OOP 基座 | Manager 类骨架 |
| `time-reactive-collections.md` | 时间/响应式/集合三件套（主干蒸馏）：有序表 Timer+协程 sleep+按名管理（配合 performance-tick 治理）/ DependencyProperty 赋值即广播 / 惰性链式 Linq | 定时/数值驱动/UE 容器查询 |
| `protocol-dispatch.md` | 协议分发总线（主干蒸馏）：统一发送入口+多级注册回调（系统级→全局表→对象回调）+多通道同构——防大 switch | 自定义协议组织 |
| `character-appearance.md` | 角色外观与预设变身（换装/全身骨骼体/Avatar 展示 + 角色预设三类型决策 + Mount 优先级栈 + 预设 ABP）——外观层+预设层合并 | 角色扮演/玩家怪物变身 |
| `camera-view.md` | 相机与视角：SetViewTargetWithBlend 与 SetUpSubViewTargetServer 双姿势/视角限制/等待生成范式 | 观战/大厅镜头/载具视角 |
| `team-camp.md` | 队伍与阵营：按队伍取对象六族/队长判定重选/DS 连接时序铁律/Camp 关系分工 | 占点/AI 选敌/组队/判负 |
| `entity-type-tag-detection.md` | 实体类型 Tag 检测（UGCEntityTypeSystem）：按 Tag 形状检测（Box/Sphere/Capsule）+ 类型判定三卡。⚠️ 与 `ugc-workflow-entity`（武器域 skill）无关 | 扫描/目标选择/判型 |
| `promise-future.md` | 异步编排 PromiseFuture：Set/Then/Else/Yield/AutoResume 三参/防重入/异步加载工厂 + **Async 层**（await 风格 Await 族/前置依赖聚合/级联取消/单点超时/UGC 场景） | 相机等待/公告/音频/GamePart 就绪/多任务编排 |
| `gamepart/` 子目录 | 11+4 个 GamePart 逐个用法文档（源码方法面 + 模板工程调用实例双源），主入口 `gamepart-access.md` §2.6 目录 | 按反查表命中后读对应篇 |
| `object-component.md` | 对象与组件操作：加载族（同步/异步/软引用）/创建族/CDO/弱指针/Attach 三件套/组件查询 | 全域底层 |
| `collision-overlap.md` | 碰撞/Overlap 触发/挂接：区域检测三层选型（OverlapCheckArea 组件/裸委托/账本扫描）+ profile 与通道响应 + **委托绑定顺序铁律 `(fn, self)`** + 表现体 NoCollision + Attach 规则语义（SnapToTarget/KeepRelative）+ 坑速查表 | 交互物触发/技能区域/拾取/背挂类玩法 |
| `pawn-lifecycle.md` | 玩家状态机：倒地救援 16 API/背人搬运 14 API/FPP·TPP/复活族/无敌/死亡盒跳过 | BR/战术射击/救援玩法 |
| `fx.md` | 特效与挂点：Socket 三来源/挂点查询（DoesSocketExist/GetSocketLocation）/特效六路线选型（SpawnEmitterAttached·AtLocation / VFX Actor / AttachToComponent / PersistEffect / 贴花）+ 端点网络语义 + Socket 静默回退坑 | 全域表现层（受击/光环/武器特效/技能特效） |

## 低频小系统速查（未立档，按需展开；源码 核验）

| 库 | API 面 | 关键点 |
|----|--------|--------|
| `UGCPrivilegeSystem` | `GetPlayerPrivilegesInformation(UID)`（{[id]={Description}}）/ `DoesPlayerHavePrivileges(UID)` / `Add/RemovePrivilegeEmblemFlagUI(PS, 名字色, 隐标记名)` | **PIE 下恒 nil/false**（真机平台数据）；特权徽章 UI 走 `UGCPlayerPawnSystem.AddPlayerTitleUIFlag`（EPlayerTitleMarkType.OasisPrivilege） |
| `UGCGameSettingSystem` | `GetDeviceLevel()`（0 低端/1 中端/2 高端）/ `GetRenderQualitySetting()` / `GetRenderStyleSetting()` / `AllowSoftwareOcclusion(b)` | 全**客户端限定**（server 调返回 -1）；⚠️ **2D/2.5D 类玩法建议关软件遮挡剔除**，否则手机上层次相近物体会黑屏闪烁（官方注释原话） |
| `UGCMiscFunctionSystem` | `StartAirRoute(WC)` 跳伞航线启动；StartAirDrop/StartNormalAirDrop **已废弃 → UGCAirDropManagerSystem** | 全库 46 行；另见 parachute-respawn.md |
| `UGCSystemWrapper`（横切） | 各 UGCAPI 库文件尾 `UGCSystemWrapper.Setup(库名, 库表, meta, _ENV)` | 废弃函数**元数据声明制**（`DeprecatedFunctions = { 函数名 = { Replacement = "新库" } }`）——判断 API 新旧以各库 meta 为准 |
| `UGCItemSystem`（V1 物品系统） | 物品元数据查询（ItemType/SubType/Data/IsUGCItem）+ **Wrapper 操作族**（GetPickupWrapperClassPath/DoPickWrapper 程序化拾取/SetWrapperPickUpRadius/ModifyWrapperItemCount）+ 品质图标三件套 | 详见 pickup.md Wrapper 链节 |
| `UGCCommonUISystem` | `Add/Trigger/RemoveDragSuccess` 三 API | UI 拖拽成功事件的注册/触发/移除（极小） |
| `UGCGameplayTaskSystem` | UE GameplayTask 框架的 Lua 异步包装（NativePath UClass 任务 + 模板缓存 + 完成回调闭包） | 低频（AI/引擎异步任务），用法见源码头注释 |
| `UGCActivitySystem` | `IsActivityInfoReady / GetAllActivityInfos / GetActivityInfo(ActivityID) / GetValidActivityIDs / GetNearestPeriodIndex` | 运营活动查询（**前置：需启用"活动"GamePart**；UGCActivityPeriod 生效周期/UGCActivityInfo 信息） |
| `input.md` | 输入控制：按键绑定/注入/取值（GameplayTag 驱动） | 技能释放/交互/驾驶 |
| `messaging.md` | 消息事件：广播/监听/事件解耦 + 主干事件三层补充（Delegate 多播隔离 / RoutedEvent 层级冒泡+bHandled 中断 / GMP 双层警示） | 全部玩法（基础设施） |
| `building.md` | 建造框架：地块 + SpawnActor + 动态 NavMesh + 建造物规则 + **摆放交互循环**（选点→预览幽灵→吸附+合法性→确认；平台无预览 API 边界）。农田/种植/偷菜系统 → gamemode 域 `snippets/farm/home-farm-planting.md` | 模拟经营/塔防/RPG 家园 |

| `movement.md` | 移动运动：跳跃/移速/重力/冲刺/冲量/滑铲 + **物件移动与位置同步选型**（Mobility 铁律/三形态/CustomActorMoveComponent）+ **挂接跟随（物挂人：背挂/持旗，三配置铁律）** | 跑酷/运动会/平台跳跃/竞速/滑索/移动平台/受击弹飞/背挂/持旗/物挂人跟随 |
| `audio.md` | 音效音乐：2D/3D/循环/依附/车载（Wwise AKEvent） | 全部玩法（表现层） |
| `animation.md` | 动画表情：蒙太奇/表情/舞蹈/Tween 补间 | 技能动画/表情/过场 |
| `pickup.md` | 地面拾取物：生成/范围查找/拾取（采集掉落统一底层） | 采集/钓鱼/掉落/收获/空投 |
| `map-mark.md` | 小地图动态标记：PC 图例体系 / Mobile MapMark / 主干 ActorMark 三方案选型 + GetMarkOwner 动态刷新 | gamemode 占点/UI/怪物方位 |
| `magic-field.md` | 法术场：持续区域效果三阶段触发 + Buff 选型边界 + 参数语义。⚠️ 类/字段真值真源在 `ugc-workflow-combat-skill/knowledge/component-catalog/magicfield-catalog.md`（PESkill 技能体系），本层不维护重复清单 | 技能/怪物/场景 |
| `pawn-state.md` | 状态互斥：ApplyTagGroup 四字段 + 全局关系表 + PawnState.* 层级 + 计数模型/委托/运行时 API（实证+官方 Wiki 双裁决重写） | 技能/Buff/怪物AI |
| `on-hurt-effects.md` | 受击表现资产五模块 + UOnHurtComponent/击退链路 | 技能/武器/怪物 |

| `player-ai-host.md` | 玩家 AI 托管：UGCPlayerAIHostComponent 挂机走 BT | 自动战斗/挂机 |
| `player-pawn-components.md` | 玩家 Pawn 60+ 组件地图（必须关注 4 + 无需关注黑名单） | 全部角色定制 |
| `pawn-blueprint-events.md` | 角色侧 UGC_* 蓝图事件钩子 16 事件全表（伤害裁决/死亡监听/状态进出 + 7 坑） | 角色定制/战斗表现/死亡联动 |
| `player-controller.md` | PC 行为拦截钩子 7 事件（开火/换弹/开镜/切枪/投掷/拾取返回 false 拦截）+ PC 承载纪律 | 全品类玩法规则 |
| `observer-ob.md` | 观战 OB 三 API + STExtraOBState 缺 UGCPlayerInfo 坑 + 能力边界 | 赛事/淘汰观战/隐藏观察者 |
| `vehicle-combat.md` | 载具战斗：冲撞伤害链路/BP_HitHandleConfigs 撞击处理器/载具武器/交互物被撞 | 竞速对抗/载具玩法 |
| `area-detection-component.md` | 区域检测组件配置语义：三运行模式/StartCheck 分支/休眠与首检陷阱/回调只认角色 | 区域规则/氛围切换 |
| `decal-paint.md` | 贴花：SpawnDecal 两 API + 不复制/LifeSpan=0 永久/无自动贴面 + 与主干管理器差距表 | 涂鸦/印记/箭矢插地 |

| `zone-actor.md` | 非战斗区域：安全区/禁用区/区域 BGM 拼装配方 + 成对回调去重范式 | 缩圈/保护期/氛围区 |
| `performance-tick.md` | Tick/定时器治理：开关/降频/销毁/端职责过滤自查清单 | 长局性能 |
| `swimming-water.md` | 水域游泳：游泳区域 Actor/物理体积/BP_SwimController/速度族废弃迁移指引 | 水域玩法 |
| `fpp-perspective.md` | 第一/三人称切换：UGCPlayerPawnSystem.SetIsFPP/SetIsTPP（新旧两套警示）+ 无切换事件结论 | 视角玩法 |
| `blackboard-selection.md` | 黑板选型索引：BT 黑板/UGCBlackboardSystem/Rep 三件套/PawnState Tag 四路对照 | AI/跨端状态/互斥门 |

## 纪律

- 机制只写「运作规则 + 选型决策」，不硬编码 API 签名（真签名由 RAG 检索）。
- 业务域引用机制时只写「引用X机制，参数=Y」，不抄机制内部实现。
