---
name: redcliff-signin-mobile-activity-2026-11
description: 2026-11-04 手机端签到不可用定位：活动模板未下发导致 ActivityComponent assert；另有子大厅工程 ExtendResource 路径冲突可能跑旧签到脚本
metadata:
  node_type: memory
  type: project
  originSessionId: c8239e79-8ef8-4615-b8ef-70a196bceba5
  modified: 2026-11-04T01:36:21.730Z
---

2026-11-04 手机端（外研线，子玩法 1408156440634338048「三国守城：无双」）签到入口不可用。两份日志（客户端 backup 为 XOR 0x73；DS 日志明文）显示：

- DS 启动即警告 `[UGCActivitySystem] No ugc_act_template data`，客户端 `UGCActivitySystem.bActivityInfoReady` 永远 false；
- 客户端 ActivityComponent 依赖重试 20 秒后 `LogFatal: Some dependencies are not satisfied`（LuaException，09:18:09 / 09:21:56 两次），活动面板（含签到页签 SignInEventLine）无法建立，MainUI 的 `ActivityManager:OpenMainUI` 入口失效；
- 签到数据链本身正常：SignInEventComponent RefreshSignInData 读档成功、SyncSignedMasks 正常，08:48 签到 UI 打开并刷新过；
- 同一客户端进程先经过子大厅地图工程 15623747345292386046 再进赤壁 4537683451856117717 时，5 个 ExtendResource 优先级目录冲突（GiftPack/Lottery/RankingList/ShopV2/SignInEvent），存在签到脚本被旧工程副本覆盖的风险（对应“签到是旧的”）。
- 编辑器 PIE 日志里没有该 warning，ActivityInfo 正常。

**Why:** 签到入口强依赖官方活动系统，活动模板由平台下发，不在工程内；扩展资源按目录 key 注册，跨工程会撞车。

**How to apply:** 先找平台确认外研线该玩法活动配置是否下发；代码侧可考虑签到入口绕过 ActivityManager 直接 `SignInEventManager:OpenMainUI()`，并复测冷启动直接进图（不经过子大厅）。相关：[[redcliff-gm-system]]
