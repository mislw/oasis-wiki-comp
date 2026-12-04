---
name: redcliff-gm-system
description: 赤壁 GM 面板扩展方法：Script/utils/GM.lua 加分类与 S_/C_ 命令；DS 上弹 tips 必须走 UnrealNetwork.CallUnrealRPC
metadata:
  node_type: memory
  type: project
  originSessionId: 4db8add7-77a0-4a3c-a3b1-ac73c828e7ee
  modified: 2026-10-30T02:21:59.289Z
---

GM 面板（编辑器调试 UI）会加载 `Script/utils/GM.lua` 的 `GM:Register(DebugUI)`，往返回的 `CurFuncList["自定义"]` 里加分类即可，面板按钮/输入框绑定的命令名就是 GM 表里的函数名。文件里 Register 定义了两次（第二次包住第一次追加合作挑战等分类），新分类加在第二次里。

- `S_` 函数在 DS 执行（签名 `(param, PC)`）；`C_` 函数在客户端执行。DoString 测试时用 `require("Script.utils.GM")` 直接拿表调用；DS 端取 PC 用 `UGCGameSystem.GetAllPlayerController()[1]`（DS 上 GetLocalPlayerController 不可靠）。
- **坑（2026-10-30 实测）**：DS 上直接 `PC:ClientRPC_ShowTipsUI(...)` 会在 `UGCWidgetManagerSystem.lua:563` 报 `PopUpNoticeUI` nil（GM.lua 里老命令也有这个隐患，只是多在错误分支）。服务端函数弹提示必须 `UnrealNetwork.CallUnrealRPC(PC, PC, "ClientRPC_ShowTipsUI", msg)`。
- 改国王等级要同时写 `PC.nPlayerLevel` 和 `UGCGameSystem.GameState.tbPlayerLevel[PC.PlayerKey]`（客户端红点/UI 以同步表为准）并调 `PC:UpdatePlayerLevelAttribute()`；城墙等级改完要 `UnrealNetwork.CallUnrealRPC(PC, PC, "ClientRPC_NotifyWallLevelChanged", n)`。
- 2026-10-30 曾临时加过两批命令：①"红点测试"（设置粮仓库存、满足主城升级条件、主界面按钮全解锁开关）；②"体力测试"（`S_AddPlayerEnergy` 加体力、`S_FillPlayerEnergy` 补满）。两批都测试完后按罗要求全部移除，GM.lua 已与 HEAD 一致；需要再测时按上面方法重新加。
- **坑（2026-10-30）**：给运行中的 PIE 改 GM.lua 后 `reloadlua` 实测不生效，`require("Script.utils.GM")` 和 `UGCGameSystem.UGCRequire` 都返回旧函数表；改 GM 命令后要重启 PIE 才生效。

**Why:** 面板分发机制和 DS 端提示的坑从代码看不出来，试错成本高。

**How to apply:** 加 GM 命令按上述路径改 GM.lua；验证用 DoString 直接调 GM 表函数。相关 [[redcliff-reddot-spec-2026-10]]。
