# 技能配置与产出踩坑（精选条目化）

> 合并自 pskill 编辑器操作实测记录 + 编辑器通用踩坑，仅保留对
> 「技能配置方案生成 / 配置步骤说明生成 / Lua 产出」有约束力的条目。全部为实测结论，非推断。
> 编辑器操作通用写入范式（链式直写/整体赋回等）见 `../../ugc-basic-editor-ops/knowledge/pitfalls.md`。

---

## A. 配置方案生成约束（违反必产错配置）

| # | 条目 | 正确做法 |
|---|------|---------|
| A1 | 枚举以 int 写入、读回是字符串名 | 配置时用字符串枚举名（如 `"FromSocket"`）；枚举 int 值 = 声明顺序 0 起递增。真值见 `field-truth.md` |
| A2 | **bitmask 型字段不是枚举** | `CampFilter` 等是位掩码：敌对=4、敌对+中立=6（不是 2）。真值见 `field-truth.md` §8.5 |
| A3 | **整体写入会把未声明字段重置为默认值** | struct 配置必须写全字段，不能只写要改的。实测案例：`DamageTypeConfig` 只写 `CurDamageType` 时内层 `DamageTypeClass` 被重置为 `Engine.DamageType` |
| A4 | 同名属性可能同时存在于 struct 内和顶层 | `PESkillTask_MeleeAttack` 有两个 `DamageTypeClass`（struct 内 + 顶层），两者都要配，不要省略其一 |
| A5 | 数组元素增删的**通道边界**（实测修正） | 旧 `pskill_set_task_property` JSON 数组通道对 TArray 本体增删**堵死**（返回 False / 显式失败）；**Toolset 全量替换通道可用**——标量数组增删正常，仅「instanced 元素含 ReadOnly struct 字段」时 ❌ → 改走**同尺寸 reassign**（写法见 `../../ugc-basic-editor-ops/knowledge/property-write-toolset.md`）。假成功陷阱仍在：`len(arr)`/`as_dict()` 给假阳性，真伪以保存重开后的 `value_text` 为准（`(())` = 没写进去） |
| A6 | 编辑器操作类 API 无幂等保证 | `pskill_add_task_track/section`、`pskill_add_anim_track` 均为无条件新增，重复执行 = 重复 Task（双倍伤害）/叠加播放。步骤说明须"先查已有，命中复用只改属性" |
| A7 | `playback_end` 已废弃 | sequence 时长由**最长 track 自动决定**（引擎侧），不配置该字段 |
| A8 | 物编模板自带 Transition 会劫持流程；且**模板是空壳不是成品** | 选点型技能必须选「选取技能模板」；自命名 State 时须清理模板残留的 `Normal→CastSkill` 直连（否则按键直接施法跳过选点，且自检全绿无告警）。实测模板内容 = 3 状态 + 2 个占位 Tag Task（DynamicStateChange），`anim_track_count=0`，CDO `consume_time=OnActivate`/`cd=none`——**业务 Task/取消逻辑/CD/Transition 全部自行配置**（详见 `editor-config-guide.md` §0.3） | 假设模板自带业务逻辑 → 产出空壳技能 |
| A9 | 被动技能（Triggered 类）必须设 CD | 否则可能连续触发。`pskill_set_skill_cd('timer', 5.0, 1)` |
| A10 | `SelectTransform` 自有字段只有 `SelectMode` + `MaxDistance` | 历史记录的 `Interval`（设 0.2 跟手）在该 Task 上实测**不存在**；选点相关字段一律以 task_detail 查询/`pskill_get_task_properties` 复核为准（见 `field-truth.md` §5） | 照旧表写 Interval → 字段不存在，写入无效 |
| A11 | 引擎事件类中**无 `Cancel`** | 取消不经过状态转移：用 `PESkillTask_ShowCancelBtn`（CancelAction=Deactivate）+ `ConsumeTime=Finish` 实现；错误写 `on='Cancel'` 会报 Event class not found |
| A12 | ConsumeTime 枚举名 | `E_PESKILL_ConsumeTime_Finish`（不存在 `_OnEnd`）；选点取消不扣 CD 靠此值 |
| A13 | 动画 PlayRate 需单独设置 | 动画 section 只定区间；播放速率 = 原始时长 / 目标时长 |
| A14 | Picker 用 `Picker = { ["$class"] = ... }` 形态，禁止 `_picker_class`；`MaxLayer > 1` 时必须同时写 `CurLayer` | 见 `field-truth.md` |
| A15 | **两套轨道索引不是一回事** | `pskill_add_task_track(state)` 返回**全局** index；`pskill_add_task_section(state, 轨道序号, cls)` 用的是**该状态内任务轨道序号**（0/1/2/3）——拿全局 index 当轨道序号传入会写错位置 | Task 落到错误轨道 |
| A16 | **`objed_open_asset` 延迟一帧生效** | `objed_open_asset(name, type)` 与后续 `pskill_set_target_skill(name)` **必须拆成两次 ue_py 调用**，不可写进同一脚本 | 紧跟的 set_target 失败 |
| A17 | **`objed_save_asset` 传资产名，不传路径** | `objed_save_asset('FireBallSkill', 'Skill')`；传完整路径报 `not found in any object editor` | 保存失败 |
| A18 | **物编资产不是 UObject，不能用 `ue.load_object` 回读** | `ue.load_object(None, path)` 报 `argument is not a UObject`——物编（Skill/抛体/Buff）回读用 `objed_query_assets` 或 `pskill_get_*` 系列 | 回读必失败 |
| A19 | **解析失败 ≠ 执行失败（重复写入事故根源）** | `pskill_*` 无幂等：ue_py 返回解析异常（控制字符/json 失败/超时截断）时**先回读现状（pskill_get_sequence_info）再决定重跑**。解析用 `json.loads(s, strict=False)`；调用 timeout ≥ 300s；批量按状态分批、单批输出精简 | 误判失败重跑 → Section 重复 4 倍/多出空轨道（伤害翻倍级事故） |

