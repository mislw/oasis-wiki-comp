---
name: stealitemv2-match-team-size-10
description: StealItemV2 匹配改 10/8/6/4/3/2/1 档并补 10 队伍槽位（提交 124ec770e）；服务器只能 4 人的根因是小队玩家数量
metadata:
  node_type: memory
  type: project
  modified: 2026-11-17T01:49:57.776Z
  originSessionId: 4c10aa8c-0822-4222-b388-6487505c5c9b
---

2026-11-16 处理测试单《【偷鸡2】功能拆分》第 7/8/9/10/11/15 条（多人同时匹配进不了同一服务器、2/3 人组队进不去、创房只有 8 人、服务器最多 4 人）。测试单：https://docs.qq.com/sheet/DWFdpb0hzaUR5SnJv?tab=660yr8 （只读）。

**改动（已提交 `124ec770e`【启灵】匹配设置改为十人阶段档位，队伍槽位补至10）**
- `StealItemV2/StealItemV2.ugcproj` 多模式阶段匹配改成 `10/8/6/4/3/2/1`（原来的第一档是 `2队×4人`）。
- `Script/Blueprint/UGCGameState.lua` 的 `TeamID2PlayerKey` 补 `[9]`、`[10]`，否则第 9/10 人没有槽位键。
- 单模式匹配配置不用管（我们走多模式）；用户与睿哥都确认过。

**服务器只能 4 人的根因（2026-11-16 日志实证）**：大厅日志 `TeamDelayTimeTips modelConfig.MaxTeamPlayerNum:4`，这个值来自匹配设置的「小队玩家数量」，`.ugcproj` 里并没有单独配。旧配置第一档 2 队×4 人 → 小队人数 4 → 进局上限 4；同样的数也解释了创房只有 8 人（2×4）。成局档位决定这一局的服务器容量：日志里 3 秒就 `on_start_match_rsp` 命中 `1队×4`，所以那一局只给了 4 个位置，不是代码拦的。改成 `1队×10` 后 `MaxTeamPlayerNum` 应变成 10。

**提交注意**：`UGCLuaBindFiles.txt` 要一起提交（团队三个工程都把它纳入版本管理，见 [[git-workflow-rules]]）；`Thumbnail.png` 是编辑器缩略图噪音，丢弃。

**待验证**：真机 10 人同时匹配、2/3 人组队成局。相关 [[stealitemv2-project-context]]。
