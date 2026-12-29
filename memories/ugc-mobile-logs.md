---
name: ugc-mobile-logs
description: ShadowTrackerExtra-backup 是 XOR 0x73、DS 日志明文；无 adb 用 Shell.Application 走 MTP 拿日志和 core.pak
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-25T03:58:33.896Z
---

## 附录：ugc-mobile-log-decrypt

手机端导出的 `ShadowTrackerExtra-backup-*.log` 是单字节 XOR 加密，key = 0x73（用开头 `Log file open, ` 可验证）。按字节 `out[i] = data[i] ^ 0x73` 还原即可得到明文。

`.log.zip`（解压后 `user/localfile/<id>.log`）一般是 DS 侧明文日志，不需要解密；手机一次对局通常是客户端日志 + DS 日志两份。

本机没有可用 Python（WindowsApps 里的 python 是商店存根），用 Node（`~/.dsh/dsh-runtimes/.../node`）或 PowerShell 做异或即可。

相关：[[ugc-pie-verification-pitfalls]]

---

## 附录：ugc-mobile-log-pull-mtp

本机没有 adb，但可用 PowerShell `New-Object -ComObject Shell.Application`（NameSpace(17) 枚举"此电脑"→找手机设备→GetFolder 逐级下钻）通过 MTP 读手机存储。手机需解锁并连着 USB。

**日志路径:** `Android/data/com.tencent.tmgp.projectg/files/UE4Game/ShadowTrackerExtra/ShadowTrackerExtra/Saved/Logs`。`ShadowTrackerExtra.log` 是当前会话；`-backup-<时间>.log` 是轮转备份（备份文件名时间是轮转时刻，内容可能是更早的会话，别按文件名猜内容）。备份日志是 XOR 0x73 加密，见 [[ugc-mobile-log-decrypt]]。

**坑:** MTP 枚举（Items()）有时漏掉正在写的当前 log；用 `$folder.ParseName('ShadowTrackerExtra.log')` 点名取 item 再 `$dest.CopyHere($item, 16)` 能拿到。CopyHere 是异步的，要轮询本地文件大小稳定后再用。MTP 的 Size/ModifyDate 经常返回 0/1899，不可依赖。

**玩法包:** 手机端每个上架玩法缓存在 `Saved/UGC/<sub_mode_id>/core.pak`（sub_mode_id 从日志 `SwitchScene Fighting_<id>` / `Linimass Submode<id>` 行取）。把 core.pak 拷回本机后直接 Node 扫字符串即可验证某资产在不在包里（UE4 pak 文件名条目是 ASCII；`SM_ST_VH_ArmedCar011` 扫出 .uasset/.uexp 名但动画名 0 命中即没进包）。运行时工程内容通过虚拟路径 `../../..` + `UGCProjects/<MountId>/` 挂载，手机文件系统上并没有这个散文件目录。

相关：[[careat-car-anim-reference-asset-list]]、[[ugc-mobile-log-decrypt]]

## 12-25 新手机（此电脑显示 `QQ`，HUAWEI HMA-AL00）

同版本 App 1.39.13.26394。12-22 还能正常打完，12-23 起这台机器上 StarFleet / StealItemV2 / CarEat 多个项目的会话都停在 `SwitchScene Fighting_` 后 0.1~0.2 秒的 `LogInit: Create !DynamicWdget ingame`（只在 CarEat 11:45 第一局正常、退出重进第二局又断），不是 CarEat 独有。产物在 `D:\tools\ugc-mobile-logs\2026-12-25\`。MTP 拷贝脚本见同目录 `pull_new.ps1`（注意别把 `$Dest` 参数和 `$dest` 变量同名，PowerShell 不区分大小写会被 `[string]` 约束成字符串）。

## CarEat 手机端标识（12-23 拉取）

sub_mode_id = `1419607569056410112`，日志里对应 `UGCProjectPath[/CarEat/]`、`吞噬战车`。12-22/12-23 两局 CarEat 都在 `SwitchScene Fighting_` 后 0.1~0.3 秒日志中断，最后一行是 `LogInit: Create !DynamicWdget ingame`（闪退特征）。12-23 拉取产物在 `D:\tools\ugc-mobile-logs\2026-12-23\`（`split_careat.js` 可按该 submode 切局）。
