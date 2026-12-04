---
source_type: methodology
module: ugc-gameplay/mechanism
title: Buff 机制（四形态选型/合并位掩码/12效果/11钩子/特化模板/运行时API）
---

# 机制：buff

> ⚠️ **库废弃警示（源码核验）**：`UGCBuffSystem.lua` 全库标记 `bSystemDeprecated=true`，官方指向 `UGCPersistEffectSystem`——运行时 API 调 PersistEffect 系；本机制的资产配置路径不受影响。
> ⚠️ 按官方 Wiki（UGCBuff_AI_Guide）校准重写：字段载体修正为 `BuffInfo.ApplyTagGroup`（旧 GrantTags/InterruptTags/BlockTags 作废）、`ApplyTime` 替代 BuffInfo.Duration、MergeTypeMask 位值修正、12 效果/11 钩子补全。
> 引用方：技能/怪物/物品。解决"Buff 怎么选型/怎么运作"的问题。
> 资产落地走 DSL（ugc-workflow-combat-skill，executor 自动走 ObjectToolset），字段真值以本文件为准。

---

## 四类形态选型

| 形态 | 效果 | 实现类 | 信号 |
|------|------|--------|------|
| 伤害型 | 中毒/灼烧 DoT | `PEBuffDamage`(Interval) | "每X秒造成Y伤害" |
| 属性修改型 | 加速/减防 | `PEBuffAttributeModify` | "持续X秒增减Y" |
| 状态标记型 | 眩晕/沉默 | `ApplyTagGroup.ActiveTag` + 无 Effect | "无法移动/释放" |
| 特殊效果型 | 变身/隐身/护盾 | 特化模板或自定义 Lua | 非标准数值变化 |

```
效果跟人走？
├─ 是 → Buff
│  ├─ 数值增减 → 属性修改型
│  ├─ 周期伤害/治疗 → 伤害型
│  ├─ 状态控制 → 状态标记型（ActiveTag 打 PawnState.*）
│  └─ 特殊机制 → 变身/隐身模板 或 Lua 钩子
└─ 否（固定区域） → 电磁区（mechanisms/world-play）
```

## 资产与结构总览

- 资产创建：物编 `editor_type='Skill'` / `asset_type='Buff'`，官方 **26 个模板**（⭐ 编辑器实拉对账，旧记 31 勘误；空模板/流血/燃烧/定时炸弹/冰冻/眩晕/冻结/治疗法球buff/自瞄/无限子弹/隐身/被透视/被嘲讽/静态模型-掉落盒/主角骨骼-僵尸法师/怪物变身-光子鸡…全名单见 entity 域 knowledge/buff/authoring.md），`objed_query_templates('Skill','Buff')` 查全表
- 配置结构（全部 CDO 反射）：

```
PersistEffectBuff (CDO)
├── ApplyTime: float           — 生效时长（<0 为无限）⚠️ 不在 BuffInfo 里
├── PETags: FGameplayTagContainer    — 类型Tags（仅筛选分类，不参与互斥）
├── bPersistOnUnapply: bool       — Unapply 时缓存 CD/层数，下次装载恢复
└── BuffInfo: FPEBuffInfo
  ├── UIInfo: FPEBuffUIInfo      — BuffName/BuffDetail/BuffIcon(FSoftObjectPath)/bShowUI
  ├── ApplyTagGroup: FGameplayTagGroups — BlockTag/ActiveTag/InterruptTag/DisableTag（四字段见 pawn-state.md）
  ├── MergeConditionType: 0=无法合并 / 1=同类型合并 / 2=同类型且同来源合并
  ├── MergeTypeMask: uint32 位掩码
  ├── MaxStackNum: int32        — 最大堆叠
  ├── DurationStrategy: EPEBuffDurationType（⭐ 源码确权 PersistEffectBuff.cpp:184-231）
  │   0=Normal 到期全取消 / 1=ReduceStackAndRefresh 到期-1层+时间重置（顺序逐层，每层各活 ApplyTime）
  │   / 2=IndependentCount 每层并行独立计时（ApplyStartTimes 队列，先加的层先到期）（EditCondition: MaxStackNum>1）
  └── BuffEffects: TArray<UPEBuffEffectBase*> — 触发效果数组（Instanced，Outer=CDO）
```

