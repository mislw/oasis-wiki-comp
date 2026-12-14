---
name: careat-new-lua-needs-bindfiles
description: CarEat 新建 Lua 模块必须登记 UGCLuaBindFiles.txt，否则 DS 找不到文件，热重载后 UGCPlayerPawn.ReceiveTick 每帧报错、怪物/碾压行为异常
metadata:
  node_type: memory
  type: project
  originSessionId: 12efa539-d2a2-4739-ab3e-49caf678acb2
  modified: 2026-12-08T10:26:23.513Z
---

2026-12-08 排查"怪贴近后不攻击、伤害判定怪"时发现：新建的 `Script/Common/CarCamera.lua` 没写进 `UGCLuaBindFiles.txt`，DS 报 `LuaLoadError: file not found .../_dkfv6vtndmnh67/CarEat/Script/Common/CarCamera.lua`（客户端读得到，DS 读不到）。同一秒热重载后 DS 的 `UGCPlayerPawn:ReceiveTick` 每帧抛 `attempt to perform arithmetic on a userdata value (local 'self')`，一局累计一万多条。

**Why:** DS 只加载 bind 列表里的脚本；热重载又会破坏已有实例的方法派发（见 [[careat-carcannon-autotarget-damage]] 末尾那条）。两个叠在一起，服务端车的 tick 整个失效，表现为怪/车逻辑像坏了。

**How to apply:** 新增 `Script/Common/*.lua` 先加进 `UGCLuaBindFiles.txt`（按字母序），然后整局重开 PIE，不要 reloadlua。排查"服务端行为怪"先 grep DS 日志的 `LuaLoadError` 和 `ReceiveTick`。
