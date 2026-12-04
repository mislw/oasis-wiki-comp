---
source_type: methodology
module: ugc-gameplay/mechanism
title: 动画表情机制（蒙太奇/表情/Tween 补间）
---

# 机制：animation（动画/表情/Tween）

> 引用方：技能动画/表情/舞蹈/过场。解决「播放蒙太奇、表情动作、程序化补间」的选型问题。

---

## 1. API 族

### 蒙太奇动画（技能/动作）

| API | 签名 | 用途 |
|-----|------|------|
| 播放蒙太奇 | `UGCGenericCharacterSystem.PlayAnimMontage(GenericCharacter, AnimMontage, InPlayRate)` | 怪物/角色播动画（客户端） |
| Tag 播放 | `UGCGenericCharacterSystem.PlayAnimMontageByTag(GenericCharacter, AnimGameplayTag, InPlayRate)` | 按 GameplayTag 播 |
| 直接播 | `CasterActor:PlayAnimMontage(AnimMontage, Rate, "Default")` | Pawn 原生（技能动画） |
| 停止 | `CasterActor:StopAnimMontage(AnimMontage)` | 停旧动画 |
| 覆盖动画 | `UGCGenericCharacterSystem.RemoveOverrideAnimAsset(Char, Data, BlendTime)` | 移除覆盖 |

### 表情/展示动画

| API | 签名 | 用途 |
|-----|------|------|
| ⭐ 展示播动画 | `UGCCharAvatarShowcaseActor:PlayAnim(NewAnimToPlay, bLooping)` | 展示位播放表情/舞蹈 |
| 展示 Avatar | `AvatarDisplayActor:ServerShowAvatar(UID)` + `ClientRPC_PlayAnim` | 展示形象 + 播动作（XiuXianJiYuan 显圣范式） |

### Tween 补间（程序化动画）

| API | 用途 |
|-----|------|
| `UGCTweenSystem.TweenFloatValue(From, To, Duration, Easing, Callback)` | 数值补间 |
| `UGCTweenSystem.TweenActorLocation(Actor, To, Duration, Easing)` | 位移补间 |
| `ConfigureTween(Handle, Delay, RepeatCount, bYoyo, RepeatDelay)` | 延迟/循环/Yoyo |
| `PauseTween` / `ResumeTween` / `KillTween(Handle)` | 暂停/恢复/销毁 |

---

## 2. 关键规则

- 蒙太奇资源是 `UAnimMontage`（`UE.LoadObject`），表情是 `UAnimationAsset`。
- 技能动画范式：`StopAnimMontage(旧)` → `PlayAnimMontage(新)` → 记录 `SkillAnimMontage`。
- 表情/舞蹈走 `UGCCharAvatarShowcaseActor:PlayAnim`（展示位 Actor），非主 Pawn。
- Tween 是服务器&客户端双端，适合 UI 数值/位移动画。

---

## 关联机制

- `combat-skill`：技能动作动画
- `avatar`：展示位表情/舞蹈
- `input`：表情快捷键