## 官方 Buff 资产速查（实测盘点）

> ⚠️ 检索教训：`search_game_assets` **只匹配中文**，搜 `Buff`/`Speed` 英文词返空/全是图标贴图——找英文命名资产必须 `find_assets_by_class` + 名字过滤（见 common-asset-catalog.md §1）。

| 资产 | 中文名 | 实证配置 | 适用性 |
|---|---|---|---|
| **`Buff_Accelerate_EL_LavaDog`** @ `/Game/UGC/Repository/CG038/Oasis_Monster/Art_Players/Monster/EL_LavaDog/BluePrints/` | 地狱犬加速 | `PEBuffAttributeModify` → `GameAttribute.AttributeName='UGCGeneralMoveSpeedScale'`（`DefinitionText='Character$UGC移动速度倍率'`），`ModifierValueWrapper.Value=0.2`（+20%），`bRepAttrModify=True`，`bModifyForever=False`；另带 1 个 `PEBuffParticle`（地狱犬火焰粒子） | ✅ **通用角色属性，玩家可用**（扛旗加速/跑图加速直接复用）；缺点：名字与粒子是怪物风格，要专属外观需复制改 |
| `PEBuff_AnabolicHormone` @ `/Game/UGC/UGCGame/Skill/SkillTemplate/ActiveSkill/AnabolicHormone/` | 强化激素 | 4 个 Effect（移速**+枪械伤害**），带 UIInfo 图标 | ⚠️ 附带枪伤加成，只要移速时别用 |
| `SprintBuff` @ `/Game/UGC/UGCGame/Skill/SkillTemplate/ActiveSkill/Sprint/` | SprintBuff | **`BuffEffects = []` 空数组** | ❌ **空壳模板**——名字最像但无任何实际效果，按名误选=白挂 |

其余 23 个：`find_assets_by_class('Blueprint', '/Game/UGC/Repository')` + `/Game/UGC/UGCGame/Skill/SkillTemplate` 过滤 `Buff` 关键词列举。

## 合并（去重核心）

**MergeTypeMask 位值（EPEBuffMergeType 枚举位掩码， 反射确权）**：

| 位掩码 | EPEBuffMergeType | DisplayName | 行为 |
|--------|------------------|-------------|------|
| 0（无） | — | — | ⭐ 源码勘误（PersistBaseComponent.cpp:383-407）：CanMerge=false → 新添加**独立共存**（正常 Init/Add）；"吞掉后面的添加"发生在 CanMerge=true 分支（新实例 MarkPendingKill 合并进旧实例） |
| bit0=1 | Refresh(0) | 刷新Buff | 刷新 Buff（持续时间刷到最大） |
| bit1=2 | AppendDuration(1) | 追加时长 | 在原 Buff 上累加持续时间 |
| bit2=4 | Stack(2) | 堆叠 | +1 层 |
| bit3=8 | RefreshTimeOnly(3) | 重置时长 | 只重置时长（不重新触发效果） |
> 真值以 `ue_read enum:EPEBuffMergeType` 为准。样本 Buff_Freeze_LBoss 的 MergeTypeMask=2
> 实为 AppendDuration（追加时长），与其「刷新」描述不符，系样本自身配错。
> 「只刷回 X 秒」应选 RefreshTimeOnly(8) 或 Refresh(1)，⛔ 选 2=AppendDuration 会累加导致时长 >X。

组合速查：

| 需求 | MergeCondition | MergeTypeMask | MaxStackNum |
|------|---------------|---------------|-------------|
| 独立共存 | 0 | — | — |
| 刷新不叠层（刷回最大时长） | 1 | 1（Refresh） | 1 |
| 只重置时长（不重触发效果） | 1 | 8（RefreshTimeOnly） | 1 |
| 叠层（时长策略见 DurationStrategy） | 1 | 4（Stack） | N |
| 追加时长 | 1 | 2（AppendDuration） | — |

