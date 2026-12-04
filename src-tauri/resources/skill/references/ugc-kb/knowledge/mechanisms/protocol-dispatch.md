---
source_type: skill-knowledge
module: ugc-gameplay/mechanism
title: 协议分发总线（统一发送入口 + 多级注册回调 + 多通道）
---

# 协议分发总线

> 引用方：客户端/服务器间协议组织（统一入口 + 多级注册回调分发 + 多通道扩展）。

## 1. 统一发送入口

`SendPacket` 统一收口所有下行发送，失败码 -1 打日志——调用方不关心走哪个通道，只传消息与参数。

## 2. 多级注册回调分发（DispatchPacket）

接收侧按消息名逐级回退查找处理函数：

```
NetProtocolSystem.DispatchPacket  → 系统级协议处理
 └─ PacketCallbacks[Msg]     → 全局注册表（按需 require 分片组织）
   └─ Server.FindNetCallbackObj → 绑定对象回调（带对象有效性校验）
```

- `PacketCallbacks` 是全局 `_G.PacketCallbacks` 表，协议名为 key，函数为值——**按需 require 分片**（PacketCallbacks_Home/_Scene 等），避免巨大 switch。
- 回调前校验对象有效性 + 统一 `xpcall` 包裹防崩。

## 3. 多通道同构

DSAgent / MultiDS / MLAI 多通道共用同一套 NetUtil 方法——**新增通道只需加一层 NetUtil 方法**，不散落调用方。

## 4. 骨架（最小）

```lua
-- 注册：全局协议处理（分片组织）
function PacketCallbacks.SomeMsg(data) ... end

-- 发送：统一入口
NetUtil.SendPacket("SomeMsg", data)

-- 接收分发：NetProtocolSystem → PacketCallbacks → 对象回调 逐级回退
```

## 5. UGC 映射

- UGC 网络层（`UnrealNetwork` RPC / Rep 属性同步）是更上层的通信手段；本模式适用于**自定义协议消息组织**——UGC 若有多个自定义协议通道（签到/商店/玩法结算），用"统一入口 + 多级注册"组织，避免大 switch 与散落发送。
- 与 player-lifecycle.md 的存档队列配合：存档消息走统一发送入口 + 队列限速，退出强刷走 immediately 路径。
- **客户端侧同理**（client_entry NetUtil s2c 三层：静态/函数回调/对象回调 + xpcall 隔离 + 对象有效性校验）——UGC 客户端收协议回调时参照。
