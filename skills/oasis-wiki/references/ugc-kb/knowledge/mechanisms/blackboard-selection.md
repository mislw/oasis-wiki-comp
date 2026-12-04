---
source_type: methodology
module: ugc-gameplay/mechanism
title: 黑板选型索引（数据放哪：黑板/Rep/Tag）
status: active
meta:
 source_repo: 内部机制知识库（内容已内置于本包 knowledge/）
 source_path: 源仓库溯源（原始文档未随包提供，结论已内联于本文）
 generated_at: 
 evidence_mode: local-readonly-mainline
 ugc_evidence: wiki/cjugcwiki/【玩法】UGC玩法工程/通用/UGCBlackboard System 使用文档.md + knowledge/modules/monster/bt.md + knowledge/mechanisms/network.md + pawn-state.md
---

# 机制：blackboard-selection（黑板选型索引）

> 跨域"数据放哪"的选型索引，不是黑板 API 手册。引用方：monster BT（选敌/感知 key）、玩法状态广播、行为门。

## 载体对照

| 载体 | 适用数据形态 | 端归属 | 容量/特征 | SOURCE |
|---|---|---|---|---|
| ①a BT 黑板（BlackboardData + bb_add_key） | AI 决策 key：选敌目标、感知布尔、移动点 | AI Controller 所在端（DS） | 与行为树/装饰器/服务联动，10 种 key 类型（Bool/Int/Float/String/Vector/Rotator/Object/Enum/Class/Name） | [[bt]] §Part2（bb_add_key / bb_query，bt.md:71-76） |
| ①b UGCBlackboardSystem（Lua 黑板 Subsystem） | 业务数据快照+元数据：任务进度、比分、配置缓存 | Lua 全局（注册端各自一份；跨端同步需自行接 ② 或 GMP）`[待验证：wiki 未描述复制行为]` | 值变化监听 BindValueChanged(key, cb(old,new))；SetValue 可带 metadata 表 | wiki/cjugcwiki/【玩法】UGC玩法工程/通用/UGCBlackboard System 使用文档.md:30-115 |
| ② Blueprint/Lua 变量 + Rep 三件套 | 需要跨端可见的权威状态：倒计时、阵营、持有物 | DS 权威 → Client OnRep | 三件套：GetReplicatedProperties 返回 **table+"Lazy"** + RepLazyProperty 标脏 + OnRep_Xxx 回调；高频小字段注意 [[network]] Rep 预算 | [[network]]:18-37（Lazy 标记必带/写后标脏/OnRep 命名固定） |
| ③ PawnState/GameplayTag | 状态型数据（激活/互斥语义）：眩晕、无敌、持枪 | Skill/Buff CDO ApplyTagGroup 写入，HasDynamicState 查询 | 互斥/打断/禁用由全局关系表驱动；非数值容器，别拿 Tag 当 KV 存储 | [[pawn-state]]:20-26、:48-62 |

## 主干语义参照（防混淆）

主干 `UUAEBlackboard` / `FUAEBlackboardParameter`（UAESharedModule）是主干 AI 引擎内部黑板（AI 行为树参数 KV，友元库操作），**UGC 不可用**；UGC 侧黑板语义由上表 ①a/①b 承接，勿搜主干类名套用。

## 选型速查

| 需求 | 载体 |
|---|---|
| 跟随 BT 感知/选敌/移动目标 | ①a BT 黑板（bb_add_key，Monster 域） |
| 单端业务数据快照 + 值变化回调（UI/任务/比分） | ①b UGCBlackboardSystem |
| 跨 Actor / 跨端广播权威状态（DS→Client） | ② Rep 三件套 |
| 互斥行为门（禁止同时站立/开火） | ③ PawnState Tag + ApplyTagGroup |
| 大量玩家私有数据 | 都不要广播——server 私有变量 + 逐人 CallUnrealRPC（见 [[network]]） |

## 互链

- 黑板与 BT 联动（keys 如何被装饰器/服务消费）→ [[bt]]
- Tag 树注册与互斥语义 → [[pawn-state]]
- Rep 预算与广播陷阱 → [[network]]