## BuffEffect 通用属性（PEBuffEffectBase）

`TriggerTypeMask`（位掩码触发时机）/ `Interval`（触发间隔，=0 每帧；EditCondition: bShowInterval）/ `TriggerDelayTime` / `EffectTriggerConditionType`（0=无条件 1=按层数）+ `OptType`（0=等于 1=大于 2=小于）+ `ConditionValue`。

**TriggerTypeMask 位值（EPEBuffTriggerType 位掩码）**：

| 位值 | 枚举 | 含义 |
|------|------|------|
| bit0=1 | Begin | 开始时触发（挂载瞬间，特效/音效用这个） |
| bit1=2 | End | 结束时触发 |
| bit2=4 | Interval | 按间隔触发（DOT 伤害用 Begin+Interval=5）⭐ 源码确权（PersistEffectBuff.cpp:808-817 TriggerAllLayerInternal）：**按当前层数循环触发**——2 层灼烧每跳双倍；首跳=StartTime+Interval（非 Apply 即跳），Begin 位才是 Apply 即跳（单层一次 cpp:576） |
| bit3=8 | Stack | 层数变化时触发（OnStackChange 逐层 TriggerSingleLayerInternal cpp:666-680——属性修改类逐层挂/撤修改器用这个位） |
| bit4=16 | Lua | 由 Lua 触发 |

## 12 种内建 BuffEffect

| 类 | 说明 | 关键配置 |
|----|------|---------|
| `PEBuffDamage` | 造成伤害 | `DamageConfig`（DamageTypeConfig/DamageValueWrapper/AttrFromCauserOrTarget 0=Causer 1=Target/OnHurtEffectAsset/SourceItemID） |
| `PEBuffRecover` | 治疗恢复 | `RecoverConfig`（RecoverValueWrapper + RecoverTags） |
| `PEBuffAttributeModify` | 修改属性 | `AttributeModify`（FPESkillAttributeItem，见 attribute.md） |
| `PEBuffWeaponAttributeModify` | 修改武器属性 | 同上 |
| `PEBuffTemporaryAttributeModify` | 临时属性修改（触发后自动还原并结束 Buff） | `CalculatorClass` / `AttrItems` |
| `PEBuffAdd` | 添加 Buff | `BuffAddConfig`（BuffClass/StackNum(FIntGetter)/OverwriteTime） |
| `PEBuffRemove` | 移除 Buff | `BuffRemoveConfig`（RemoveType 0=指定类 1=按 Tag；StackNum -1=全移） |
| `PEBuffParticle` | 生成特效 | `ParticleConfig`（AttachParticle/硬引用/AttachParticlePos(FMeshSocketSelector)/OverwriteTime<0 随 Buff 清/bAllowMultiple） |
| `PEBuffSound` | 播放音效 | `BuffSoundConfig`（AkAudioEvent/叠层行为/停止时机 0=不停 1=层数减 2=Buff 结束） |
| `PEBuffSpawnActor` | 生成 Actor | `ActorClass` / `AttachPos`(FMeshSocketSelector) |
| `PEBuffLua` | Lua 自定义 | `LuaFunction`（FBindFunctionSelector：Object+FunctionName） |
| `PEScreenParticle` | 屏幕特效 | — |

## 对象引用写入铁律（ObjectToolset）

Buff 的对象引用字段（UIInfo.BuffIcon / AttachParticle / AttachSound / DamageTypeClass 等）经 ObjectToolset.SetProperties 写入时：

| 字段类型 | 正确写法 |
|---------|---------|
| FSoftObjectPath（如 BuffIcon） | 直接字符串 `"路径.对象名"`（⚠️ `{"RefPath":...}` 会静默置空） |
| TSoftObjectPtr（AttachParticle/AttachSound） | 直接字符串（RefPath 也可） |
| UClass*（DamageTypeClass/BuffClass） | 直接字符串 `"/Script/类名"` 或 `"路径.类_C"` |
| Instanced 子对象数组（BuffEffects） | `{"InstancedClass": "/Script/...", 属性平铺}` 内联创建（持久） |

