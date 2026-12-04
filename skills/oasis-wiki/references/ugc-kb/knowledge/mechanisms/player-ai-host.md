---
source_type: methodology
module: ugc-gameplay/mechanism
title: 玩家 AI 托管（UGCPlayerAIHostComponent 挂机走 BT）
---

# 机制：player-ai-host（玩家角色 AI 托管）

> 自动战斗/挂机托管：玩家角色临时按预设行为树自动行动，玩家任意操作即恢复手动。
> 组件：`UGCPlayerAIHostComponent`（挂 **PlayerController** 蓝图）。

---

## 组件配置（PC 蓝图 CDO）

| 参数 | 说明 |
|------|------|
| `AIHostBTAsset` | 托管默认行为树（也可不配，运行时动态传） |
| 没有操作自动托管 | 自由操作下无操作自动进入托管（⚠️ 组件持续生效——不建议直接开，见避坑） |
| 任一操作退出托管 | 托管中玩家任意操作退出 |
| 进入托管挂机时间 | 无操作进入托管的时长 |
| 踢出对局托管时间 | 托管多久后踢出对局 |

## 运行时控制（Lua，**全部仅服务端**）

```lua
-- 获取组件（PC 上按类找）
local Controller = OwnerActor:GetControllerSafety()
local AIHostCompClass = LoadClass("/Script/UGCGame.UGCPlayerAIHostComponent")
local HostComp = Controller:GetComponentByClass(AIHostCompClass)

-- 开启托管（透传行为树）
HostComp:StopAIHosting()           -- 先停旧托管
HostComp.AIHostBTAsset = self.AutoCombatBTAsset
HostComp:StartAIHosting()

-- 退出托管
HostComp:StopAIHosting()
```

## 避坑

| ❌ | ✅ |
|----|----|
| 组件上直接勾"没有操作自动托管" | 全局持续生效→玩家刚进来挂机就托管；挂机托管逻辑**运行时按玩法状态开关**（战斗内 StartAIHosting + bAutoStartAIHost 组合控制） |
| 客户端调 StartAIHosting/StopAIHosting | **仅服务端** |
| 忘 StopAIHosting 直接换 BT | 先 Stop 再改 AIHostBTAsset 再 Start |
| BT 用怪物域知识随便拿一棵 | 玩家托管 BT 的目标选择/移动要适配玩家控制路径（可参考 ugc-workflow-monster 的 BT 域知识） |
