---
source_type: methodology
module: ugc-gameplay/mechanism
title: 角色侧 UGC_* 蓝图事件钩子族（ISTExtraBaseCharacter_UGCEventInterface 16 事件全表）
meta:
 source_repo: 内部机制知识库（内容已内置于本包 knowledge/）
 source_path: 源仓库溯源（原始文档未随包提供，结论已内联于本文）
 generated_at: 
 evidence_mode: local-readonly-mainline + ugc-qa-case-wiki
---

# 机制：角色蓝图事件钩子（UGC_* BNE/BIE 族）

> 角色（`BP_UGCPlayerPawn` 等 Character 子蓝图）侧的可覆写事件，对应主干接口 `ISTExtraBaseCharacter_UGCEventInterface`（唯一实现者 `ASTExtraBaseCharacter`，即所有玩家角色自带，**无需手动实现接口**）。
> 解决"在角色发生开火/换弹/开镜/进状态/死亡/受伤时注入自定义逻辑"的问题。 由主干接口知识 + 13 处官方答疑蒸馏。

## 事件全表（14 BlueprintImplementableEvent + 1 BlueprintNativeEvent + 1 qa 实证补充）

| 事件 | 类型 | 生效范围 | 触发时机 / 用途 |
|---|---|---|---|
| `UGC_TakeDamageOverrideEvent` | **BlueprintNativeEvent**（唯一有返回值） | **仅服务器** | 受伤时覆写伤害。签名 `(Damage, DamageEvent, PlayerController, DamageCauser)` → 返回 float 修改后伤害 |
| `UGC_PlayerDeadEvent` | BIE | SC | 死亡。签名 `(Killer:AController, DamageType:EDamageType)`（官方答疑:24 实证） |
| `UGC_EnterPawnStateEvent` | BIE | SC | 进入某 PawnState（配 `EPawnState` 枚举判断） |
| `UGC_LeavePawnStateEvent` | BIE | SC | 离开某 PawnState |
| `UGC_WeaponStartFireEvent` | BIE | SC | 开始开火（参数含射击类型，自动/半自动） |
| `UGC_WeaponStopFireEvent` | BIE | SC | 停火 |
| `UGC_WeaponShootBulletEvent` | BIE | **仅客户端** | 发射子弹（表现层：自定义枪口特效/射击统计 UI） |
| `UGC_WeaponBulletHitEvent` | BIE | SC | 子弹命中 |
| `UGC_ChangeCurrentUsingWeaponEvent` | BIE | SC | 当前手持武器变化（配 `ESurviveWeaponPropSlot` 槽位枚举） |
| `UGC_EquipWeaponEvent` | BIE | SC | 装备武器变化（背包内非手持） |
| `UGC_WeaponSwitchEvent` | BIE | **仅客户端** | 切换武器动作（表现层） |
| `UGC_ReloadStartEvent` | BIE | SC | 开始换弹 |
| `UGC_ReloadEndEvent` | BIE | SC | 换弹结束 |
| `UGC_OpenScopeEvent` / `UGC_CloseScopeEvent` | BIE | **仅客户端** | 开/关镜。⚠️ 手机端 `UGC_OpenScopeEvent` 不执行（官方答疑:24）→ 改用 `UGC_EnterPawnStateEvent` 判 `GunADS` 态 |
| `UGC_PlayerPickUpEvent` | BIE | SC | 拾取完成。⚠️ **无参数**——拿不到拾了什么，需在回调内查背包；数据联动请改用背包事件委托（→ `backpack.md` §5 `UGC_ItemOperationDelegate`，带 DefineID/OperationType/Reason） |

依据 事件全表 = 主干接口 `full_depth.md` §interface 符号清单（16 行逐一核对）；生效范围标注同源；签名/坑 = qa 与 docs 引用见下。

## 核心范式 1：伤害裁决（唯一有返回值的事件）

`UGC_TakeDamageOverrideEvent` 是全表**唯一 BlueprintNativeEvent**（有返回值），其余 15 个是纯通知。