> `{"RefPath":...}` 只用于「数组元素引用已存在且已持久化的实例」（重排），不是设置对象引用字段值。
> ⛔ `ue.new_object` + RefPath 挂 instanced 数组保存后重载变 None（静默丢数据）；InstancedClass 内联创建才持久。

## Lua 钩子（11 个，bp_lua_find_or_create 建 Lua 后重载）

| 钩子 | 时机 |
|------|------|
| `CanApply_BP(OwnerActor)` | 启动条件（返回 bool） |
| `OnApply_BP(OwnerActor)` | Buff 开始 |
| `OnUnApply_BP(OwnerActor, Reason)` | Buff 结束 |
| `CanMerge_BP(PersistEffect)` | 合并条件（与配置 MergeConditionType 是"与"关系） |
| `OnMerge_BP(PersistEffect)` | 合并行为（可扩展 MergeTypeMask） |
| `Tick_BP(OwnerActor, DeltaTime)` | 每帧（需 `SetTickEnable(true)`，间隔触发型自动开） |
| `OnInterrupted_BP(OwnerActor)` | 被打断（≠ OnUnApply） |
| `OnTotalDurationChange_BP(PreTime, CurTime)` | 总时长变化（改 ApplyTime/层数） |
| `OnStackChange_BP(PreNum, CurNum)` | 层数变化 |
| `CanTrigger_BP()` | 触发前条件 |
| `OnTrigger_BP(Delta)` | 触发效果执行 |

## 使用 Buff 的三个入口

| 入口 | 方式 |
|------|------|
| 技能时间轴 | `PESkillTask_AddBuff`（BuffClass/OverwriteTime/StackNum/TargetType 0=自己 1=全部 Target）/ `PESkillTask_RemoveBuff` |
| Lua 运行时 | `UGCPersistEffectSystem.AddBuffByClass(Target, BuffClass, Causer, OverrideDuration, StackNum)` / `RemoveBuffByClass(Target, BuffClass, RemoveNum, Causer)` / `RemoveBuffByTag(Target, Tags, RemoveNum, Causer)`（-1=全移） |
| 抛体 EffectList | BuffAction（见 mechanisms/projectile） |

## 特化模板速查（属性直接在 CDO，不在 BuffInfo）

**隐身 Buff**：`InvisibleMaterial` / `SelfAlpha`（自己视角）/ `EnemyAlpha`（敌方）/ `FriendlyApha`（友方，注意拼写少 l）/ `InvisibleColor` / `EnemyVisibleDistance`（敌人近于此距离显形）/ `SelfSoundVolumeRate`

**被透视 Buff**：`OcclusionHighlightColor` / `OcclusionHighlightType`（0=仅 Causer / 1=Causer 及队友 / 2=所有人）

**主角变身 PEBuff_Transform**（26 属性，关键）：`EnableExtraHealth/ExtraHealth`（变身血量）/ `EnterTransformTime/LeaveTransformTime`（过渡期无敌不可操作）/ `ApplySkills`（变身技能组，结束还原）/ `TransformMeshAndAnimType`（0=Pawn 主角骨骼 1=Preset 2=Static 静态模型）/ `TransformSkeletalMesh+TransformScale` / `PawnAnimList`（FPEPawnAnimData：AnimSlot Tag→PoseAnim）/ `WeaponID` / `TransformStaticMesh+MeshRelativeTransform+CollisionType(0=胶囊 1=盒)+CapsuleRadius/Height/BoxExtend` / 相机组（FadeInSpeed/Offset/SpringArmLengthAdditive/SpringArmRotation/AdditiveOffsetFov）

**怪物变身 PEBuff_MonsterTransform**（13 属性）：`TransformMeshType`（0=StaticMesh 1=SkeletalMesh）/ 模型与偏移 / 碰撞 / `MonsterAnimList`（FGenericCharacterAnimData：AnimTag→FAnimationAssetWrapper）/ `EnableExtraHealth/ExtraHealth` / `ApplySkills` / `BehaviorTreeSetting`（FBehaviorTreeReflectSetting：BT 资产+Int/Float/Bool/String 参数 TMap——变身换行为树入口）

