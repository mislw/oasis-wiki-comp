---
name: careat-matchmaking-and-start-slots-2026-12
description: CarEat 多人匹配：4/3/2/1 档位 + 局内单槽补人（OpenPlayerJoin、ApplyPlayerJoinLimitCount、MultiModeSetting_0=1001）；出生位 CarStartOffsets 双向防撞；PIE 子模式未跑通
metadata:
  node_type: memory
  type: project
  modified: 2026-12-29T01:34:12.884Z
  originSessionId: da78616e-f46d-42cc-a4ce-15bbc707ee40
---

# CarEat 匹配档位与局内补人 / 出生位（2026-12-23，Codex）

**匹配档位**
- 借鉴 StealItemV2：4/3/2/1 人档位（小人数档补位逻辑参考 [[stealitemv2-match-team-size-10]]）；配置 `[MultiModeSetting_0]` 对应 1001。
- 局内单槽补人：新人进局走 `OpenPlayerJoin`；按队伍限制 `ApplyPlayerJoinLimitCount({[TeamID]=count})`。
- 坑：同队补人请求会累积，再次请求前必须先停掉旧的补位请求，否则人数越加越多/重复放人。

**匹配验证状态（未完成）**
- PIE 用 `submode_id=1001` 报 `PIE调试失败：项目设置中不存在 SubModeID=1,001`；运行时 `SubUGCKey=0`；没验证成功。要验得先在项目设置/入口里把子模式 1001 配好。

**出生位防撞**
- `CarStartOffsets` 配 4 个出生位；开局两车之间双向 `IgnoreActorWhenMoving`，不互相当障碍撞。
- 防撞只在己方移动时忽略对方，避免卡死。

相关：[[careat-car-movement-and-collision]]、[[careat-progress-2026-12-29]]