```lua
-- Lua 覆写（BP_UGCPlayerPawn 的 Lua 模块内）
function BP_UGCPlayerPawn:UGC_TakeDamageOverrideEvent(Damage, DamageEvent, PlayerController, DamageCauser)
  -- ⚠️ 必须基于父类返回值计算，禁止直接返回固定值
  local FinalDamage = self.SuperClass.UGC_TakeDamageOverrideEvent(self, Damage, DamageEvent, PlayerController, DamageCauser)
  -- 裁决示例（一击必杀/免伤分流范式，绿洲启元_AI_Coding_Skill规划建议.md:247 + plan-02-mm2-social-deduction.md:92）
  if self:HasAuthority() and self:ActorHasTag("Round.OneShotMode") then
    return 99999
  end
  return FinalDamage
end
```

- 🔴 **返回 0 = 角色完全免疫伤害**（含友伤/环境伤）。做"免伤"务必用条件分支，不要无脑 return 0。
- 🔴 Lua 覆写 BNE 必须 `self.SuperClass.FuncName(self, ...)` 显式传 self，否则参数丢失。

## 核心范式 2：死亡监听 vs 全局消息的分工

| 手段 | 粒度 | 适用 |
|---|---|---|
| `UGC_PlayerDeadEvent(Killer, DamageType)` | **角色实例级**（在死者蓝图上覆写） | 死亡掉落、死亡表现、尸体处理等"死者自身"逻辑 |
| `UGC.PlayerPawn.PawnDefeat` 消息（→ `messaging.md`） | **全局**（任意模块监听） | 击杀播报、积分统计、观战切换等"第三方"逻辑 |

两者不互斥，按"逻辑归属死者还是旁观系统"选（plan-01-arsenal-gun-game.md:76 分工范式）。

## 高频坑（qa 实证）

| 坑 | 结论 | SOURCE |
|---|---|---|
| `EventInstigator` 可能为空 | 流血/毒 Buff 类持续伤害的 EventInstigator 可能为 nil，判空后再用 | 官方答疑 |
| RPG 等抛体打 DamageableActor 不触发命中事件 | 传统子弹才走命中链（与 `PartDamage` 部位伤害同限制） | 官方答疑 |
| 不支持任意一方子弹穿透 | 穿透场景命中事件不触发，穿透需求另行设计 | 官方答疑:24 |
| `UGC_OpenScopeEvent` 手机端不执行 | 改用 `UGC_EnterPawnStateEvent` + `GunADS` 态判断 | 官方答疑:24 |
| 递归 | `UGC_EnterPawnStateEvent` 回调里再调 Enter/LeavePawnState 会递归——回调内禁止修改触发它的状态 | 主干接口名片 🔴 |
| C 端事件越权 | `仅客户端` 事件（ShootBullet/Switch/OpenScope/CloseScope）内调服务端 RPC 或改权威状态 → 行为不一致 | 主干接口名片 🔴 |
| 幽灵事件 | Lua Stub 里的 `UGC_PlayerSignalChangeEvent` / `UGC_PlayerHealthChangeEvent` 在 C++ 头文件**不存在**（历史残留），勿用 | 主干接口名片 |

## 与其他机制的关系

- 状态变化联动优先看 `pawn-state.md` 的状态委托（`DynamicStateEnterHandle` 等，Tag 制、支持父节点）——`UGC_EnterPawnStateEvent` 是角色蓝图覆写入口，状态委托是任意模块监听入口，按代码归属选。
- 拾取联动 → `backpack.md` §5 事件族（带参数）。
- 开镜/视角人称 → `fpp-perspective.md`（第几人称）与本表开镜事件分工。
- 伤害计算全局规则（部位伤害/距离衰减）→ `damage.md`；本表只做"单角色裁决"。

## [待验证]

| 项 | 查证方式 |
|---|---|
| 事件参数完整签名（除上述两个外，如 WeaponStartFireEvent 的参数个数） | 编辑器打开 BP_UGCPlayerPawn → 可覆写函数列表；或 `docs/plans/plan-02` 范式实测 |
| 事件在 AI 怪物（非玩家 Character 子蓝图）上是否触发 | PIE spawn 怪物打一枪看日志；主干接口实现者是 ASTExtraBaseCharacter（玩家与怪物共同基类），理论触发 |
