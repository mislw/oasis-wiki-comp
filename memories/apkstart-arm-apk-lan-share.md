---
name: apkstart-arm-apk-lan-share
description: ApkStart 模拟器跑不了 ARM-only 的 UE4 手游（x86_64 镜像转译崩溃）；局域网发 APK 给手机的方法
metadata:
  node_type: memory
  type: reference
  modified: 2026-11-17T01:50:20.299Z
  originSessionId: 4c10aa8c-0822-4222-b388-6487505c5c9b
---

2026-11-16 部署 `RoutineMiku/apkstart`（Electron + Android Emulator，放在 `D:\tool-Apkstart`）后实测：

**跑不了和平精英这类 ARM-only 包**。ApkStart 只提供 `Android 14 google_apis_playstore x86_64` 一份镜像（`src/core/provision.js`），没有 ARM 镜像；APK 里只有 `arm64-v8a`/`armeabi-v7a`，靠 `libndk_translation.so` 实时转译，崩在 `ExecuteGuest … SIGSEGV SEGV_ACCERR fault addr 0x0`。调内存 4→8GB、核数、GPU(swiftshader/swangle/host)、720p/流畅模式、横竖屏都无效，是转译层翻不动 UE4 代码。要测就用真机 / 云手机 / 自带 ARM 转译的国产模拟器（注意官方对模拟器有检测）。设置文件 `%APPDATA%\apkstart\settings.json`；`/data` 扩到 24GB 后缩回需重建分区、会丢已装数据。

**局域网发 APK 到手机（可复用）**：用 node 起 HTTP 服务监听 `0.0.0.0:8899`，只共享目标目录，加一条本子网的防火墙入站规则（Windows 把它标成「公用网络」时不加规则手机连不上）；手机同 Wi-Fi 打开 `http://<电脑内网IP>:8899/`，支持 Range 断点续传。脚本在 `C:\Users\Administrator\AppData\Roaming\apkstart\lan-share\server.js`，访问日志同目录 `access.log`，服务关机即失效。

相关 [[ugc-mobile-log-pull-mtp]]。
