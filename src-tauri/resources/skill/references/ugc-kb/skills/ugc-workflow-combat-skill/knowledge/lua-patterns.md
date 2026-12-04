# 技能 Lua 脚本编写知识

> combat-skill 域的 Lua 编写专属知识。

---

## 0. 与编辑器初始化 Lua 共存（必读）

技能蓝图资产 ↔ Lua 文件一一对应，编辑器侧创建/配置资产时会**自动初始化关联 Lua 文件**
（写入标准生命周期回调骨架，如 `OnEnableSkill_BP` / `CanActivateSkill_BP`）。
产出 Lua 时必须遵守：

1. **先定配置，后写 Lua**：配置方案（State/Task/绑定函数名）先明确，
   Lua 中引用的函数名必须与配置一致，不要凭空发明绑定名。
2. **读后追加，禁止整体覆盖**：对接已有 Lua 文件时，在 `return` 之前**插入**
   自定义函数，保留既有生命周期回调骨架；绝不整体重写已有文件。
3. **资产重建会重置 Lua**：配置侧重建蓝图 / 重建 State 时，编辑器会**重写标准骨架**、
   静默冲掉此前追加的自定义函数（SK_ManaRay 实测：蓝图重建、补 StateBranch 两次
   落地各被重置一次）→ 每次资产落地/重建之后都要**回读 Lua** 确认自定义函数仍在；
   迭代期把自定义函数视作"可被覆盖的产物"，配置重跑后立即补写
   （方案中把这一步列为显式后置项）。
4. **一致性自查**：交付前确认自定义函数名与配置中 FBindFunctionSelector 绑定名一一对应。
5. **运行时排坑**：回调不触发 / 伪报错 `bitwise operation`（缓存 chunk + CJK 注释雷）/ owner API
   （GetOwnerActor vs GetOwnerPawn）/ 实例同 slot 互斥 / DS-Client 复制时序 →
   行为约束见 `pitfalls.md`。

> 适用所有「编辑器自动生成/初始化 Lua」场景：技能蓝图、UI Widget、武器蓝图等。

---

## 1. 脚本入口

| 入口 | 触发方式 | 编排中可见性 | 适用场景 |
|------|----------|-------------|---------|
| ① 生命周期钩子 | 系统状态机自动调用 BlueprintImplementableEvent | 编排看不到 | 全局逻辑（激活/退出/CD变化） |
| ② Task 绑定字段 | Section 激活/反激活/周期触发 FBindFunctionSelector | 编排中有 Task 节点 | 特定阶段的定制逻辑 |
| ③ 运行时动态注册 | Lua 内部 AddInstance/RPC | 完全看不到 | 动态事件监听/跨端通信 |

**入口②绑定方式（FBindFunctionSelector）：**

| 字段 | 调用时机 | Lua 函数签名 | 绑定方式 |
|------|---------|-------------|---------|
| `ActivateFunction` | Section 激活时调一次 | `function(self)` | `task.ActivateFunction.FunctionName = 'MyFunc'` |
| `DeactivateFunction` | Section 结束时调一次 | `function(self)` | `task.DeactivateFunction.FunctionName = 'MyFunc'` |
| `TriggerFunction` | Interval>0 时周期调 | `function(self, Delta:float)` | `task.TriggerFunction.FunctionName = 'MyFunc'` |

- Interval 继承自 PESkillTaskPeriod，默认=-1（仅首尾各调一次），>0 时进入周期模式
- 绑定**必须链式直写**，不可 read-modify-writeback

---

## 2. 生命周期回调

> BlueprintImplementableEvent on UPersistEffectSkill，Lua 中直接定义同名函数即可覆写。

| 钩子函数 | 调用时机 | 参数 | 返回值 | 端 |
|----------|---------|------|--------|-----|
| `OnEnableSkill_BP()` | 技能被 Enable 时 | — | bool | S |
| `OnDisableSkill_BP()` | 技能被 Disable 时 | — | bool | S |
| `OnActivateSkill_BP()` | 技能激活（释放）时 | — | bool | S |
| `OnDeActivateSkill_BP(Reason)` | 技能退出激活 | EPESkillDeActivateReason | — | S |
| `OnNextStep_BP()` | 调用 NextStep 时 | — | — | SC |
| `OnCDStateChange_BP(bIsCD)` | CD 状态变化 | bool | — | SC |
| `TryAutoJumpToNextState()` | AI 自动跳转判断 | — | bool | S |
| `OnUpdateChargeState_BP()` | 蓄力状态更新 | — | bool | SC |
| `OnInputActionTriggered_BP(InputEvent)` | 输入事件触发（按下/抬起） | EPersistEffectClientEvent | — | C |
| `CanActivateSkill_BP()` | 释放前自定义校验（BlueprintNativeEvent） | — | bool | SC |
| `OnApply_BP(OwnerActor)` | 技能被装配到角色 | AActor* | — | S |
| `OnUnApply_BP(OwnerActor, Reason)` | 技能卸载 | AActor*, Reason | — | S |
| `Tick_BP(OwnerActor, DeltaTime)` | 每帧（需 `self:SetTickEnable(true)`） | AActor*, float | — | S |
| `OnRep_Source()` | Source 网络同步后客户端回调 | — | — | C |

