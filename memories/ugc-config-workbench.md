---
name: ugc-config-workbench
description: UGC 配置工作台（外部 MCP 工具）的位置、Excel 导入导出流程、实现要点与坑
metadata:
  node_type: memory
  type: project
  originSessionId: 2abbbfdc-e897-4b12-a892-88ff3c94c2f2
  modified: 2026-11-13T00:28:16.197Z
---

2026-10-29 为策划搭的本地工具，已通用化为「UGC 配置工作台」（任意 UGC 工程可用），位于 `D:\tools\ugc-config-workbench`（仓库外，不进 UGC 工程）。纯 Node 无依赖 + 便携 `runtime/node.exe`，双击 `启动工作台.bat` 启动，浏览器打开 `http://127.0.0.1:17866`。重复双击会复用已运行实例。

- 直连编辑器 UGCAskQ MCP（默认端口 12463）浏览当前打开工程 `Asset/Data/Table`；界面以英文表名为主、中文别名和分组为辅，支持行搜索、列显隐、CSV 导出、规则体检、Excel 导入导出。
- **别名按工程区分（2026-11-13）**：config.json 里 `tableAliases` 只放跨工程通用表（UGCShop/UGCDrop/UGCObject/UGCBattleItem/UGCLottery 等），工程专属别名放 `tableAliasesByProject`（现分 RedCliff 43 条、StealItemV2 16 条，值为 null 可禁用通用别名），server.js 按 `ue.get_project_root()` 末段匹配后合并。起因：CarEat 撞名 UGCBattleItem 继承了偷鸡的「灵兽」分组，被用户发现；改后 CarEat 只显示「物品」分组，赤壁/偷鸡别名已脚本核对全部命真实表。
- **MCP 传输（2026-11-13 更新）**：编辑器已升级为 UGCEditor-PIE v2.0.0，老 SSE 传输被移除（GET /sse 返回 404）；现在只有 `/mcp` 的 Streamable HTTP（GET /mcp 回 405，POST initialize 回 200 + application/json + `Mcp-Session-Id` 响应头，后续请求要带该头）。工作台 server.js 已把 McpClient 从 SSE 改成 Streamable HTTP（POST /mcp、会话头、404 时自动重连重试一次），config.json 的 mcpUrl 改为 `http://127.0.0.1:12463/mcp`。已实测 /api/status 识别工程 CarEat、/api/tables 和表数据读取正常。
- **Excel 往返（v0.2）**：导出支持单表（表头按钮）和「选择表导出」（弹窗多选、搜索、全选推荐表/全选/全不选），多 Sheet 工作簿（隐藏 `__meta` 记录 sheet→表路径/字段类型，Sheet 名为英文表名）；策划在 Excel 改值后，「导入 Excel」先在浏览器用 SheetJS 解析并上传 JSON，服务端对比编辑器当前数据出差异预览，确认后逐表写入。
- 写回流程：写入前整表快照存 `data/snapshots/`；`ue_plan_submit` 生成 PRV 计划 → `ue_py`（plan_id）逐行 `data_table_modify_row` + `save_package` → `data_table_as_json` 回读、按 `字段_GUID` 前缀匹配核对。
- 写回限制：空白单元格=不修改；只改已有行已有字段，不支持新增/删除行；结构体数组/结构/资产引用列只读（表头带 [只读]），基本类型数组可写（JSON 数组文本）；表在编辑器打开时提示先关页签；PIE 不热更，写完需重启 PIE。
- 中文：2026-10-29 已用工作台真实链路复现——把 `UGCBattleItem` 行 8310002 的 `ItemName` 改成「测试改名」、`TagsV2` 字符串数组加 `TestTag`，写入后 `data_table_as_json` 回读中文与数组均正确（unicode_escape 验证），随后用快照还原，资产 git 干净。结论：工具写回链路对中文和基本类型数组无问题；乱码来自 GBK：已加三层防护——.xls 按 codepage 936 读、预览检测到疑似乱码时硬拦截写入、提供一键按 GBK 修复（latin1→gbk，修复后必须人工核对）。导出一律 .xlsx，使用说明首行强调不要 .xls/.et/CSV；每次写入的发送值与回读值记录在 `data/logs/import-*.log`。
- 原生结构体表（如 UGCBattleItem）的列类型按前 300 行推断（含数组元素类型），避免首行整数/后面小数导致的误判。
- **缓存新鲜度检查（当前唯一相关功能，自动重启已移除）**：`/api/editor/staleness`。编辑器启动时间用占用 MCP 端口的进程反查（多开不认错）；递归扫描 `<engine>/UGCProjects/<project>/Asset` 下 `.uasset/.umap` 的 mtime；读 `<repo>/.git/logs/HEAD` 最后一条判断最近 pull/切分支时间。判定：仓库更新晚于编辑器启动 → stale；无仓库记录但有资产更新 → maybe（编辑器自己保存也会触发）；否则 fresh。过期时只提示手动保存并重启编辑器（工具不再碰编辑器进程）。自动重启（/api/editor/refresh、runRefresh）2026-10-29 已移除：曾因 MCP 断开时未处理的 Promise 让工作台崩溃，现已加全局 unhandledRejection 兜底。
- 坑：`data_table_as_dict()` 返回 UScriptStruct 实例不能取字段值；UDS 内部字段名带 GUID 后缀，需按 `struct_get_variables()` 的 FriendlyName 映射；原生表（UGCProductDataTable 等）JSON 字段名是干净的；bat 正文必须纯 ASCII（cmd 按本地代码页解析中文会错行）；部分行缓存不能当全表数据；0 值不参与主键重复判断。
- 状态：2026-10-29 用户在工作台实测 `travelspeed` 100→101 写入成功：快照记录原值 100，编辑器回读 101，uasset 变更；PRV 计划 + 写回 + 回读核对整条链路已验证。导出/diff/零变更应用也已实测。相关：[[ugc-custom-datatable-creation]]、[[ugc-editor-cache-and-refresh]]、[[ugcaskq-mcp-bridge-fragility]]。
