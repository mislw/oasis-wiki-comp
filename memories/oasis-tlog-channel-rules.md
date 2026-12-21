---
name: oasis-tlog-channel-rules
description: SendGameTlog 仅正式服、SendPgc 仅正式服、SendGrey 仅灰度且跑满一天；1.39 未改
metadata:
  node_type: memory
  type: reference
  originSessionId: 4b33f366-a886-4d25-94c4-b35a7898c62d
  modified: 2026-12-21T00:48:20.000Z
---

官方 wiki《自定义行为统计》（文档 20023，最后更新 2026-10-23；2026-12-07 核对 1.39 版本仍无改动）：

- `SendGameTlog`：唯一支持正式服的通道；Index 范围 `[800800, 804800]`，分三段——`800800-801800` 自定义 TLog 无结构限制、`801801-802800` 货币 TLog、`802801-804800` 物品流转 TLog（后两段有必填字段）；**100 次/分钟/玩法实例**，超出静默丢弃；管理平台查不到，要找官方运营拉数（文档仍写“38 版本暂不支持拉取数据”）。
- `SendPgcGameTlog`：**仅正式服**有效；Index `[800800, 801800]`；目前拉数还得靠它。
- `SendGreyTLog`：**仅灰度环境**有效；ID `[800800, 801800]`；管理平台 `运营数据(体验)` 可查，但要在抢先体验专区跑满一天有效数据后才有统计。

**How to apply:** 别的项目“改完埋点没数据”先按环境对通道：灰度调 `SendPgcGameTlog` 等于没报；用 `SendGameTlog` 去平台查本来就没有；货币/物品区间字段不全也会被判失败。相关 [[redcliff-tlog-rate-limit]]、[[oasis-wiki-maintenance]]。