> 端标注：S=服务端 SC=双端 C=客户端

**Task 基类钩子（BlueprintImplementableEvent on TaskBase/TaskPeriod）：**

| 钩子函数 | 定义位置 | 调用时机 | 参数 |
|----------|---------|---------|------|
| `OnActivate_BP()` | UPESkillTaskBase | Section 激活时 | — |
| `OnDeactivate_BP()` | UPESkillTaskBase | Section 结束/State 跳转时 | — |
| `OnTrigger_BP(Delta)` | UPESkillTaskPeriod | Interval>0 时按间隔周期调用 | float Delta |

---

## 3. 可调用 API

### 3.1 流程控制

| API | 用途 | 端 |
|-----|------|-----|
| `self:GetSource()` / `self:SetSource(obj)` | 技能来源（可能nil，必须判空） | SC |
| `self:JumpToState(Name, Delay, bForce)` | 主动决策跳转到指定 State | SC |
| `self:SetTickEnable(bEnable)` | 开启/关闭 Tick | S |
| `self:CancelSkill()` | 主动取消技能 | SC |

**Source 字段说明：**

`Source` 表示"技能的添加者/挂载源头"，**不是技能拥有者角色**（拥有者用 `GetOwnerActor`）。

| 场景 | Source 实际是什么 |
|------|------------------|
| 武器自带技能 | 武器对象 |
| 被动技能由 EffectModifier 添加 | EffectModifier 实例 |
| 未传 Source 参数的创建路径 | **nullptr** |

- `Source` 可能是 nullptr —— 必须 `UE.IsValid(self:GetSource())` 判空
- `Source` 是 `UObject*` 不是 `AActor*` —— 类型不固定
- `OnRep_Source()` 是客户端回调 —— 常用于补初始化依赖 Source 的表现逻辑

### 3.2 内部属性读写

| API | 说明 | 端 |
|-----|------|-----|
| `self:CheckCDReady() → bool` | CD 是否就绪 | SC |
| `self:CheckCostReady() → bool` | 消耗是否足够 | S |
| `self:ConsumeCD() → bool` | 消耗 CD（**必须检查返回值**） | S |
| `self:ConsumeCost() → bool` | 消耗道具（**必须检查返回值**） | S |
| `self:GetRemainingCDTime() → float` | CD 剩余秒数 | SC |
| `self:GetCDRecoveryTime() → float` | CD 总恢复时间 | SC |
| `self:SetCDRecoveryTime(Time)` | 动态修改 CD 时间 | S |
| `self:GetCDRecoverRate() → float` | CD 恢复速率 | SC |
| `self:SetCDRecoverRate(Rate)` | 设置 CD 速率倍率 | S |
| `self:ChargeCDEnergy(ChargeRate)` | 充能 CD（按比例 0~1） | S |
| `self:ChargeCDTime(ChargeTime)` | 充能 CD（按时间秒） | S |
| `self:RefreshCD()` | 立即刷新 CD | S |
| `self:SetCDMaxLayer(MaxLayer)` | 设置最大充能层数 | S |
| `self:GetChargeTime() → float` | 获取蓄力时长 | SC |
| `self:SetChargeTime(Time)` | 设置蓄力时长 | SC |
| `self:ResetChargeData(MinTime)` | 重置蓄力数据 | SC |

### 3.3 数据传递（跨组件读写）

| API | 说明 | 端 |
|-----|------|-----|
| `self:GetSelectTargetActor(Type) → TArray<AActor*>` | 获取目标数组 | SC |
| `self:SetSelectTargetActor(Actors)` | 设置目标数组 | SC |
| `self:SetSelectTargetOneActor(Actor)` | 设置单个目标 | SC |
| `self:GetSelectDirection() → FVector` | 获取方向 | SC |
| `self:SetSelectDirection(Direction)` | 设置方向 | SC |
| `self:GetSelectTransform() → FTransform` | 获取位置 | SC |
| `self:SetSelectTransform(Transform)` | 设置位置 | SC |
| `self:SetSelectTransforms(Transforms)` | 设置多位置 | SC |
| `self:GetSelectTransforms() → TArray<FTransform>` | 获取多位置 | SC |
| `self:ClearSelectTransforms()` | 清除位置 | SC |

