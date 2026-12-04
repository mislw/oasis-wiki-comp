---
name: heqirui-asset-path-convention
description: 睿哥=HeQirui（RedCliff 主力）的资产路径写法：GlobalConfig 定义时转全路径，使用处直接加载，不做兜底
metadata:
  node_type: memory
  type: reference
  originSessionId: 95f19dc6-eee9-4bfe-b908-42ba722619d9
  modified: 2026-11-16T06:19:43.356Z
---

**睿哥 = HeQirui**，RedCliff 工程 Lua 提交最多的人（278 次），主战场 `Script/Blueprint/UGCPlayerController.lua`、`UGCGameMode.lua`、`Script/GameConfigs/GlobalConfig.lua`。

资产路径写法（2026-11-16 从 RedCliff `Script/GameConfigs/GlobalConfig.lua` 归纳）：

- 路径统一放 `Script/GameConfigs/GlobalConfig.lua` 这类全局配置块，**在定义时就用** `UGCGameSystem.GetUGCResourcesFullPath('Asset/.../X.X')` 转成完整路径；
- 使用处直接 `UE.LoadObject(路径常量)` / `UE.LoadClass(...)`，不再二次转换；
- **不做兜底、不写防御代码**：路径为空或加载失败就是配置错误，不换成占位模型；需要提示时只打一行带路径的日志后跳过；
- 数值/资源全部走配置块 + 注释分节，不在业务函数里写死。

**Why:** 用户 2026-11-16 明确"我们肯定得按照睿哥的来的"；此前我写的"路径留空 → 回退引擎 BasicShapes 方块"在全工程 70+ UGC 项目里没有先例（只有 CarEat 自己用过）。
**How to apply:** 新增资产路径时按此写法；CarEat 战车部件里残留的方块占位属于"模型没接"的显式占位模式，接正式模型时删掉占位分支。相关 [[careat-carcannon-autotarget-damage]]、[[redcliff-comment-style]]、[[responsibility-boundary-own-only]]。
