---
source_type: methodology
module: ugc-gameplay/mechanism
title: 玩家控制器（UGCPlayerController）行为拦截钩子族与 PC 本体承载
meta:
 source_repo: 内部机制知识库（内容已内置于本包 knowledge/）
 source_path: 源仓库溯源（原始文档未随包提供，结论已内联于本文）
 generated_at: 
 evidence_mode: local-readonly-mainline + ugc-qa-case
---

# 机制：玩家控制器（PC）行为拦截钩子

> PC（`UGCPlayerController` 的 Lua 模块）上可覆写的"**返回 false 即拦截本次行为**"钩子族，对应主干接口 `ISTExtraPlayerController_UGCEventInterface`（7 个事件，全部玩家 PC 自带实现，无需手动实现接口）。
> 解决"禁止开火/换弹/开镜/切枪/投掷/拾取"类全品类硬需求。 由主干接口契约 + 官方答疑蒸馏。

## 拦截钩子全表（7 个）

| 钩子 | 类型 | 返回值 | 参数 | 生效范围 | 语义 |
|---|---|---|---|---|---|
| `UGC_StartFireControlEvent` | BNE | bool | 无 | **客户端** | 开火拦截，false = 无法开火 |
| `UGC_ReloadControlEvent` | BNE | bool | 无 | **客户端** | 换弹拦截 |
| `UGC_OpenScopeControlEvent` | BNE | bool | 无 | **客户端** | 开镜拦截 |
| `UGC_SwitchWeaponControlEvent` | BNE | bool | `SwitchSlot: ESurviveWeaponPropSlot` | **客户端** | 切枪拦截（可按目标槽位决策） |
| `UGC_ThrowGrenadeEvent` | BNE | bool | 无 | **客户端** | 投掷拦截 |
| `UGC_PickupItemEvent` | BNE | bool | `(ItemID: number, Count: number)` | **服务器** | 拾取拦截（⚠️ 参数只有 ItemID，拿不到 DefineID/实例信息——官方答疑 官方确认此限制） |
| `UGC_InitializationCompleteEvent` | BIE（无返回值） | void | 无 | **服务器** | 初始化完成通知，不可拦截，纯事件 |

依据 主干接口 `full_depth.md` §对外契约 7 行契约表；`UGC_StartFireControlEvent` 返回 false 无法开火另有官方答疑实证（:24 + API 文档截图）。

## 覆写姿势

```lua
-- UGCPlayerController 的 Lua 模块内（Script/Blueprint/UGCPlayerController.lua）
function UGCPlayerController:UGC_StartFireControlEvent()
  -- 场景：比赛未开始禁止开火
  if not MyGameMode.CanFire then
    return false  -- false = 拦截本次开火
  end
  return true    -- 必须显式 return true 放行
end
```

- 6 个拦截钩子是 **BlueprintNativeEvent**：C++ 默认实现返回 true（放行）。Lua 覆写后**所有分支都必须 return 一个 bool**，漏 return 的行为未定义。
- `UGC_SwitchWeaponControlEvent` 带 `ESurviveWeaponPropSlot` 目标槽位参数，可做"只禁近战槽/只允许主武器"这类精细规则（槽位枚举值域见 `contracts/weapon.contract.md` / `ugc-workflow-entity control.md`）。

## 端归属纪律（关键）

| 钩子组 | 端 | 正确用法 |
|---|---|---|
| 5 个 `*ControlEvent`（开火/换弹/开镜/切枪/投掷） | **客户端** | 做本地拦截（UI 提示 + 拦操作）。⚠️ 拦截判断所需的状态必须是**客户端可得的复制状态**（如 GameState 阶段、Replicated 变量）；在 C 端钩子里改服务端权威数据 = 行为不一致 |
| `UGC_PickupItemEvent` | **服务器** | 做权威拦截（按等级/背包容量/白名单），拒绝即不发生 |
| `UGC_InitializationCompleteEvent` | **服务器** | 做初始化后动作：获取组件、绑委托、重连恢复。**断线重连场景在此重取 BackpackComponent 并重绑 `UGC_ItemOperationDelegate`（Timer 延迟 ~3s）**——官方答疑:28 官方范式 |