## 表现挂载与清理（补录）

UGC Buff **没有**主干式声明式 Montage/子动画容器——表现挂载的现实姿势：

| 表现 | 姿势 |
|---|---|
| 动作/蒙太奇 | PESkillTask 播 Montage（技能侧）或 PEBuffLua 钩子（`OnApply_BP`/`OnUnApply_BP`）手播/手停 |
| 模型/材质/隐身 | Buff CDO 直属字段（见上文特化模板：隐身五字段/透视两字段/变身系）——不用写 Lua |
| 音效/RTPC | `audio.md` 的 Wwise 参数姿势；Buff 内靠钩子调用 |
| 透视/遮挡高亮 | 见下「透视高亮」 |

**清理约定**：Buff 被强拆（`RemoveBuffByClass/ByTag`、被打断）与自然到期都会走 `OnUnApply_BP`——动画/音效的停止逻辑**统一写在 OnUnApply_BP**，不要写在 Tick 或 merge 里（否则强拆残留）。

### 透视高亮（OcclusionHighlight，已实证）

```lua
-- 依据 UGCAPI/UGCPersistEffectSystem.lua + 官方样例（template::GoldHunter Buff_toushi）
-- Buff 载体姿势：OnApply_BP 内客户端分支执行（纯客户端表现）
function PEBuffLua:OnApply_BP(OwnerActor)
  if not self:HasAuthority() then  -- 表现层：客户端执行
    self.OcclusionID = UGCPlayerPawnSystem.AddOcclusionHighlight(OwnerActor, Causer, Type, Color)
    -- Type = EPEBuffOcclusionHighlightType（反射确权 ）：Causer=0（仅Causer透视）/ CauserCamp=1（Causer及其队友）/ All=2（所有人）；ID<=0 无效
  end
end
function PEBuffLua:OnUnApply_BP(OwnerActor, Reason)
  -- 用 ID 移除（防残留）；同族 API UGCPersistEffectSystem.AddOcclusionHighlight 同签名
end
```
⚠️ 与主干 `EPersistEffectClientEvent`（客户端事件枚举）语义对照：主干 C++ 组件的客户端表现分发，UGC 对应物就是"OnApply_BP 内 HasAuthority 分流"。

## 双端与同步（语义级）

- 效果在 **DS 产生**；Apply/UnApply 各一次**下发**客户端；客户端与服务器实体分离 → 客户端回调可能晚一拍/（极端断线）丢——**Buff 的数值效果永远以 DS 属性值为准**，客户端回调只做表现。
- ⭐ **Lua 钩子必须加 DS 端守卫**：Buff Lua 的钩子（`OnApply_BP` / `OnStackChange_BP` / `OnUnApply_BP` / `Tick_BP` 等）在双端都会被派发，
 但「实际修改」（改属性 / 加减 Buff / 生成实体 / 发奖）**只有 DS 端能生效**——入口必须先
 `if not self:HasAuthority() then return end`，再用 `UE.IsValid(...)` 校验 Owner 与缓存引用（防已销毁对象被写入）。
 客户端表现（特效/音效/UI）走 Buff 效果容器的 `PEBuffParticle` / `PEBuffSound` 配置字段，不写 Lua。
 真机范式：`Script/Blueprint/Prefabs/Buffs/tt.lua`。
- 客户端读 Buff 是否存在：`UGCPersistEffectSystem` 查询族 / HasDynamicState（→ `pawn-state.md` 运行时 API），不要靠"客户端自己记了一份"。
- 单人远端 PIE 的 IsServer 陷阱、AddBuff 返回 nil 判据 → 见下避坑表（BP_Flag 三条）。

## 避坑

