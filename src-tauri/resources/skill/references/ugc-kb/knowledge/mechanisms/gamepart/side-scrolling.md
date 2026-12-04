---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：SideScrolling（横版模板玩法包）
---

# GamePart：SideScrolling（横版）

> 目录：`UGCGame/GamePart/SideScrolling/`——模板玩法包（对应官方模板 `Template_Transverse`）。
> 需求词：横版 / 2D 侧视玩法。

## 用法

- 源码核验：目录仅 `BP_SideScrolling_PlayerComponent.lua` 一个文件且**为空壳**（无公开方法，元表注册型）——真正的横版能力在 `Template_Transverse` 模板工程内，本 GamePart 只是挂载壳；
- ⚠️ 保持占位：横版机制的官方实现要看 `Template_Transverse/Script/`（未蒸馏）；
- 机制层横版评估见 `源仓库踩坑记录（未随包提供，结论已内联于本文） -ios-top10-feasibility.md`（侧视锁轴相机与 2D 动作手感是真边界）。

## 关联

- `movement.md` / `camera-view.md`