---

## B. Lua 产出铁律（7 条联调验证）

| # | 铁律 |
|---|------|
| B1 | 委托绑定签名是 `delegate:Add(callback, self)`，不是 `Add(self, callback)` |
| B2 | FVector userdata 不支持 `+`/`*` 运算符，必须逐分量运算 `{X = loc.X + fwd.X * d, Y = ..., Z = ...}` |
| B3 | Actor 位置用 `K2_GetActorLocation()`（非 GetActorLocation），方向用 `GetActorForwardVector()` |
| B4 | 跨端调用必须走 `UnrealNetwork.CallUnrealRPC(pc, obj, "FuncName", ...)` + 目标对象 `GetAvailableServerRPCs` 注册 |
| B5 | InputTag 绑定需要：编辑器 InputMappingPreset DA 配置键位映射 + `UGCGameplayTagSystem.RequestGameplayTag` 获取 Tag 对象 + `ETriggerEvent.Triggered` 枚举 |
| B6 | Lazy 属性连续设同值 OnRep 不触发，使用前必须先重置 |
| B7 | Widget Lua 中 `SetIsFocusable` 等方法不存在，需通过蓝图 CDO 设置 |

补充（绑定与生命周期，详见 `lua-patterns.md`）：

- 绑定函数名必须链式直写：`task.ActivateFunction.FunctionName = 'MyFunc'`，不可赋字符串到 Selector 本身
- SuperClass 顺序：Activate/Apply 放最前，Deactivate/UnApply 放最后
- 动态绑定 `AddInstance` 必须配对 `Remove`，否则重复触发
- 端分离：DS 端不跑视觉逻辑；`self:GetSource()` 默认 nullptr，必须判空
- 临时数据清理放 `ResetTask`（必执行），不要只放 Deactivate（可能不执行）
- `JumpToState` 已异步化——跳转后同帧逻辑不要假设状态已切换

---

## C. 行为级验证沉淀（vm-iter 跑测轮回填——静态检查与编辑器回读都发现不了的缺陷）

| # | 条目 | 说明 |
|---|------|------|
| C1 | **EffectList 嵌套写必须 Instanced 形态** | 索引式修改既有实例（`{"EffectList":[{"Effects":{"0":{...}}}]}`）现为**显式失败**（历史版"假 success 静默 no-op"已修复， 重放实证）。创建/修改一律 `{"EffectList":[{"EventCondition":"...","Effects":[{"InstancedClass":"/Script/....ProjectileActionEffect_XXX","InstancedValues":{...}}]}]}` 显式声明；**写后必回读**校验 |
| C2 | **表现层默认必配，不询问用户** | 官方真实技能统计（90+ 样本）：PlaySound 83% / Camera 80% / SpawnParticle 55% / CameraShake 34% / Consume 26% / StateBranch 20% / ShowCancelBtn 17% / Pull 66%——**逻辑三件套只是骨架**。表现 Task 创建时**必须同时配置真实资产引用**（选型顺序见 `presentation.md` §0：资产目录 → 中文语义搜索 → 近义资产标注待替换），不留空壳、不产占位、不把"资源待定"当交付；无表现需求才可省，且须在方案中声明理由 | 表现 Task 全是空壳（火球技能复盘返工项） |
| C3 | **时间轴锚定动画时长** | 任务 start/duration 锚定动画时长（官方形态 0.667/0.967），不要全 0/0.1 |
| C4 | **周期效果必须显式 `Interval`** | 实测事故（SK_ManaRay）：`PESkillTask_TakeDamage` 漏写 `Interval` → "每 0.1s 结算"退化成"只结算一次"——静态校验与编辑器回读都发现不了。凡周期类 Task（伤害/挂Buff/检测）方案必须显式给 Interval |
| C5 | **PIE 验收有效通道 = 载体怪直调**（2 技能 PIE 实测 ） | 刷模板怪（`SetGeneralCampID(0)`）→ `BrainComponent:StopLogic` 停树 + `SetMaxSpeed(0)` 定身 → `AddSkillByClass` 挂技能 → 直调 `PE:ActivateSkill()`；判据 = 掉血精确值 + Buff 生命周期日志 |
| C6 | **PIE 内新建的技能资产 LoadClass 不可见**（cook 缓存） | `AddSkillByClass` 传 nil 被 pcall 静默吞——新建资产后**必须重启 PIE** 再挂载验证 |
| C7 | **AddSkillByClass 挂载异步完成** | spawn 后立即枚举 `SlotInfoList` 拿不到新实例，下一 tick 后再枚举；`SlotName` 是 tag userdata（`tostring` 给地址，字符串匹配必败）——**按 ipairs 序号**定位槽位 |
