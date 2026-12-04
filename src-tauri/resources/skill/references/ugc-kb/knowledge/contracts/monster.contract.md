---
name: contract-monster
description: 怪物实体的对外契约（公开字段窗口）。UI/技能等域可引用其 public 字段（名字/血量/位置…），不碰怪物 AI/刷新内部特化。owner=ugc-domain-monster。
metadata:
 layer: knowledge-contract
 kind: contract
 entity: monster
 owner: ugc-workflow-monster
---

# 怪物对外契约 · monster.contract.md

> 定稿 §2.1.6 / 例2：UI 要显示怪物名字血条 → 只引用本契约的**字段**，怪物域改 AI 行为树 UI 零影响，耦合压到字段级。
> **读法列只给检索词**，真实签名由 codegen 查 RAG / `ugc-knowledge-api`（单一真源 M3），不在契约内写死。

## 公开字段（public · 谁都能引用）

| 字段 | 类型 | 可见性 | 语义 | 怎么读（检索词 → RAG 校验签名） |
|------|------|--------|------|-------------------------------|
| 名字 | string | public | 怪物显示名（血条名） | `CharacterName` / `怪物 名字 获取` |
| 血量 | float | public | 当前生命值 | `GA 属性 Health`（`UGCNativeGameAttributeType.Character_Health`） |
| 血量上限 | float | public | 生命上限 | `GA 属性 HealthMax`（`UGCNativeGameAttributeType.Character_HealthMax`） |
| 等级 | int | public | 怪物等级 | `GA 属性 Level`（自定义 key `E_CharacterAttributeType.Level`） |
| 位置 | vector | public | 世界坐标（选目标/朝向用） | `Actor K2_GetActorLocation` |
| 阵营 | int | public | 阵营 ID。⚠️ 用**枚举名** `ECampRelation`，勿裸数字（`ue_enum_auto.lua:3065`：`Same=0, Ally=1, Enemy=2, Neutral=3` 四值） | `GeneralCampID` / `UGCCampSystem.GetCampIDByActor` |
| 移速 | float | public | 当前最大移速（cm/s） | `DefaultMaxSpeed` / `UGCGenericCharacterSystem GetMaxSpeed` |
| 当前目标 | AActor | public | 当前锁定的敌人（选敌结果） | `UGCGenericCharacterSystem GetTargetEnemy` |

## 公开运行时接口（public · 掉落触发，item/编排域引用）

> ⭐ 补写：此前 monster 契约**只有字段、没有接口段**——掉落触发接口散在域内文档、没进契约，跨域（尤其 item 域）无处查。签名经 RAG + 源码双确权。

| 接口 | 签名要点 | 权威出处 | 关键坑 |
|------|---------|---------|--------|
| `UGCPresetCommonDropItemComponent:StartDrop` | `(EventInstigator, TraceIgnoreActors)` → 按组件配置掉落一次 | 组件方式（模板默认），`UGCMobCharacter.cpp:1164` | 必须在 `HasAuthority` 守卫内（S 端） |
| `UGCItemSystemV2.StartCustomizeDrop` | `(DropLocation, ProduceID, ProduceGroupID, EntityType, RelatedPlayer, DropActorClass)` | RAG `apic_ugcitemsystemv2_startcustomizedrop` | ⭐ **`ProduceGroupID != -1` → 掉落组生效；`== -1` → ProduceID 方案生效**（组优先） |
| `UGCDropSystem.DropItems(DropID)` | → `{物品ID=数量}`；按权重每次掉一个 / 按概率按表数量掉 | RAG `apic_ugcdropsystem_dropitems` | 纯数据掉落（不入包不生成 Wrapper 的清单式） |
| `UGCDropSystem.DropItemsByGroup(DropGroupID)` | → `{物品ID=数量}` | RAG `apic_ugcdropsystem_dropitemsbygroup` | 掉落组 |

> `EntityType` 参数 = `EGenerateItemEntityType`（`CommonDropItemTypes.h:52-59`，五值）：
> `BackPack=0 / WrapperActor=1 / TombBox=2 / TresureBox=3 / None`。怪物默认 `WrapperActor`（掉地面供拾取）；`BackPack` 须传 `RelatedPlayer`。

## 公开消息（public · 死亡/受击订阅，其他域监听）

> ⭐ 补写：此前契约无消息段。怪物受击/死亡事件**权威机制是 GMP 全局消息订阅**（非虚函数钩子）。

| 消息键 | 形态 | 权威出处 |
|--------|------|---------|
| `UGCGenericMessageSystem.Messages.UGC.MobPawn.PostTakeDamage` | 怪物受击后置订阅，回调 5 参 `OnMobPostTakeDamage(MobPawn, DamageCauser, EventInstigator, Damage, DamageContext)` | RAG 实证 `BPC_DamageFloating.lua:32` + `HitCountLuaLogicParent.lua:81` |
| `Character.Global.PostBeKilled` | 角色通用死亡消息（含怪），3 参 `(Character, EventInstigator, DamageCauserSimpleVehicleInfo)` | `STExtraBaseCharacter.cpp:11924`（源码确权） |

> 订阅 API：`UGCGenericMessageSystem.ListenGlobalMessage(WorldContextObject, Message, Listener, Callback)`，解绑 `UnListenMessage`（成对纪律）。

## 内部特化（internal · 怪物域私用，别域引用会 lint 告警）

| 字段 | 类型 | 可见性 | 说明 |
|------|------|--------|------|
| 行为树/AI 状态 | struct | internal | 追击/巡逻/仇恨逻辑，别域不可触碰 |
| 刷新配置 | struct | internal | 刷怪器区域/上限/反弹，属怪物域内部 |
| 内部仇恨值 | float | internal | 怪物域自用 |

## 引用机制（本实体依赖，不拥有）

- `mechanisms/damage`（受击结算）
- `mechanisms/buff`（怪物身上的 Buff）
- `mechanisms/scene-spawn`（刷怪生成）
- `mechanisms/attribute.md`（血量/等级等 GA 属性）
- `mechanisms/buff`（怪物状态互斥/受击状态）
- `contracts/item`（掉落物拾取/入包/物品本体数据——怪物只触发掉落，拾取归 item 域）

> 字段扩展需声明（M8）：新增字段须在 `_index.json.extension_log` 登记「谁加的 + 语义」，平台岗审核。
>
> ⚠️ 反面教材（实测修正）：曾把「护盾」写成 `GA 属性 Shield` 塞进 public 字段——但 UGC GA 属性表里**没有 `Shield`**（原生 `UGCNativeGameAttributeType` / 自定义 `UGCCustomGameAttributeType` 均无，权威清单见 `skill-reference.md` 属性 key 表）。
> 「护盾」若要扩展，正确载体只有两种：① 蓝图成员变量（`self.ShieldDurability`，推荐，不占全局属性名）② `ga_add_attr('Character', {name='Shield', type='float'})` 新建自定义属性。
> 写入方是**怪物域自身**（伤害钩子 `PreOverrideDamageValue` 拦截扣盾），不是「技能域经护盾机制写入」——该链路未实证，勿再引用。
