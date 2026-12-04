# 视听表现配置（动画 / 特效 / 音效 / 镜头）

## 0. ⭐ 默认必配策略（不询问用户）

**表现类 Task（SpawnParticle / PlaySound / CameraShake / Camera / ScreenParticle / PlaySharingAnim / 动画轨道）创建时，必须同时配置真实资产引用——默认直接配，不询问、不留空壳、不产占位。**

选型顺序：

1. **通用资产目录**（若环境附有 `common-asset-catalog.md`，表内路径已验证，命中直接用）
2. **中文语义搜索**：`search_game_assets('火焰爆炸', 30, class_filter='ParticleSystem')`，按 `display_name` 判断用途，取 `path`（英文真实路径）赋值
3. **找不到贴合资产** → 选同主题近义资产并在方案中标注「待替换」；⛔ 禁止只建 Task 不配资源、禁止把"资源待定"当交付

依据：官方真实技能从不省略表现层（PlaySound 83% / Camera 80% / SpawnParticle 55%——见 pitfalls.md §C2）；
表现 Task 空壳 = 交付残缺（火球技能复盘：所有表现 Task 均为空壳，属必须返工项）。

> 按需读取：涉及动画/特效/音效/镜头配置时加载。
> ⭐ 写入形态规范单源：ugc-basic-editor-ops/knowledge/property-write-toolset.md（ObjectToolset 优先，含标量）。

---

## 1. 表现三要素

| 要素 | Task 类型 | 挂载位置 | 生命周期 |
|------|----------|---------|---------|
| 动画 | `PESkillTask_PlaySharingAnim` | Track Section | 随Section（StartTime~EndTime） |
| 特效 | `PESkillTask_SpawnParticle` | Track Section | 随Section / 持续 |
| 音效 | `PESkillTask_PlaySound` / `PESkillTask_UGCMobilePlaySound` | Track Section | 一次性 |

---

## 2. 动画配置策略

### 2.1 选型

| 需求 | 方案 |
|------|------|
| 播放完整技能动画 | `PlaySharingAnim` + 动画资产引用 |
| 动画跟随技能时长 | Section 时间覆盖整个 State 持续时间 |
| 蓄力时循环动画 | 蓄力 State 的 Section 内配置循环动画 |
| 取消技能恢复待机 | State 跳转时自动 Deactivate → 动画混出 |

### 2.2 挂载时机

```
State: CastSkill
├─ Track1(动画): [PlaySharingAnim (0.0 ~ 2.0)]  ← 与攻击时间对齐
├─ Track2(逻辑): [SelectTargets (0.3 ~ 0.5)]
├─ Track3(逻辑): [TakeDamage (0.5 ~ 1.0)]       ← 动画命中帧对齐
└─ Track4(特效): [SpawnParticle (0.4 ~ 1.5)]     ← 略早于命中，晚于动画结束
```

### 2.3 动画资产获取与赋值

```python
# 搜索：技能动画只吃 AnimSequence（动画轨道和 PlaySharingAnim 均不接受 AnimMontage）
hits = ue.search_game_assets('挥砍', 30, class_filter='AnimSequence')
anim_path = hits[0]['path']  # ⚠️ 用 path（英文真实路径），禁用 display_path

# 赋值：动画轨道（end 省略自动按动画时长）
ati = json.loads(ue.pskill_add_anim_track('CastSkill', 'Animation'))['track_index']
ue.pskill_add_anim_section('CastSkill', ati, anim_path, 0.0, 2.0)
```

---

## 3. 特效配置策略

### 3.1 特效类型与挂载

| 特效类型 | 挂载方式 | 典型用法 |
|---------|---------|---------|
| 释放特效 | `SpawnParticle` + SpawnTarget=Self + Socket | 手部/武器发光 |
| 命中特效 | `SpawnParticle` + SpawnTarget=Target | 打击火花/爆炸 |
| 持续特效 | `SpawnParticle` + Attach + 持续lifecycle | 蓄力光环 |
| 弹道特效 | 抛体组件 `ParticleSystem.Template` | 飞行拖尾 |

