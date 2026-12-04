---
name: redcliff-equip-ascension-design-2026-11
description: 赤壁装备升阶：规则口径、已落地范围、遗留待办与三条 UI/贴图/字体坑（完整实现日志在项目缓存 features）
metadata:
  node_type: memory
  type: project
  modified: 2026-11-24T00:45:59.061Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

**规则（策划案 2026-11-03）**：主公-装备界面新增【升阶】二级页签（原有强化/宝石之外第三个）。品质四档绿凡品/紫良品/橙史诗/红传奇，每品质 5 星，共 20 阶，所有部位默认凡品 1 星。升阶消耗 凡/良/玄/奇砺石，每次 +1 星，5 星后进下一品质 1 星；合作挑战产出。砺石超出当前品质时（`IsWhetstoneUseless`）合作结算自动按 `GlobalConfig.EquipmentAscendConvertGold` 转元宝（占位 1040=100/1041=200/1042=400/1043=800），奖励格显示【转化】标签并做缩放动画。解锁：主线第 4 关。

**已落地（提交 73cad859a / 73991848a / 935f17097，用户提交 00f62e9ba）**：King 三级页签 + 升阶页 + 装备格星级；存档字段/RPC/战力增量；砺石物品 1040-1043 与按品质区分图标/牌匾；物品详情获取途径「合作挑战」；合作三路（波次/宝箱/首通）砺石发放与转元宝；合作宝箱池走 `UGCDrop` 204（12 层共用，按层分档要策划给不同 ChestDropID，波次池 201-203 不动）。

**遗留**：二级【升阶】分页没有红点控件（用户决定后续再做）；升阶页被右侧 `ScaleBox_0` 整页缩放约 0.8 未根治；数值全占位；11-09 恢复的页签红点未重启 PIE 验证。

**三条会复发的坑**：
1. **`W(src).Font` 是活引用**，对它 `set_field('Size', N)` 会改掉源控件自己的字号（两天改坏前辈 3 处）。要用 `f = W(src).Font.clone()` 或克隆自己的再改；禁止 `B.set_property('Font', B.Font)`（会把 FontObject 清成 None，文字消失）。
2. **PNG 被按法线贴图导入**（SRGB=False/Compression=1/LODGroup=1）会渲染成怪色；UI 图异常先查这组属性，改成 SRGB=True/Compression=0/LODGroup=0。
3. **别动前辈的页签控件**：曾改页签字体把前辈页签文字搞没，用 `Text_Button_Upgrade` 的 ZZGF26 恢复。调尺寸只动本功能自己的控件。设计空间是 714×964。

完整实现流水账（含每次尺寸迭代/绑定结构变更）见 `RedCliff-315ec4dafe7f/features/20261109-075811-装备升阶功能（数据表+存档RPC+King升阶页，补录）.md`。

相关 [[ugc-wbp-edit-via-mcp-widget-api]]、[[redcliff-reddot-spec-2026-10]]。
