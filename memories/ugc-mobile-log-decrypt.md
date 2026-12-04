---
name: ugc-mobile-log-decrypt
description: 手机端 ShadowTrackerExtra-backup 日志是单字节 XOR 0x73，解密后才能搜内容
metadata:
  node_type: memory
  type: reference
  originSessionId: c8239e79-8ef8-4615-b8ef-70a196bceba5
  modified: 2026-11-04T01:36:19.264Z
---

手机端导出的 `ShadowTrackerExtra-backup-*.log` 是单字节 XOR 加密，key = 0x73（用开头 `Log file open, ` 可验证）。按字节 `out[i] = data[i] ^ 0x73` 还原即可得到明文。

`.log.zip`（解压后 `user/localfile/<id>.log`）一般是 DS 侧明文日志，不需要解密；手机一次对局通常是客户端日志 + DS 日志两份。

本机没有可用 Python（WindowsApps 里的 python 是商店存根），用 Node（`~/.dsh/dsh-runtimes/.../node`）或 PowerShell 做异或即可。

相关：[[ugc-pie-verification-pitfalls]]
