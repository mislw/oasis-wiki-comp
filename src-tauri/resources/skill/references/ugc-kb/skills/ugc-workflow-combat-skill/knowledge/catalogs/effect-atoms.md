# 效果原子表（需求描述 → Task 组合速查）

> 按需读取：当 `intent-to-tags.md` 无法直接命中时，按效果关键词在此表反查 Task 组合。

---

## 效果原子映射表

### 伤害类

| 效果描述 | Task 组合 | 关键参数 | 前置依赖 |
|---------|----------|---------|---------|
| 对目标造成X伤害 | SelectTargets + TakeDamage | DamageValue=X, TargetType=AllTarget | — |
| 对前方扇形范围造成伤害 | SelectTargets(FanPicker) + TakeDamage | Angle, Radius | — |
| 对周围圆形范围造成伤害 | SelectTargets(SpherePicker) + TakeDamage | Radius | — |
| 发射飞行物造成伤害 | SelectDirection + LaunchProjectile | ProjectileClass, Speed | 预创建抛体 |
| 在地面区域持续造成伤害 | SelectTransform + SpawnMagicField | Duration, Radius, Interval | 预创建法术场 |
| 对命中目标造成额外伤害 | TakeDamage × 2（不同 Section 时间） | 第二段延迟触发 | — |
| 近战挥砍伤害 | MeleeAttack | BoxConfig, DamageValue | — |

### 控制类

| 效果描述 | Task 组合 | 关键参数 | 前置依赖 |
|---------|----------|---------|---------|
| 击退目标 | SelectTargets + AddImpulse | ImpulseDir, HitBackParam | — |
| 拉拽目标到自身 | SelectTargets + Pull | SpeedType, LaunchSpeed | — |
| 眩晕目标X秒 | SelectTargets + AddBuff(眩晕Buff) | Duration=X | 预创建眩晕Buff |
| 减速目标 | SelectTargets + AddBuff(减速Buff) | MoveSpeedScale, Duration | 预创建减速Buff |
| 禁锢目标（无法移动） | SelectTargets + AddBuff(禁锢Buff) | GrantTags=Rooted, Duration | 预创建Buff |

### 位移类

| 效果描述 | Task 组合 | 关键参数 | 前置依赖 |
|---------|----------|---------|---------|
| 向前冲刺X米 | Sprint | SprintSpeed, Duration | — |
| 瞬移到目标位置 | SelectTransform + Teleport | TeleportType | — |
| 向后闪避 | Sprint(反方向) 或 AddImpulse(Self) | 方向取反 | — |
| 曲线位移（如月步） | CurveRootMotionMove | CurveAsset, Duration | — |

### 增益类

| 效果描述 | Task 组合 | 关键参数 | 前置依赖 |
|---------|----------|---------|---------|
| 增加X%攻击力持续Y秒 | AddBuff(属性修改Buff) | ModifierOp=Mul, Value=X%, Duration=Y | 预创建Buff |
| 永久增加X点攻击力 | ModifyAttribute | AttrItems=[{Name, Value}] | — |
| 临时增加移速X秒 | AddBuff(移速Buff) 或 ModifyTemporaryAttr | Duration=X | Buff 路线需预创建 |
| 回复X点生命 | RecoverHealth | RecoverValue=X | — |
| 无敌X秒 | AddBuff(无敌Buff) | GrantTags=Invincible, Duration=X | 预创建Buff |

### 召唤/生成类

| 效果描述 | Task 组合 | 关键参数 | 前置依赖 |
|---------|----------|---------|---------|
| 在目标位置生成怪物 | SelectTransform + SpawnMonster | ActorClass | 预创建怪物BP |
| 在脚下生成法术场 | SpawnMagicField(SpawnTarget=Caster) | MagicFieldClass, Duration | 预创建法术场 |
| 在选点生成Actor | SelectTransform + SpawnActor | ActorClass | 预创建BP |
| 生成特效 | SpawnParticle | Template, SpawnTarget | — |

### 复合类

| 效果描述 | Task 组合 | 关键参数 | 备注 |
|---------|----------|---------|------|
| 冲刺并对路径上敌人造成伤害 | Sprint + MeleeAttack（同State并行Track） | Sprint持续=MeleeAttack持续 | 两Track时间重叠 |
| 发射抛体，命中后爆炸并眩晕 | LaunchProjectile（抛体EffectList配 RangeDamage + Buff） | 抛体内配置 | 效果在抛体侧 |
| 选点后瞬移并对周围造成伤害 | SelectTransform + Teleport + SelectTargets(Sphere) + TakeDamage | 按时序排列 | 4个Section |
| 蓄力X秒后释放，蓄力越久伤害越高 | Charge + TakeDamage(Lua方法算值) | ChargeTime, DamageCalc=Lua | 需Lua钩子 |

---

## 使用约束

- 表中 Task 名为简写，实际类名需加 `PESkillTask_` 前缀
- "预创建" 标记的效果需已有对应资产（如抛体/法术场），配置方案中列为前置依赖
- 复合效果的 Section 时间需遵守 `../composition-rules.md` 时序规则
- Buff 相关效果需确认已有 Buff 类的合并/互斥配置（公共机制知识 `mechanisms/buff.md` 本 skill 未随附，不可确认时在方案中标注待核对）
