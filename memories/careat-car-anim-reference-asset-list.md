---
name: careat-car-anim-reference-asset-list
description: CarEat 手机端动画不播的根因：Lua 字符串引用的 /Game 资源必须登记 ReferenceAssetList.txt；已修加载重试，待重打包真机复验
metadata:
  node_type: memory
  type: project
  modified: 2026-11-24T00:45:16.721Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

**根因（2026-11-09/10 手机扫包实证）**：`UGCPlayerPawn.lua` 用 `UE.LoadObject('/Game/UGC/Mesh/Vehicle/Vehicle_1/SM_ST_VH_ArmedCar011_AI_z_Anim...')` 按字符串加载动画。UGC 玩法包只烤「Asset 目录 + 资产属性引用的依赖 + ReferenceAssetList.txt 登记项」，动画只被 Lua 字符串引用 → 没进包 → 手机上 `LoadObject` 返回 nil，`PlayAnimation(nil)` 静默不播、无报错。从手机 `Saved/UGC/1419337991643469568/core.pak`（53MB）里扫：模型/Skeleton/PhysicsAsset/贴图/BP_TransformCar 都在，唯独动画在 ASCII/UTF-16 两种编码下 0 命中。PIE 正常是因为编辑器本体 core.pak 里有。

**已做**：`UGCProjects/CarEat/ReferenceAssetList.txt` 补登记该动画（无后缀，随 `d6e4bae4a`）；加载加 0.5s 重试，只打一次 `UGCPlayerPawn:CarAnimNotLoaded[路径]`，随 `7dfa1726e` 提交，PIE 验证动画正常挂上、无误报。

**未验**：还没重新打包手机包。复验判据：日志出现 `CarAnimNotLoaded` = 资源没进包；没出现但动画仍不动 = 查单节点动画兼容性。真机日志拉取见 [[ugc-mobile-log-pull-mtp]]。

**How to apply:** 凡是 Lua 按路径引用的 /Game 资源（动画/音效/贴图）都要登记，否则 PIE 正常、手机丢失。
