---
name: ugc-mobile-log-pull-mtp
description: 无需 adb，用 PowerShell Shell.Application 走 MTP 从手机直读 UGC 客户端日志与玩法包 core.pak，附路径和坑
metadata:
  node_type: memory
  type: reference
  originSessionId: 8b53e3c98d8f2eb4
  modified: 2026-11-10T01:02:58.504Z
---

本机没有 adb，但可用 PowerShell `New-Object -ComObject Shell.Application`（NameSpace(17) 枚举"此电脑"→找手机设备→GetFolder 逐级下钻）通过 MTP 读手机存储。手机需解锁并连着 USB。

**日志路径:** `Android/data/com.tencent.tmgp.projectg/files/UE4Game/ShadowTrackerExtra/ShadowTrackerExtra/Saved/Logs`。`ShadowTrackerExtra.log` 是当前会话；`-backup-<时间>.log` 是轮转备份（备份文件名时间是轮转时刻，内容可能是更早的会话，别按文件名猜内容）。备份日志是 XOR 0x73 加密，见 [[ugc-mobile-log-decrypt]]。

**坑:** MTP 枚举（Items()）有时漏掉正在写的当前 log；用 `$folder.ParseName('ShadowTrackerExtra.log')` 点名取 item 再 `$dest.CopyHere($item, 16)` 能拿到。CopyHere 是异步的，要轮询本地文件大小稳定后再用。MTP 的 Size/ModifyDate 经常返回 0/1899，不可依赖。

**玩法包:** 手机端每个上架玩法缓存在 `Saved/UGC/<sub_mode_id>/core.pak`（sub_mode_id 从日志 `SwitchScene Fighting_<id>` / `Linimass Submode<id>` 行取）。把 core.pak 拷回本机后直接 Node 扫字符串即可验证某资产在不在包里（UE4 pak 文件名条目是 ASCII；`SM_ST_VH_ArmedCar011` 扫出 .uasset/.uexp 名但动画名 0 命中即没进包）。运行时工程内容通过虚拟路径 `../../..` + `UGCProjects/<MountId>/` 挂载，手机文件系统上并没有这个散文件目录。

相关：[[careat-car-anim-reference-asset-list]]、[[ugc-mobile-log-decrypt]]
