---
name: careat-tuning-doc
description: CarEat 策划调参手册（腾讯文档，2026-11-12 已建）与八个分类；调参入口变了要同步更新
metadata:
  node_type: memory
  type: reference
  modified: 2026-11-24T00:44:53.353Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

《吞噬战车 调参手册（策划用）》：https://docs.qq.com/doc/DYmZjaGVLQWx6VGtu （file_id `bfcheKAlzTkn`，普通在线文档）。失效或改版用 tencent-docs 的 `doc_*` 工具编辑该 file_id，或重新生成。

八节：①驾驶手感（Lua 四常量 + 极速在蓝图）②视角/相机（BP_TransformCar 五项）③战车变身（模型/碰撞/技能/额外血/隐身材料，含"换模型改三处"）④车轮动画（Lua 两常量）⑤加速/战车炮（GlobalConfig + 技能资产）⑥主界面/演示数据（临时）⑦测试期开关（关白模碰撞/关镜头碰撞/释放移动朝向）⑧验证方法（重启 PIE、真摇杆、双端打包）。

维护规则：调参入口（新增/删除参数、位置、默认值）一有变化就同步更新。这份是"我们自己的"文档，可改；策划的数值表只读（见 [[tencent-docs-read-only]]）。

相关 [[careat-camera-and-view]]、[[careat-chariot-parts-design]]。
