---
name: stealitemv2-shanhaige-floor3-platform
description: 山海阁三层「刷金币台子没了」工单结论：资源没丢、三层底板缩放小于二层致边缘台子悬空；邵晟 bebbabf87 已修
metadata:
  node_type: memory
  type: project
  modified: 2026-11-17T01:50:00.711Z
  originSessionId: 4c10aa8c-0822-4222-b388-6487505c5c9b
---

2026-11-17 核对官方工单「三楼刷金币的台子没了」（客户端日志 `022a306d-...log`，14:42:17–14:52:02 那一局，mount 1310267250231558742）。

**日志结论**：房和台子资源全部正常加载——10 个 `BP_House1`、381 个放置点（301 个 `BP_PlacedPoint` + 80 个 `BP_PlacedPoint2`），三层对应 PosID 21–30，没有任何 House/PlacedPoint 资产缺失、无 Lua 报错。客户端日志不记录渲染结果，只能排除资源问题，不能直接证明「看不见」。台子显隐由 `BP_PlacedPoint.bHide` 控制，默认 `true`，客户端只收服务器状态。

**日志里两处真实缺资产（与台子无关，别混进工单回复）**
- `/Asset/Data/Table/UGCTips` 缺失 → `InitAdvancedTipsConfigMap: DT is null`；这张表工程里至今没有。
- 材质 `/Asset/mesh/mat/M_T1` 缺失，实际文件在 `Asset/mesh/mat/tex/M_T1`，是路径写错。

**邵晟修复（已提交 `bebbabf87`【偷鸡v2】调整放置点提高，调整3层大小，2026-11-16 15:36）**
- 三层底板 `lou3`（SM_V2_3F_JICHU）缩放 `(1.201, 1.254, 1.2)` → `(1.3, 1.3, 1.2)`。修复前**三层底板反而比二层**（1.246, 1.299）小，而三层台子排布跨度约 9 米比二层宽，边上那排台子悬在底板外 → 看起来像模型错乱、台子没了。
- 台面 `CG015_Midauturm_jump` 相对高度 -25.7 → -35，Z 缩放 0.384 → 0.4；`SM_TA6` -23.5 → -30。
- 二、三层所有放置点抬高 7~13 单位。

**责任**：山海阁场景/台子归邵晟（ShaoSheng），我们只负责核对日志、回复工单，不重建场景。相关 [[careat-scene-map-ownership]]（同为邵晟负责场景）、[[responsibility-boundary-own-only]]。
