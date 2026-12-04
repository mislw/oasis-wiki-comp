---
name: stealitemv2-gm-force-brain-item
description: StealItemV2 GM 加「下一只刷新指定光子鸡」的做法，附 Action 模块不能 hot reload 的坑
metadata:
  node_type: memory
  type: project
  originSessionId: 63dfdb18-c999-46ab-8815-184a303bc28a
  modified: 2026-11-17T08:30:21.514Z
---

StealItemV2 的 GM 面板在 `Script/utils/GM.lua` 的 `GM:Register()` 里配置，`自定义` 分页按 `["1.脑腐"]` 等分组，每项是 `{ItemTypeEnum, {{标题, 占位}, {说明}}, "服务端函数名"}`，函数写在同文件 `GM:S_xxx(param, PC)`，DS 弹提示必须走 `UnrealNetwork.CallUnrealRPC(PC, PC, "Client_ShowOperationRet", 文本)`。

2026-11-17 新增「下一只刷新指定光子鸡」（`S_ForceNextBrainItemID`）：
- GM 侧校验 ID 存在于 `BrainItemManager:GetItemConfig()`，把 ID 写进 `UGCGameSystem.GameState.GM_nForceNextBrainItemID`。
- `Script/gamemode/Action_GameStart.lua` 的 `RefreshBrain(nIndex)` 开头加了 GM 分支：有指定 ID 就直接 `self:SpawnItem(nIndex, nForceItemID)` 并清标记，跳过品质权重抽取、灵俑替换和彩绘/青花/赤玉异变。一次性生效，下 5 秒刷新即恢复随机。
- 现有同类钩子可参考 `GM_bForceNextBrainMutation`（下一只必定异变）。

**坑**：`Action_GameStart` 这类 Action 模块用 `ue_pie reloadlua` 热更会直接把正在跑的 Action 打断——日志报 `attempt to perform arithmetic on a userdata value (local 'self')`，商道刷新整局停摆。GameState 上的 GM 标记不受影响，但改 Action 逻辑必须重启 PIE。同类问题见 [[ugc-pie-verification-pitfalls]]。

**Why:** GM 扩展点分散在 GM.lua 和具体业务 Action 两个文件，且热更验证会把功能测挂，不知道就会误判"改动没生效"。

**How to apply:** 以后要给刷新增 GM 开关，照这个模式加即可；改完重启 PIE 验证，不要用 reloadlua。
