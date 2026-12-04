---
source_type: methodology
module: ugc-gameplay/fx
title: 特效与挂点（角色/组件挂 VFX）
meta:
 evidence: 平台实证（RAG api_cards）+ 外部项目蒸馏（DefendOasis/DFW）
 status: active
---

# 特效与挂点（fx）

> 需求词：挂特效 / 角色特效 / 挂点 / 骨骼挂点 / Socket / 光环 / 受击特效 / 武器特效 / 粒子 / particle
>
> 表现层机制：把粒子/VFX 挂到角色或组件的挂点上跟随运动。**Attach 规则语义（SnapToTarget/KeepRelative）不在此维护**——见 `object-component.md`（Attach 三件套）。

## 〇、API 面边界（先看，防找错）

- **UGC 没有专用特效封装库**（无 UGCParticleSystem/UGCFXSystem 之类）—— RAG api_index 两轮检索实证。纯特效 API 面 = `UGCGameSystem.SpawnEmitter*` 三件套（包装 GameplayStatics）+ 返回的 UParticleSystemComponent 的 UE 原生控制 + Attach 族。
- **易混淆区分**（RAG 检索高频误命中，别混）：

| 想做的事 | 用什么 | 归属 |
|---|---|---|
| 挂粒子/贴花/VFX Actor | 本文档 §三 SpawnEmitter 族 + Attach 族 | ✅ 特效（本文档） |
| 技能/Buff 载体（外观由特效蓝图呈现，可 `SkillInstance:ActivateSkill()` 激活触发） | `UGCPersistEffectSystem.Add/Remove/Get × Skill/Buff` | ❌ 不是特效——是技能/Buff 系统（combat-skill / buff 域），挂载后返回技能/Buff 实例 |
| 相机震动 | `UGCGameSystem.ClientPlayCameraShake(PC, 类型, 强度, 时长)` / `ClientStopCameraShake`（服务器调，客户端震屏） | 表现反馈（本文档附带） |
| 子弹尾迹开关 | `UGCPlayerControllerSystem.EnableBulletTrackEffect(PC)` | 客户端专属特效开关（官方内置，不可自定义粒子） |

## 一、挂点（Socket）从哪来

三个来源：

1. **骨骼 Socket**（最常用）：美术在角色 SkeletalMesh 骨骼树上定义的命名点。查有哪些：
  - 编辑器打开角色 Mesh 资产 → 骨骼树看 Socket 列表（权威来源）；
  - UE 标准人形骨骼名可直接当 SocketName 用（通识：`pelvis` / `spine_01` / `head` / `hand_r` / `hand_l` 等，具体以该角色骨架为准）；
  - 项目常用业务挂点命名（外部实证）：`Throw_Socket`（手雷/手部，DefendOasis）；
  - ⭐ 主角骨架常用槽位速查（业务挂接 3 官方槽 / 背人 `BodyCarrySocket` / 头盔 / 相机锚点等）：pawn 域 `ugc-workflow-pawn/knowledge/attach-sockets.md`——只记常用，全表按其 §4 脚本现取。
2. **组件根**：不指定挂点时附着到组件原点——SocketName 传 `"None"`（DefendOasis 武器特效实证）。
3. **自定义 SceneComponent**：蓝图里加的 Scene 组件当挂点（特效蓝图自管）。

## 二、挂点查询（运行时）

```lua
local SocketName = "Throw_Socket"
if pawn.Mesh:DoesSocketExist(SocketName) then     -- 先查存在性：不存在会静默回退组件原点（特效"跑脚下"）
  local Loc = pawn.Mesh:GetSocketLocation(SocketName)  -- 挂点世界位置
  local Rot = pawn.Mesh:GetSocketRotation(SocketName)  -- 挂点世界旋转
end
```

- `pawn.Mesh` 是引擎原生骨骼组件，Lua 直接 `self.Mesh` 访问；`GetSocketLocation` / `GetSocketRotation` 为 UFUNCTION（DefendOasis `DoSpawnWeaponVFX` 实证）。

## 三、挂特效路线选型