## PC 本体承载（扩展位与纪律）

- **PC 挂组件 = 标准扩展位**：业务组件挂在 PC 蓝图上（范例：`UGCPlayerAIHostComponent`，→ `player-ai-host.md`）。Lua 侧通过 PC 反射访问 `self.组件名`。
- **PC 引用获取**：`UGCGameSystem.GetPlayerControllerByPlayerKey(PlayerKey)` 等（→ `contracts/player.contract.md`、`gamepart-access.md`）；Lua 内安全取用 `GetControllerSafety` 系封装。
- **GC 引用纪律**：PC 是长生命周期对象，往 PC 上挂的 Lua 模块表/闭包引用与 Actor 同生命周期；在 PC 上缓存其他 Actor（Pawn/武器）引用必须考虑其死亡重建（→ `codewiki/pc-ugc/scriptplugin/object-lifetime-gc.md`）。
- **PC 自身的生命周期覆写点**：除 `UGC_InitializationCompleteEvent` 外，Lua 侧通用的 `ReceiveBeginPlay` 等引擎事件同样可用；玩家进出/重连的全局时序见 `messaging.md` 的 `UGC.Player.PlayerEnter/PlayerExit/PlayerReconnect`（会话生命周期对照表待补 → gap-c02 G3）。

## 典型场景速查

| 需求 | 用哪个钩子 | 端 |
|---|---|---|
| 比赛未开始/倒计时禁止开火 | `UGC_StartFireControlEvent` + GameState 阶段（复制态） | C |
| 禁止换弹（如"弹匣锁定"玩法） | `UGC_ReloadControlEvent` | C |
| 只许用主武器 | `UGC_SwitchWeaponControlEvent(SwitchSlot)` 按槽位判断（槽位全表见 `enum:ESurviveWeaponPropSlot` 反射记录：MainShootWeapon1/2=1,2、Sub=3、Melee=4、HandProp=5 投掷、VehicleWeapon=8、RemoteControlledWeapon=10、GunBag=11） | C |
| 禁止投掷（安全区） | `UGC_ThrowGrenadeEvent` | C |
| 低等级禁止拾取付费武器 | `UGC_PickupItemEvent(ItemID, Count)` 按等级拦截 | S |
| 等级门槛禁止开镜 | `UGC_OpenScopeControlEvent` | C |
| 禁移动/禁视角（更底层） | `UGCGameSystem.SetMoveInputEventEnable / SetLookInputEventEnable`（客户端；PIE 运行时确证存在 ；配套 `UGCMoveEvent/UGCLookEvent` Lua 重载） | C |
| 初始化后绑事件/重连恢复 | `UGC_InitializationCompleteEvent` | S |

## 与其他机制的关系

- 武器域切枪槽位语义 → `contracts/weapon.contract.md`；换弹/开火细节 → `ugc-workflow-entity`（weapon/ 子目录）。
- 角色侧事件（非拦截、纯通知）→ `pawn-blueprint-events.md`（PC 拦"能不能做"，角色事件管"做了之后"）。
- 输入层禁用（按键屏蔽）→ `input.md`（与行为拦截是两回事：input 禁的是输入通道，本表禁的是行为执行）。

## [待验证]

| 项 | 查证方式 |
|---|---|
| 拦截 false 时客户端是否有默认 UI 反馈 | PIE 实测：false 拦截开火后观察有无系统提示 |
| `UGC_PickupItemEvent` 拿不到 DefineID 时按实例精细拦截的替代路径 | 官方答疑 官方答疑 无解 → 用 `ConditionDropCheck`/背包事件兜底验证 |
| PC 上更多可覆写函数（超出本接口的引擎级覆写点） | 编辑器打开 UGCPlayerController 蓝图 → 可覆写函数清单全量导出 |