| ❌ | ✅ |
|----|----|
| `BuffInfo.Duration` | CDO 直属 `ApplyTime`（<0 无限） |
| GrantTags/InterruptTags/BlockTags（字段不存在） | `BuffInfo.ApplyTagGroup.ActiveTag/InterruptTag/BlockTag/DisableTag` |
| MergeTypeMask 按 1=追加 2=刷新记 | 1=Refresh(刷新) 2=AppendDuration(追加) 4=Stack(堆叠) 8=RefreshTimeOnly(重置时长) |
| 手写 OnEnd 还原属性 | TriggerTypeMask 配 Begin，C++ 自动撤销 |
| OnInterrupted 当 OnUnApply 用 | 两者独立触发，逻辑分别写 |
| BuffEffect 直接 append dict / `ue.new_object` 挂 instanced 数组 | ObjectToolset `{"InstancedClass":...}` 内联创建（new_object 挂数组保存后重载变 None） |
| 改完 compile_blueprint | Buff 配置只 `save_package()`（防 CDO 重建） |
| 批量 objed_create/delete 一次 N 个 | 一次不超过 3 个（防超时） |
| save 前 getattr 当真 | save 后 reload 回读验证 |
| Buff 做"固定区域伤害" | 效果不跟人 → 法术场（mechanisms/magic-field） |
| ⭐ 单人远端 PIE 里 client 注入 Add 反复 nil 就死磕参数 | 先查 `UGCGameSystem.IsServer()`——**WeGame 远端 PIE 的 client 注入端 HasAuthority()=true 但 IsServer()=false**，AddBuffByClass 内部按 IsServer 守卫直接 return nil（BP_Flag 实测：client 端 LoadClass OK 但 PBuff=nil/count 恒 0）。**正确验证姿势：`doluastring target="ds"` 注入 DS 端**（IsServer=true，Add/Remove/Get 全通过：PBuff=真实对象、count=1、Remove=true）。⚠️ DS 端 ugcprint 输出**只在 `Saved/Logs/<工程>/DSlog/FullLog/*_realtime.log`**，去 client log 里找 = 永远找不到（别再犯） |
| AddBuffByClass 返回值不当回事 | 返回 `UPersistEffectBuff`，**nil=被拒的直接证据**（官方 GM/TestRequire3 样例都判 nil）——返回值加日志比 GetBuffsByClass 时序猜谜高效得多 |
| `UE.LoadClass('裸资产路径')` | 必须完整类路径 `路径.资产名_C`（BP_Flag 实测：裸路径返回 nil，代码侧 WARN 日志实锤） |
| 扛旗类"持续型"Buff 用 `OverrideDuration=-1` | -1 = 用资产 `ApplyTime`（如地狱犬加速=10s，到期自动消失）；要"持续到主动移除"必须**显式传大时长**（如 99999）+ Remove 兜底摘除（掉旗/销毁时）——BP_Flag 实测姿势 |
| 凭记忆拼调用姿势 | 官方实证三样本：GM 工具 `UE.LoadObject(路径)`+判空+`AddBuffByClass(Pawn, Cls)` 只传 2 参；TestRequire3 `UE.LoadClass(UGCGameSystem.GetUGCResourcesFullPath('Asset/...Xxx_C'))`+判 PBuff nil；BP_Flag `UE.LoadClass(完整路径)` class 对象+`(Pawn, Cls, nil, 99999, 1)` DS 端全通过（PBuff=对象/count=1/Remove=true） |
| FSoftObjectPath（BuffIcon）用 `{"RefPath":...}` | 直接字符串 `"路径.对象名"`（否则静默置空） |
| Offset 用 `Translation/Rotation{W,X,Y,Z}/Scale3D` | `location/rotation{pitch,yaw,roll}/scale` |
| DamageValueWrapper 透传空 GameAttribute/ValueA/ValueB | Constant 只写 `Value` |

---

## 关联机制

- `pawn-state`：ApplyTagGroup 四字段语义与状态互斥
- `attribute`：PEBuffAttributeModify 的属性修改器体系
- `projectile`：抛体 EffectList 挂 Buff
- `magic-field`：固定区域效果选型
- `gameplay-tag`：PETags/ActiveTag 的 Tag 载体
