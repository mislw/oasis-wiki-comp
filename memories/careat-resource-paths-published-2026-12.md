---
name: careat-resource-paths-published-2026-12
description: CarEat 发布版资源路径迁移：47 处 /CarEat/ 字面量改 GetUGCResourcesFullPath；补 3 个登记；相机 string.find 场景对象保留尾空格
metadata:
  node_type: memory
  type: project
  modified: 2026-12-29T01:34:12.928Z
  originSessionId: da78616e-f46d-42cc-a4ce-15bbc707ee40
---

# CarEat 发布版资源路径迁移（2026-12-22，Codex）

**问题**：编辑器里能加载的资源路径，发布到移动端后根路径不同，Lua 里写死的 `/CarEat/Asset/...` 字面量全部失效（UI 图丢失、技能/模型加载失败）。

**规则**
- 运行时拼资源路径统一 `GetUGCResourcesFullPath('/Asset/...')`（或按 wiki 的标准写法），Lua 里不出现 `/CarEat/` 字面量。
- 本次扫出 47 处 `/CarEat/` 字面量并迁走；`ReferenceAssetList.txt` 补登记 3 个之前漏登记的资源（Lua 字符串引用的资源必须登记，见 [[careat-fx-and-assets]]）。
- 反例/例外：相机逻辑里 `string.find` 判断场景对象名 `:PersistentLevel.SM_Wall9 ` **结尾有空格，保留尾空格**，不要顺手 trim。
- 数据表/资产字段（如 `IconPath`、`OasisCoinIconPath`）属于资产属性，不在此次 Lua 字面量迁移范围；新增时按约定写全路径（[[heqirui-asset-path-convention]]）。

**验证**：静态扫 + 编辑器加载；发布版真机全量路径未逐一验收。

相关：[[careat-camera]]、[[careat-progress-2026-12-29]]
