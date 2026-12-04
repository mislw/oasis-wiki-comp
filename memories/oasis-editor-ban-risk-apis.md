---
name: oasis-editor-ban-risk-apis
description: 绿洲编辑器封禁策略——这些 Lua/C++ 接口一碰就可能封号，写 UGC 代码时一律禁用
metadata:
  node_type: memory
  type: feedback
  originSessionId: 822ebab4-cad7-4889-98d5-89f133440a40
  modified: 2026-11-16T07:02:29.321Z
---

绿洲官方"编辑器封禁策略"（2026-11 官方提醒封禁案例增多）。以下接口在编辑器运行时被调用可能直接封停开发者账号，任何项目里都不要用：

- **os 库**：os.execute、os.exit、os.getenv、os.remove、os.rename、os.setlocale、os.tmpname（os.time / os.date / os.clock 不受限）
- **io 库全部接口**：io.open/write/read/lines/popen/output/input/flush/close/type/tmpfile/stdin/stdout/stderr
- **package**：loadlib、searchpath、seeall、dofile、loadfile，以及修改 package.path / package.cpath
- **debug 大部分接口**：debug.debug/gethook/getlocal/getuservalue/sethook/setlocal/setmetatable（debug.traceback 不在清单内）
- **C++ 文件系统接口**：读取类 FileExists、FileSize、IsReadOnly、GetTimeStamp、GetAccessTimeStamp、OpenRead(只读)、DirectoryExists、GetStatData、IterateDirectory；写入类 DeleteFile、MoveFile、SetReadOnly、SetTimeStamp、OpenRead(可写)、OpenWrite、DeleteDirectory；建目录 CreateDirectory、CreateDirectoriesFromPath
- **打开外部 URL**：UKismetSystemLibrary.LaunchURL / CanLaunchURL

**Why:** 触发即可能封号，连坐整个开发者账号，不是项目内报错能兜底的。

**How to apply:** 写/审 UGC Lua 时把以上接口当红线；需要配置或文件数据走项目内 DataTable、Lua 配置或 MCP 工具链（MCP 是编辑器侧工具，不在清单内）。已用 rg 扫过 CarEat/RedCliff/StealItemV2/StarMon 四个项目 Script 目录，零命中（2026-11-12）。官方 Wiki：[绿洲启元Lua脚本开发指南](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=NGuCmpdG)（章节"编辑器封禁策略"）。相关：[[oasis-context-locations]]