| 路线 | API | 端点 | 适用 |
|---|---|---|---|
| 粒子挂点跟随 | `UGCGameSystem.SpawnEmitterAttached(粒子, AttachComponent, 挂点名, Location, Rotation, Scale, LocationType, bAutoDestroy)` | **客户端** | 一次性粒子：命中/受击/拾取光柱 |
| 粒子定位版 | `UGCGameSystem.SpawnEmitterAtLocation(WorldContext, 粒子, Location, Rotation, Scale, bAutoDestroy)` | 客户端 | 爆炸/落地（不跟随） |
| 复杂 VFX Actor | `UGCActorComponentUtility.SpawnActor(...)` + `Actor:K2_AttachToComponent(Mesh, 挂点名, SnapToTarget×3, true)` | 服务器（复制跟随） | 带逻辑的特效 Actor（旋转光环/武器幻影） |
| 通用附着 | `UGCActorComponentUtility.AttachToComponent(InActor, 组件, LocRule, RotRule, ScaleRule, SocketName, bWeld)` / `AttachToActor(...)` | 服务器 | 任意 Actor/组件挂接 |
| 贴花挂点 | `UGCGameSystem.SpawnDecalAtAttached(材质, 尺寸, AttachComponent, 挂点名, Location, Rotation, LocationType, LifeSpan)` | 客户端 | 弹孔/印记 |

## 四、粒子组件控制（bAutoDestroy=false 的复用模式）

`SpawnEmitterAttached` 返回 **UParticleSystemComponent**；`bAutoDestroy=false` 时播放完不销毁，可手动控制：

```lua
local Comp = UGCGameSystem.SpawnEmitterAttached(PS, pawn.Mesh, "spine_01", Vector.New(0,0,0), nil, Vector.New(1,1,1), EAttachLocation.SnapToTarget, false)
-- 组件级控制（UE 原生 UFXSystemComponent/UParticleSystemComponent 的 UFUNCTION，通识；
-- ⚠️ Lua 桥可调性未实测——落笔前按三步验证法：项目搜调用 → 元数据核签名 → PIE 试）
Comp:Activate()   -- 播放
Comp:Deactivate()  -- 停止（不再发射，等已有粒子自然消散）
Comp:SetTemplate(新PS) -- 换粒子资产复用组件
```

- 常驻光环的轻量做法 = 常驻组件复用（上式）；带状态机/持续时间的形态表现仍建议走特效蓝图 Actor（§三 VFX Actor 路线，复制语义干净）。

## 五、端点与网络语义（易错）

- `SpawnEmitter*` 系**不网络复制**：客户端各自播。跨端触发走事件（messaging 广播 → 客户端监听后取各自本地 pawn 播）。
- `AttachToActor/AttachToComponent` 是**服务器** API：挂会复制的 Actor 走它；纯表现粒子走客户端 SpawnEmitterAttached。
- DS 端不实例化粒子组件（表现组件仅客户端存在）——Lua 端对粒子组件做 nil 检查天然兼容。
- 特效旋转跟随用 `EAttachmentRule.SnapToTarget`（保持挂点变换）；`bWeldSimulatedBodies=true`。

## 六、常见坑

1. **SocketName 写错不报错**——先 `DoesSocketExist`（否则静默回退组件原点）。
2. **换装/换 Mesh 后 Socket 名随骨架变**——avatar 换模型时挂点表按骨架映射（见 `character-appearance.md`）。
3. **特效 Actor 的清理**：VFX Actor 路线记得销毁旧实例再挂新（`K2_DestroyActor`，DefendOasis 实证），避免叠加泄漏。
4. **挂手部会跟着挥手**（挂点随骨骼动是特性）——想要固定点挂组件根或自定义 Scene。

## 七、实证来源

- **平台实证**（RAG api_cards）：`UGCGameSystem.SpawnEmitterAttached/SpawnEmitterAtLocation/SpawnDecalAtAttached/ClientPlayCameraShake`、`UGCActorComponentUtility.AttachToActor/AttachToComponent`、`UGCPlayerControllerSystem.EnableBulletTrackEffect`；RAG 无专用特效库（两轮检索实证，见 §〇）
- **外部项目蒸馏**：DefendOasis `Blueprint/UGCPlayerPawn.lua DoSpawnWeaponVFX`（GetSocketLocation/GetSocketRotation/K2_AttachToComponent 全链 + Throw_Socket + K2_DestroyActor 清理旧特效实证）；DFW `PlayPickUpAnim`（AddSkillByClass + SkillInstance:ActivateSkill——注意这是技能实例激活，非特效 API）