### 3.2 搜索特效资产

```python
# 用中文语义搜索（推荐）
results = ue.search_game_assets('火焰爆炸', 30)
# 看 display_name 判断用途，不要只看英文文件名
```

### 3.2.1 ⛔ 生命周期铁律（`LifeMode` 必须显式声明）

`SpawnParticle` / `PlaySound` 的**构造缺省是 `Default`（Task 结束时还原）**，
即 Section 一结束就 `OnDeactivateInternal` → 销毁粒子 / `StopSounds()`。
**表现类 Task 的 Deactivate 就是"停表现"**，所以漏配 `LifeMode` = 表现被立刻掐断。

| 场景 | 必须写 |
|------|--------|
| **Triggered 被动**里的表现类动作 | `LifeMode = "SkillDeactivated"`（被动动作窗口是瞬时的，留 `Default` 必失效） |
| 主动技能：特效/音效要延续到 Section 之后 | `LifeMode = "SkillDeactivated"` |
| 主动技能：特效只在 Section 窗口内播 | 可留 `Default`（此时 Section 范围就是设计的效果窗口） |
| 循环音（`bLoop=true`） | `Default`（"播到任务结束"是它的设计语义） |

```lua
-- 配置写法（主动：Section Task 属性 / 被动：Action 容器 Actions[]）
props = { SoftTemplate = "/Game/.../P_X.P_X",
          SpawnTarget = "E_PESKILL_SpawnTarget_Self",
          LifeMode    = "SkillDeactivated" },
```

> 详见 `task-lifecycle.md`「选型表」+ 被动专属章节（含源码链路与 P0-20 静态检查）。

### 3.3 特效资产引用写法

```python
import json
from toolset_proxy import ToolsetProxy

hits = ue.search_game_assets('火焰爆炸', 30, class_filter='ParticleSystem')
hit_path = hits[0]['path']  # ⚠️ 用 path（英文真实路径），禁用 display_path

task = ue.pskill_get_task(state, track, sec)
ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')

# ✅ 软引用（bIsHardReference 默认 false）：FSoftObjectPath 只认「包路径.资产名」字符串
ts.SetProperties(InstancePath=task.get_path_name(), ValuesJson=json.dumps({
    'SoftTemplate': hit_path,          # '/Game/.../P_X.P_X'
}))
# ✅ 硬引用：硬引开关 + 对象引用一次原子写（同样传全路径字符串）
ts.SetProperties(InstancePath=task.get_path_name(), ValuesJson=json.dumps({
    'bIsHardReference': True,
    'HardTemplate': hit_path,          # '/Game/.../P_X.P_X'
}))
# ❌ 旧（被拦）:
#    task.SoftTemplate = hit_path; task.bIsHardReference = True
#    task.HardTemplate = ue.load_object(ue.find_class('ParticleSystem'), hit_path)
# ⚠️ 对象引用值传「/包路径.对象名」；⛔ 不要传 {"RefPath": ...}（FSoftObjectPath 会静默置空）
# ⚠️ 字段名以 ue_read queries=["schema:<Class>?level=full"] 为准
```

---

## 4. 音效配置策略

| 时机 | 配置方式 |
|------|---------|
| 释放瞬间 | `PlaySound` Section 起止=技能激活时间 |
| 命中音效 | 抛体 EffectList 的音频动作类（类名见 entity `effect-catalog.md`） |
| 蓄力循环音 | `PlaySound` + 持续 lifecycle |
| 取消音效 | Deactivate 钩子中播放 |

---

## 5. 镜头语言

| Task | 用途 | 参数要点 |
|------|------|---------|
| `PESkillTask_Camera` | 镜头推拉/偏移 | CameraOffset, Duration |
| `PESkillTask_CameraShake` | 镜头震动 | ShakeClass, Scale, Duration |
| `PESkillTask_ScreenParticle` | 全屏特效 | ParticleAsset |

### 镜头配合时序

