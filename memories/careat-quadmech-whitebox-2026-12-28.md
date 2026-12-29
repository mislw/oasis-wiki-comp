---
name: careat-quadmech-whitebox-2026-12-28
description: 12-28 用户发 AI 概念图要做四足机甲；Sculta 白模 v1 在 D:/Documents/CarEat-Sculta/QuadMech-20261228，含 6 炮位 + A_hang/Muzzle 预留
metadata:
  node_type: memory
  type: project
  originSessionId: 80ab154f-bdc9-470f-827c-953fe36e400d
  modified: 2026-12-28T08:12:36.519Z
---

2026-12-28 用户给了一张 AI 生成的四足机甲概念图（四腿蜘蛛式、主炮在车头偏左、右肩带侧炮的装甲舱、车顶两座三联装炮塔、顶置传感器+天线），要求先用 Sculta 做白模。

结论口径：能做结构/比例白模；做不到图里的写实碎件密度，细节后续走贴图。分阶段：白模 → 细节 → 贴图 → 腿走 BoneDry。

白模 v1 产出：`C:/Users/Administrator/Documents/CarEat-Sculta/QuadMech-20261228/`（model.py 生成 QuadMech.sculta，218 零件全 WT=ok；Assembly.glb、Sculta.png 四视图、Hero.png 3/4 渲染、README.txt 里有完整挂点表）。约 4.6m 长（含炮）/3.6m 宽/2.68m 高，单位 mm。

炮位按项目约定预留（车头 -X，+Y=玩家左=R_ 前缀）：
- 1 车头左 R_FrontMount = 顶炮 Pod A；2 车头右 L_FrontMount = 顶炮 Pod B；4 车身中右 L_MidMount = 右侧副炮
- 3 车身中左 R_MidMount、5 车尾左 R_RearMount、6 车尾右 L_RearMount 为空，用蓝色占位座+方向箭头
- 主炮 A_hang (-1220,+240,1470) / Muzzle (-2604,+240,1470) 蓝色标记；项目坐标(cm)写在 README
- 遗留待定：槽 4 副炮朝正前，但 GlobalConfig fArcCenter 默认 +90

**Why:** 用户两次强调白模要留出六个炮塔位和主炮挂点，且这是后续接入 CarEat 车型配置的锚点。
**How to apply:** 改模型只改 model.py 再跑 `python model.py`；当前只是白模，未导入项目、无骨骼/贴图。

相关 [[sculta-bonedry-tools]]、[[careat-car-model-config]]、[[careat-tank-muzzle-2026-12-20]]。
