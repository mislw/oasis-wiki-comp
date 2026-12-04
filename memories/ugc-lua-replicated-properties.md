---
name: ugc-lua-replicated-properties
description: UGC 纯 Lua 变量复制写法：类表字段 + GetReplicatedProperties + OnRep，不用改蓝图；RepLazyProperty 可推 table
metadata:
  node_type: memory
  type: reference
  modified: 2026-11-19T00:31:42.022Z
  originSessionId: 4c10aa8c-0822-4222-b388-6487505c5c9b
---

2026-11-13 调研兄弟项目得到的可用写法（原路径在本机 `UGCProjects/` 下）：

1. **纯 Lua 复制变量** — `Arousal/Script/Blueprint/UGCPlayerPawn.lua`：字段直接写在 Lua 类表里（如 `bIsInSwitchWeaponArea = false`），在 `GetReplicatedProperties()` 里列出名字，再写 `OnRep_<字段名>()` 回调。完全不动蓝图，服务端改值后客户端自动同步，**中途进房的玩家也能拿到当前值**（多播做不到）。
2. **手动推 table** — `AttackConuty/Script/Blueprint/UGCGameMode.lua`：服务端改完调 `UnrealNetwork.RepLazyProperty(obj, "字段名")`，table 也能推（他们推了 `tbLobbyPlayerInfo`）。适合一次推整组状态。
3. **Socket 挂点** — `Blast/Script/Blueprint/BombItem.lua`、Godbeast 同款：`Comp:K2_AttachToComponent(Mesh, "SocketName")` 直接挂骨骼 socket，不用算坐标；先跑一次 `Mesh:GetAllSocketNames()` 确认有没有 socket。
4. **表格读法** — `RedCliff/UGCGameState.lua` 的整表加载模式。

**坑（2026-11-18 CarEat 炮塔实测）**：`GetReplicatedProperties()` 必须**逐个返回字段名**（`return 'a', 'b', 'c'`）。返回一个 table 会被当成 `{字段名, 复制条件}`（官方 `{"__SubObjectRepList","Lazy"}` 就是这种），结果只有第一个字段同步，其余在客户端一直是默认值——炮塔"服务端转了、客户端不转"就是这个原因。

**How to apply:** 需要「新玩家进房能看到别人状态」时优先用第 1 条，替换 ServerRPC+多播+定时重试。CarEat 战车档位/星级正卡在这个短板，见 [[careat-chariot-parts-design]]。
