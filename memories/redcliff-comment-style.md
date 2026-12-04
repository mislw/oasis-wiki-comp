---
name: redcliff-comment-style
description: 注释风格：只写简短功能描述，和前辈写法一致，不写解释性长注释
metadata:
  node_type: memory
  type: feedback
  originSessionId: 4db8add7-77a0-4a3c-a3b1-ac73c828e7ee
  modified: 2026-11-23T06:04:50.829Z
---

写代码注释要和工程里前辈的写法一致：一句话写清功能即可（如 `-- 增加体力`、`-- 体力恢复`、`-- 主城是否可以升级`），不要写理由、影响范围、口径说明这类解释性长注释。

**Why:** 罗 2026-10-30 明确要求"注释写简洁一些，和前辈一样，写功能就是"，保持 diff 干净、风格统一。

**How to apply:** RedCliff / Oasis UGC 项目里新增或修改注释时用简短功能名；解释性内容放给用户的汇报里，不写进代码。出处/理由类说明（如「与英雄升级一致」「避免遮挡材料」）一律不写——2026-11-23 罗再次强调"这个注释我们自己知道就行，要提交仓库的，没必要写出来"。相关 [[redcliff-energy-two-caps]]。