```
[蓄力] 镜头缓慢推近（Camera）
[释放] 镜头震动（CameraShake）+ 全屏闪白（ScreenParticle）
[命中] 弱震动 + 命中顿帧（HitStop）
```

---

## 6. 取消/打断时的表现清理

- **State 跳转时**：所有"持续"和"随Section"lifecycle 的表现 Task 自动 Deactivate
- **无需手写清理**：动画混出、特效停止、音效淡出均由框架自动处理
- **例外**：`一次性` lifecycle 的特效（如爆炸）已播完不会被清理，这是预期行为

---

## 7. 选型决策树

```
需要什么表现？
├─ 角色动画 → PlaySharingAnim（Section 时间 = 动画时长）
├─ 释放者身上特效 → SpawnParticle(Self, Socket)
├─ 目标身上特效 → SpawnParticle(Target) 或 OnHurtEffect
├─ 弹道拖尾 → 抛体组件 Template（不走技能 Task）
├─ 镜头效果 → Camera / CameraShake / ScreenParticle
└─ 音效 → PlaySound / UGCMobilePlaySound
```

---

## 8. 避坑

| 坑 | ❌ 错误 | ✅ 正确 |
|----|---------|---------|
| 动画时间不匹配 | Section 2秒但动画 3秒（动画被截断） | Section 时间 ≥ 动画时长 |
| 命中帧错位 | TakeDamage 在动画开始就执行 | TakeDamage Section 起始时间对齐动画命中帧 |
| 特效搜索 | 用 `find_assets_by_class` 搜英文名 | 用 `search_game_assets` 搜中文语义 |
| **特效/音效瞬间消失或被掐断** | 表现类 Task 不写 `LifeMode`（缺省 `Default` = Section/Task 结束就还原） | 显式写 `LifeMode = "SkillDeactivated"`（Triggered 被动里**必写**，见 §3.2.1） |
| 取消后特效残留 | 一次性播放的爆炸特效 | 预期行为，不需处理 |
| 资产加载用 display_path | load_object 传中文映射路径 | 一律取 `hit['path']`（英文真实路径） |
| 动画混搜 AnimMontage | class_filter=['AnimSequence','AnimMontage'] | 技能动画只吃 AnimSequence，单独过滤 |

---

## 9. 模型资产消费路径

技能 Task 不直接引用模型，需蓝图中转（`TASK_SPAWN_ACTOR` / `TASK_ATTACH_ACTOR` 的 `ActorClass` 要蓝图类）：

```python
import json
from toolset_proxy import ToolsetProxy
ts = ToolsetProxy('UGCAskQ.UGCObjectToolset')

# 1. 建 Actor 蓝图 + 挂 Mesh
bp = ue.create_blueprint(Actor, root + '/Asset/Blueprint/BP_Weapon')
ue.add_component_to_blueprint(bp, StaticMeshComponent, 'WeaponMesh')
ue.compile_blueprint(bp)
tmpl = ue.get_blueprint_editable_component_template(bp, 'WeaponMesh')
# ✅ 组件模板属性同样走 Toolset（对象引用传「/包路径.对象名」字符串）
ts.SetProperties(InstancePath=tmpl.get_path_name(), ValuesJson=json.dumps({
    'StaticMesh': mesh_hit['path'],        # '/Game/.../SM_X.SM_X'
}))
# ❌ 旧（被拦）: tmpl.StaticMesh = ue.load_object(StaticMesh, mesh_hit['path'])

# 2. 技能 Task 引用蓝图类（UClass* 传「.资产名_C」生成类路径，不是 bp 本身）
ts.SetProperties(InstancePath=task.get_path_name(), ValuesJson=json.dumps({
    'ActorClass': bp.get_path_name() + '_C',   # '/Game/.../BP_Weapon.BP_Weapon_C'
}))
# ❌ 旧（Strict 下被拦）: task.ActorClass = bp.GeneratedClass
```

- 挂骨骼 Socket：遍历 `ue.load_object(ue.find_class('AnimSequence'), anim_path).Skeleton.Sockets`，按 weapon/hand 关键词筛选 Socket 名
