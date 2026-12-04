---
source_type: methodology
module: ugc-gameplay/mechanism
title: 输入控制机制（按键绑定/注入/取值，GameplayTag 驱动）
---

# 机制：input（输入控制）

> 引用方：技能释放/交互/快捷键/驾驶。解决「自定义按键绑定、脚本触发输入、读取输入值」的选型问题。

---

## 1. API 族（UGCInputSystem）

| API | 签名 | 生效范围 | 用途 |
|-----|------|---------|------|
| ⭐ 绑定输入 | `BindInputMapping(BindingOwner, InputTag, TriggerEvent, CallbackFunction)` | 客户端 | 绑定 InputTag 回调（返回索引，-1 失败） |
| 解绑对象 | `RemoveBindingToObject(BindingOwner)` | 客户端 | 解绑该对象所有输入 |
| 解绑索引 | `RemoveBinding(WorldContext, InputBindingHandle)` | 客户端 | 解绑指定索引 |
| ⭐ 脚本触发 | `InjectInputMapping(WorldContext, InputTag, Value)` | 客户端 | 手动触发某 InputTag |
| 读输入值 | `GetInputValue(WorldContext, InputTag)` | 客户端 | 读当前值（无则 0） |
| 消耗输入 | `SetBindingConsumeInput(WorldContext, Handle, bConsume)` | 客户端 | 设是否吞掉后续输入 |

---

## 2. 关键规则

- **输入由 GameplayTag 标识**：`InputTag` 是 `UGCGameplayTag|string|FGameplayTag`，用 `STExtraGameplayStatics.RequestGameplayTag(InputTag)` 转换。
- 绑定前用 `UGCGameplayTagSystem.IsUGCGameplayTag` / `BlueprintGameplayTagLibrary.IsGameplayTagValid` 校验。
- 回调签名 `function(InputValue: float)`，TriggerEvent 走 `ETriggerEvent` 枚举。
- 仅客户端生效，服务端输入需走 RPC 转发。

---

## 3. 典型范式

```lua
-- 绑定自定义技能键（客户端 PlayerController）
local Tag = STExtraGameplayStatics.RequestGameplayTag("InputTag.Skill.Q")
UGCInputSystem.BindInputMapping(self, Tag, ETriggerEvent.Triggered, function(Value)
  self:OnSkillQPressed()
end)

-- 脚本模拟按键（自动测试/GM）
UGCInputSystem.InjectInputMapping(self, Tag, 1.0)
```

---

## 3.5 官方库 API（UGCInputSystem， RAG 验真）

| API | 签名 | 说明 |
|-----|------|------|
| 绑定 | `UGCInputSystem.BindInputMapping(BindingOwner, InputTag, TriggerEvent, Callback)` → **int32 索引（-1=失败）** | 回调签名 `fun(InputValue: float, ...)`；客户端生效 |
| 轴查询 | `UGCInputSystem.GetInputValue(WorldContext, InputTag)` → float | 按住类输入的当前值（未找到返回 0）——摇杆轴/渐进动作用 |

- **InputTag 三形态自适应**：UGCGameplayTag 对象 / string（内部自动 `RequestGameplayTag`）/ FGameplayTag 均可传，非法时打日志返回 0/-1；
- 绑定索引保留——配合 `RemoveBinding`（按索引/Owner）实现精确解绑（比 RemoveBindingToObject 更细粒度）。

---

## 4. 键位来源与生命周期（补强 ）

- **InputTag 从哪来**：`InputTag.*` 前缀 Tag 在编辑器**输入配置**中预定义（键位 ↔ InputTag 的映射由 InputMappingPreset 载体承载）；自定义 Tag 需先在 `UGCGameplayTags.ini` 注册再用于绑定（gameplay-tag.md）。
- **常用 TriggerEvent**：`Started`（按下）/ `Triggered`（持续按住，逐帧触发）/ `Completed`（释放）。移动类用 Triggered，技能用 Started。
- **生命周期纪律**：
 - 绑定持有者是回调的 self——Pawn 死亡/模式切换/对局结束**必须** `RemoveBindingToObject(BindingOwner)`，否则悬空回调打已销毁对象；
 - 重入防护：同一 Tag 重复 Bind 会叠加回调，重绑前先解绑或用守卫标志；
 - `SetBindingConsumeInput` 用于"我处理了就吞掉"，防止同键多系统重复响应。

---

## 关联机制

- `gameplay-tag`：InputTag 本质是 GameplayTag
- `combat-skill`：技能释放绑定输入
- `messaging`：输入事件 → 广播技能意图