### 3.4 状态查询

| API | 说明 | 端 |
|-----|------|-----|
| `self:EnableSkill()` | 使技能可用 | S |
| `self:DisableSkill()` | 使技能不可用 | S |
| `self:IsSkillEnable() → bool` | 查询是否可用 | SC |
| `self:CanActivateSkill() → bool` | 综合判定可否释放 | SC |
| `self:IsActivating() → bool` | 是否正在释放 | SC |
| `self:GetActivatableReason() → EPESkillActivatableReason` | 获取最近一次释放失败原因 | SC |

### 3.5 表现层

| API | 说明 | 端 |
|-----|------|-----|
| `self:OverwriteSkillUIInfo(Name, Detail, IconPath)` | 运行时改 UI 信息 | SC |
| `self:SetSkillUIVisible(bVisible)` | 显示/隐藏技能 UI | SC |
| `self:GetSkillName() → FName` | 获取技能名 | SC |
| `self:GetSkillDetail() → FString` | 获取技能描述 | SC |
| `self:GetSkillIconPath() → FString` | 获取图标路径 | SC |
| `self:SetShowTipsEnable(bEnable)` | 开启/关闭激活失败 Tips | S |
| `self:SetEnableDirectionInput(bEnable)` | 启用/禁用方向输入 | SC |
| `self:IsEnableDirectionInput() → bool` | 方向输入是否启用 | SC |
| `self:GetDirectionInput() → FVector2D` | 获取当前方向输入 | SC |

> 端标注：S=仅服务端 SC=双端 C=仅客户端

---

## 4. 适用场景

| 必须写脚本 | 纯编排可解决 |
|-----------|-------------|
| 动态计算（距离衰减/蓄力插值） | 固定伤害/固定 Buff |
| 跨帧记忆（累加值/计数器） | 简单标签/概率判断 |
| 条件切换双向逻辑 | 单次触发固定动作 |
| 多分支回调 | — |
| 随机/条件跳转 | — |
| 运行时动态注册事件/RPC | — |

**六类典型场景：**

| 场景 | 代表技能 | 本质 |
|------|---------|------|
| 跨帧数值累加/动态计算 | Charge 蓄力、距离衰减 | Task 只能配固定数值 |
| 一次性配对钩子 | 隐藏/显示角色、无敌开关 | Activate/Deactivate 天然配对 |
| 运行时动态注册事件/RPC | OnComponentHit:AddInstance、CallUnrealRPC | 编排无法声明式绑定运行时对象 |
| 自定义 UI 创建与实时刷新 | 异步 Widget + 进度条 | 非标准 HUD 必须 Lua |
| 状态机随机/条件跳转 | math.random 三选一 | Transition 只能二分 |
| 网络分端特效池化 | 双特效接力无缝循环 | 跨帧状态+时间窗口判断 |

---

## 5. 代码模板

1. **生命周期标准模板**：OnApply_BP → SuperClass 放最前；OnDeActivateSkill_BP → 清理放前、SuperClass 放最后
2. **端分离**：`if self:HasAuthority() then Server逻辑 else Client表现 end`
3. **配对钩子**：Activate 设置 / Deactivate 还原（缓存原值 → 防御性判断后恢复）
4. **蓄力累加**：OnActivate 初始化 → TriggerFunction 周期累加 → 使用时读取
5. **随机跳转**：`math.random` → `self:JumpToState`
6. **防御性编程**：`UE.IsValid(obj)` 必检、SuperClass 必调、Source 判空

```lua
-- ✅ Source 正确用法
function SK_XXX:OnRep_Source()
    local Src = self:GetSource()
    if not UE.IsValid(Src) then return end
    self.OwnerWeapon = Src
end
```

---

## 6. 常见错误

| 错误 | 说明 |
|------|------|
| BindFunctionSelector 链式直写 | 必须 `task.ActivateFunction.FunctionName = 'X'`，不可 read-modify-writeback |
| 内部变量池不能绕过框架 | 只通过 `self:GetSelectXxx/SetSelectXxx` 读写 |
| 生命周期钩子 vs Task 绑定混淆 | 两套互不冲突但独立，排查时先分清通道 |
| SuperClass 顺序反了 | Activate/Apply 放最前；Deactivate/UnApply 放最后 |
| 动态绑定忘解绑 | AddInstance 必须配对 Remove，否则重复触发 |
| 端分离漏写 | DS 端空跑视觉逻辑 |
| Source 不判空 | `self:GetSource()` 默认 nullptr |
| 落地顺序反了 | 先写 Lua 后定配置，自定义函数与编辑器初始化骨架冲突（见 §0）|
| 写 Lua 整体覆盖 | 整体重写已有文件，冲掉已初始化的生命周期回调（见 §0）|
