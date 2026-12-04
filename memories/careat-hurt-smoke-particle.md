---
name: careat-hurt-smoke-particle
description: "CarEat 炮弹/受击烟雾的真正来源与关法：投射物 EffectList 的命中粒子 + 官方 P_Characters_hurt；含\"读非粒子组件 Template 会刷爆日志\"的坑"
metadata:
  node_type: memory
  type: project
  originSessionId: 8b014637-e709-4404-b27c-824daa0345d0
  modified: 2026-11-24T06:51:15.589Z
---

2026-11-24 排查「战车/怪物身上一大团黑烟」。结论分两层，别再只盯着一个。

## 1. 炮弹命中烟雾 = 投射物自带的命中特效（根因）
`BP_TurretShell`（炮塔弹）和 `CarCannonShell`（主炮）都继承官方 `BP_PEProjectile_M202Bullet`，蓝图的 `EffectList[0].Effects` 里有 5 个 instanced 子对象：`ProjectileActionEffect_Particle / Audio / RangeDamage / Destroy / RangeShake`。其中 Particle 的 `ParticleTemplate` = 官方 `/Game/Arts_Effect/ParticleSystems/Impacts/P_Impart_B32_M202`，`bIsEnable=True`。炮塔一秒一发，每发命中炸一团黑烟，看着就像一直在冒烟。
**改法**：Python 取 BP 的 CDO → 遍历 `cdo.EffectList[i].get_field('Effects')` → 命中 `ParticleTemplate` 的那个子对象改 `bIsEnable` / `bAdjustParticleScale` / `ParticleScale` → `bp.save_package()`。最终口径（罗定）：两个炮弹都**保留**命中烟，`bIsEnable=True`、`bAdjustParticleScale=True`、`ParticleScale=(0.4,0.4,0.4)`；想调大小只改 `ParticleScale` 一个字段（`bAdjustParticleScale` 必须是 True 才生效，默认是 False）。
字段清单见 `ue_read queries=["schema:ProjectileActionEffect_Particle"]`。

## 2. 受击烟雾/流血 = 官方 P_Characters_hurt / P_Blooding_01
命中时以 **AEmitter 演员** 形式生成在被打的角色身上（日志里是 `Emitter_N.ParticleSystemComponent0`），来源是怪物爪击技能 `Asset/Blueprint/Prefabs/Skills/PESkill_Monster_Claw`。官方 `/Game` 资源只读，不能复制或改。
客户端清理：`Script/Blueprint/UGCPlayerController.lua` 的 `KillHurtParticles()`，每 0.05s 扫本地 Pawn + 3000cm 内 `Emitter`，模板名命中就 `Deactivate`+`SetVisibility(false)`，Emitter 演员再 `K2_DestroyActor()`（光停发射会被重新激活）。

## 坑：读非粒子组件的 .Template 会刷爆日志
`GetComponentsByClass(Actor, ActorComponent)` 拿到全部组件后挨个读 `Comp.Template`，非粒子组件（ArrowComponent/StaticMeshComponent/UAEMeshComponent…）每次访问都抛 `Lua_GetPropertyValue Failed: PropName [Template]: property not exist` 并写完整堆栈，**pcall 拦不住日志**。玩家 Pawn 94 个组件 × 10Hz ≈ 每秒 300 行，3 分钟日志 32MB，PIE 直接卡成幻灯片。
正确做法：`GetComponentsByClass(Actor, UE.LoadClass('/Script/Engine.ParticleSystemComponent'))` 只取粒子组件再读 Template。`Comp.SetTemplate` 存在性判断也会抛同样的错，别用。

## 排查套路（可复用）
- 最快的是客户端 FullLog 里的 `ActivateSystem ... Template xxx`，能直接看到模板名和宿主组件路径。
- 客户端 `ue_pie doluastring` 可跑 `GetAllActorsOfClass`/`GetComponentsByClass`，但 `GetAllActorsOfClass(_, Actor)` 有 1000 个上限。
- `K2_GetComponentsByClass` 没暴露；`reloadlua` 换不掉已经在跑的定时器闭包，改定时器逻辑必须重启客户端。

相关 [[careat-carcannon-autotarget-damage]]、[[ugc-pie-verification-pitfalls]]、[[ugc-asset-operations]]。
