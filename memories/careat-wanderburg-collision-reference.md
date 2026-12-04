---
name: careat-wanderburg-collision-reference
description: CarEat 参考游戏《吞吞堡垒 Wanderburg》的碰撞口径：车是实体主动撞/碾/吞，小怪不挡路；我们当前是怪不挡车、车半挡怪，两头不靠
metadata:
  node_type: memory
  type: reference
  originSessionId: a22b3d88-ef9f-42aa-8fbe-07f5e1540b4e
  modified: 2026-11-24T02:15:12.391Z
---

参考对象：Steam《吞吞堡垒》(Wanderburg，Randwerk，2025-09-08 EA)。2026-11-24 查证。

## 参考游戏的碰撞口径
- 移动城堡是实心大质量，靠惯性和高重心开，物理碰撞"打滑/笨重"是设计出来的手感，不是 bug。
- 羊群/村民/小马车从车头被"吞"进去；更小的敌方堡垒直接撞毁；撞/吞后城堡体积变大。
- 没有把小怪当墙拦住城堡的设计：挡路的只有地形和更大的建筑。车主动、怪被动，怪是资源不是障碍。

## 对我们项目的含义
现在（见 [[careat-car-movement-and-collision]]）是反的：怪 HitBox 对 Pawn Ignore（怪不挡车、能穿进车体），车 Box 对怪 Block（怪又被半挡，正面 629、侧面停在攻击距离 446），且没有任何撞击/碾压伤害。结果既没有碾过去的爽感，又让近战怪够不到车、侧面卡住。

**推荐方向**：车 Box 对 ECC_Pawn 改 Overlap（地形仍 Block），服务端每 0.1~0.2s 用 `GetOverlappingActorsWithPrimitiveComponent` 查车盒内的怪，按车速结算碾压伤害 + 击退。怪 HitBox 保持 Ignore Pawn，车不被怪挡。
**备选**：维持 Block，把怪攻击距离/技能范围按车盒尺寸调到 650+/700，等于"车是一堵墙"。

2026-11-24 已按推荐方向落地车盒 Overlap + 服务端碾压轮询，细节见 [[careat-car-movement-and-collision]]。

相关：[[careat-chariot-parts-design]]、[[careat-carcannon-autotarget-damage]]。
