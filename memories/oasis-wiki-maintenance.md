---
name: oasis-wiki-maintenance
description: Claude 副本为维护源、Codex 副本镜像、私有（实为公开）仓库与官方链接同步、用 uv Python；2026-12-21 整理记忆与 skill
metadata:
  node_type: memory
  type: reference
  modified: 2026-12-25T06:25:01.568Z
  originSessionId: e3789790-da3f-4e06-ae71-a59ef92aedc6
---

## 维护源：Claude 副本；Codex 副本 2026-12-10 已重同步
`C:\Users\Administrator\.claude\skills\oasis-wiki` 是唯一维护源，改完更新 Claude 副本 + 私有仓库 `mislw/oasis-wiki-comp` 的 `skills/oasis-wiki`。

`C:\Users\Administrator\.codex\skills\oasis-wiki` 之前冻结在 2026-10-20 的 Version 50；用户 Codex 恢复后 2026-12-10 按要求整目录重同步（397 个文件，Version 51 / 2026-12-07 快照，含 `references/ugc-kb`），旧副本备份为 `oasis-wiki.pre-1.260930.1-20261210-091053`。以后用户再要同步就整目录覆盖，先按 `oasis-wiki.pre-<version>-<时间戳>` 备份。Codex 里的 browser-skill / oasis-local-user-context / redcliff-project-context 是 Codex 独有，Claude 侧没有对应物，不在同步范围。

## 私有仓库已同步（2026-11-26）
仓库 `D:\OasisCompanionBuild\git-sync\oasis-wiki-comp` → `https://github.com/mislw/oasis-wiki-comp.git`（私有），维护 `skills/oasis-wiki` 整目录。

- 同步方法：把 `.claude/skills/oasis-wiki` 整目录覆盖到 `skills/oasis-wiki`，排除 `__pycache__` / `*.pyc`；再逐文件核对远端独有内容，别直接覆盖丢东西。
- 2026-11-26 那次远端比本地多 2 篇（`1.39版本_官方未发布.md`、`近期版本更新.md`）和 pitfalls 的 Transform Buff 一节、mcp-integration 的 4 条 1.39 经验，都已合并进本地副本，现在两边一致（72 篇 wiki）。
- 本地 main 和 origin/main **没有共同祖先**（远端历史被重建过）。同步提交 `9d05c29` 直接落在 origin/main 之上；本地旧线（61 提交，HEAD 8e55993）备份为分支 `old-main-20260918`。
- 仓库里还有 3 个 worktree 分支：`codex/project-task-memory`、`dsh/official-snapshot-20261008`、`dsh/skill-token-budget-20261021`。
- 提交信息用英文 `sync: ...`，历史提交的署名是 `Co-Authored-By: Claude`。

## 私有仓库已同步（2026-11-30）
同步提交 `60b0733`，推到 `origin/main`。这次只改了 7 个文件（AGENTS.md、SKILL.md、companion-versioning.md、feature-development-flow.md、pitfalls.md、predecessor-code-policy.md、task-router.md），内容是上周踩坑沉淀 + 音频分支 + 仓库列表刷新。
比对技巧：仓库开了 `core.autocrlf=true`，直接 `diff -rq` 会报上百个文件"不同"（其实只是 CRLF），要加 `--strip-trailing-cr` 才看得出真实差异。

同一天还做了两件事（提交 `0c5f191`、`bc4a413`）：

- 三个 worktree 分支其实早都并进 main 了：`dsh/official-snapshot-20261008` 是 main 的祖先；`dsh/skill-token-budget-20261021` 的 Context Budget / `--locations-only` 脚本全在 main 里；`codex/project-task-memory` 只差一个 `tests/oasis-feature-memory.test.mjs`，已补上。这三条分支和对应 worktree（`~/.codex/worktrees/oasis-wiki-*`）已按用户要求删掉，远端本来就没有它们。以后别重复 merge 这三条。
- 仓库里还剩两条本地分支没动：`old-main-20260918`（旧本地线的备份）、`sync/wiki-2026-11-26`（和 main 同点）。
- 远端 `codex/publish-companion-v0.1.0`、`codex/resource-path-pitfall` 也在 2026-11-30 删了（`git push origin --delete`）。删前确认过：`resource-path-pitfall` 那条提交的正文（`Path starts with 'Asset'` 前导斜杠坑）在 main 的 pitfalls.md 里已有；另两个提交是 v0.1.0 的脚手架，早被 1.260930.1 的发布源码取代。现在远端只剩 `main`。
- `tests/plugin-packaging.test.mjs` 要求 `src-tauri/resources/skill` 和 `skills/oasis-wiki` **逐字节一致**。这个打包副本从 1.260930.1 起就落后，是唯一挂着的红测；整目录覆盖后 `node --test "tests/*.test.mjs"` 57 项全绿。覆盖时删掉了 bundle 独有的 `references/wiki/绿洲编辑器基础内容_UGCAskQ MCP.md`，它的正文已并入 `绿洲编辑器基础内容_外部AI接入.md`。
- 跑测试的坑：`node --test tests/` 会把目录当文件跑并报 `test at tests:1:1`，要用 glob `node --test "tests/*.test.mjs"`。

## 私有仓库已同步（2026-12-07）
线上目录 Version 51 / 2026-12-01 11:17 更新，350 篇（本地原来 337 篇）。同步提交 `34072f1`，`skills/oasis-wiki` 和 `src-tauri/resources/skill` 一起覆盖（排除 `__pycache__`/`*.pyc`），`node --test "tests/*.test.mjs"` 57 项全绿后推送。

- 拷贝时用 tar 带 `--exclude=__pycache__`；`git status` 会因 autocrlf 把 390 个文件标成 M，`git add -A` 之后真正进暂存的只有内容变化的 42 个（两份 skill 各 21 个），别被吓到。
- 11-11 之后新增 13 篇：源码管理、角色预设/操作预设、锁定组件、濒死救援、弱网测试、RAF 框架教程、全服存档、官方公告等。
- **埋点文档《自定义行为统计》没动**，最后更新 2026-10-23；1.39 Release Notes 补到 `16222.1`，内容只有 bug 修复和模型资源。详见 [[oasis-tlog-channel-rules]]。

## 私有仓库已同步（2026-12-14）
提交 `791ee55` 推到 `origin/main`，18 个文件 +650/-8。内容：上周（12-07~14）会话沉淀的 6 条新坑（BindFiles 漏登记、胶囊半径和 > 攻击距离、挂件挂到悬挂骨/抢炮位、UMG 占位块/椭圆/方块字、抛物线只打落点、导入音效不是源文件）+ AGENTS.md 对应规则；顺带补上 12-10/12-11 没推的 `external-model-import.md`、SKILL.md/recipes/skill-evolution 更新。两份副本（`skills/oasis-wiki` 和 `src-tauri/resources/skill`）整目录覆盖，`node --test "tests/*.test.mjs"` 57 项全绿。
注意：这次是"本地更新、仓库落后"（12-07 之后一直没推），不是仓库有独有内容；覆盖前已逐文件 diff 确认。
同一天还把项目记忆镜像同步了：提交 `2bef9e2`，仓库 `memories/` 从 113 篇补到 126 篇，28 文件 +586/-52。做法是 `cp -f` 本地 memory 目录全部 md 到仓库 `memories/`，`diff -rq --strip-trailing-cr` 确认一致后提交。仓库 `memories/` 是单向镜像，没有仓库独有文件。

## 私有仓库已同步（2026-12-20）
提交 `1be23aa` 推到 `origin/main`：只动 `memories/`（新增 `careat-performance-audit-2026-12-20.md`，补上 12-19 未提交的 `careat-planning-doc.md`、`careat-progress-2026-12-19.md` 及 `MEMORY.md` 索引）。`skills/oasis-wiki` 未改，VERSION 仍是 `1.260930.1`，四份安装副本不用重同步。公司电脑拉取该仓库即可看到。

**注意**：随后发现该仓库实为公开，上条提交的 CarEat 记忆已可匿名读取，详见下节。

## GitHub 仓库公开暴露（2026-12-20）
- `mislw/oasis-wiki-comp` 是 **GitHub 公开仓库**：Codex 2026-12-20 22:42 发现；Claude 用代理匿名请求 `github.com/mislw/oasis-wiki-comp` 与 `raw.githubusercontent.com/mislw/oasis-wiki-comp/main/...`（VERSION、memories）均返回 200。此前本文写的“私有仓库”已过期。
- 已公开的提交：`1be23aa`（性能审计、12-19 进度、策划案链接等记忆）、`75e78e4`（维护记录）；公开缓存无法撤回。
- Codex 没把坦克交接等新记忆推上去，改用本地交接包。2026-12-20 深夜整理的 `careat-tank-muzzle-2026-12-20.md`、`careat-car-panel-componentization-2026-12-19.md`、`careat-progress-2026-12-20.md` 及索引更新先做本地提交 `9f707bc`；随后用户明确选择“照常推公开仓库”，已推到 `origin/main`（公开可见）。以后别默认它是私有仓库就往上推项目资料；推之前先确认仓库可见性。
- 同晚另做了合并交接包 `D:\CarEat_Art\CarEat_MemoryHandoff_20261220.zip`（132 篇记忆 + Codex 坦克交接 + `Import-CarEatMemories.ps1`），作为公司电脑备用。
- 本机 git credential manager 存有 `mislw` 的 GitHub 凭据（可推送）；仓库可见性调整需要用户明确同意。

## 2026-12-21 整理记忆与 skill（已提交推送 `365d6ee`）
- Claude 记忆去重合并：手写记忆 154 篇并成 71 篇（旧文件正文作「附录：原名」保留在主题文件里），`MEMORY.md` 131 行、71 篇手写 + 43 篇 Codex 导入全部有索引且无悬空链接；Codex 导入的 `codex-note-*` / `codex-rollout-*` 不进仓库 `memories/` 镜像（与以前一致）。
- `oasis-wiki` skill（Claude 为维护源，VERSION 仍 `1.260930.1`）：`pitfalls.md` 新增 4 节——`Editor Python Property Writes Fail, Apply Partially, Or Check The Wrong Package`、`Runtime-Created Components: Rendering, Per-Frame Motion, And Cleanup`、`Zero Gain Or Bypassed Computation Hides The Real Bug`、`Every Configured Point Reads The Same Table Row`，并在 `Table Or Struct Change Not Visible At Runtime` 补编辑器页签陈旧内存与 `reloadlua` 不换实例绑定；`mcp-integration.md` 补 start 超时/pending 别重发、`reloadlua` 不换方法绑定；`mcp-ui-widget.md` 补 `UGCWidgetBlueprint` 慎用 `compile_blueprint`、`WidgetStyle` 走 ObjectToolset、`FVector2D/FLinearColor` 字段小写、`get_outer().package_is_dirty()`；`mcp-datatable.md` 补加行要 typed `RowStruct()`、软路径字段传结构体实例、下划线字段 `_N_GUID` 内部名；`AGENTS.md` 加 4 条规则、`SKILL.md` 加 `Live Verification And Editor Python Traps` 小节。`check-skill-hygiene.ps1` clean；skill 自带 node 测试 6/7（既有 `__pycache__` 失败，改动前后一致），python 测试因本机隔离解释器缺 PIL 有 9 个导入错误（既有）。
- Codex skill 整目录重同步，备份 `oasis-wiki.pre-1.260930.1-20261221-085601`（同日 08:52 另一会话还留了 `...-085227`）；Claude 与 Codex 逐文件一致。
- 仓库 `D:\OasisCompanionBuild\git-sync\oasis-wiki-comp` 工作区已覆盖 `skills/oasis-wiki`、`src-tauri/resources/skill`、`memories/`（删除已被合并的旧记忆文件），`node --test "tests/*.test.mjs"` 57 项全绿。用户确认后已提交 `365d6ee` 并推到 `origin/main`（公开仓库，2026-12-21）。
- Codex 同步：`memory_sync.py sync` 已跑，镜像 73 篇（71 记忆 + MEMORY.md），AGENTS.md 托管区块写明 72 条。

## 官方 Version 52 已同步（2026-12-25）
线上已到 Version 52 / 2026-12-07 17:30，352 篇，本地快照停在上一个版本 350 篇。新增两篇：`回流机制说明`（ID 20483，`UGCPlayerStateSystem.QueryPlayerReturnInfos`，服务器专用、单次 200 个 UID、PIE 恒返回空表；阈值流失 14 天/回流保护 21 天）、`绿洲AIGC创作平台`（ID 20520）。
**坑：`小地图`（ID 152）整篇正文被官方改成了 `xxx`**（2026-12-12 更新）。同步前必须把这篇回填成本地旧版本内容，否则整篇文档丢失。另：`UGC快捷栏支持枚举切换` 改到「进阶内容/GamePlay系统/物资系统/物资编辑器2.0」，背包UI开放「全屏」改「半屏」。论坛帖 21 篇无实质变化。

2026-12-25 复查：线上仍是 Version 52，目录更新时间 `2026-12-14 16:16:05`，352 篇，12-14 之后没有新变动。12-14 16:14–16:16 刷了 5 篇 UpdateTime（`物品实例化数据`、`自定义拾取组件`、`资源导入`、`背包 / 物品 功能边界`、`绿洲启元Lua脚本开发指南`），逐篇核对正文无实质改动（`资源导入` 只多一个空行）。`小地图` 正文仍是 `xxx`。

2026-12-25 已同步到 Claude skill：跑 `sync_official_wiki.py`（Version 52 / 352 篇 / 65 个生成文件），然后用备份里的旧 `小地图` 段（备份在 `%TEMP%\oasis-wiki-sync-20261225\wiki-backup`）完整回填了 `新手入门_游戏场景.md` 的 id:152 小节，旧正文和新文件其他小节都核对无损；本地额外文件（1.39版本_官方未发布、全服存档机制、官方宣讲会回顾、近期版本更新）不在清理清单里，同步后仍在（72 个文件）。Codex 副本已整目录覆盖并备份为 `oasis-wiki.pre-1.260930.1-20261225-142351`，逐文件一致。仓库 `oasis-wiki-comp` 的 `skills/oasis-wiki` 和 `src-tauri/resources/skill` 工作区已覆盖（22 个文件 M，`node --test "tests/*.test.mjs"` 57/57 绿），**未提交未推送**（仓库是公开的，推之前要用户确认）。VERSION 仍是 `1.260930.1`。

## 官方链接已迁新站（2026-11-16）

新站 `https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=<hash>` 按 path_hash 定位，不能字符串替换，要按目录路径一一对上。已完成：官网目录 337 篇全部对上，替换 63 文件 1310 条链接；约 30 个旧 ID 两站都没有，保持原样。`scripts/sync_official_wiki.py` 以后自动生成新链接，支持 `--relink-only`。私有仓库已于 2026-11-26 同步。

## 跑 Python
PATH 里没有 python/py（WindowsApps 占位符），用 uv 的解释器：
```bash
PYTHONIOENCODING=utf-8 "/c/Users/Administrator/.local/bin/python3.12.exe" scripts/sync_official_wiki.py --dry-run
```
不设 `PYTHONIOENCODING` 中文输出是 GBK 乱码；`-I` 会忽略该变量，需要 UTF-8 时用 `-I -X utf8`。

## Companion 已卸载（2026-11-30）
Oasis Companion（`D:\oasis\oasis-companion.exe`）最后一次实际 Workbench 使用是 2026-10-20，之后只随开机自启在后台跑；用户确认卸载。已静默卸载 MSI（`{A9EB4BD6-DB9D-464E-8806-B39BFCDCF063}`），清掉 `D:\oasis`、`AppData\Local\com.oasiswiki.companion` 和 Run 自启项。`scripts/check_companion_skill_versions.py` 现在返回 `status=blocked` + `Oasis Companion executable was not found`，这是预期状态，不代表 Skill 坏了；要恢复 Companion/Workbench 交付得重新安装。`~/.codex/ui-workbenches` 里的旧会话和 `~/.codex/skills/oasis-wiki` 没动。

相关 [[oasis-context-locations]]、[[oasis-wiki-ui-pipeline-codex-only]]。

## 2026-12-29 整理记忆与 skill（已提交推送 daac9d9 / 630936b）
- Claude 记忆：Codex 新导入 5 篇 rollout（kYWo 改名 mechanical_octopus 并清掉旧 vehicle_skin_flight 文件、ROo5 吞噬升级扫光、hKKD 十连奖励横幅、MyxP violetraptor 恢复、kWrE 悬浮车六炮塔九挂件首模型）；新增 9 篇手写主题（`careat-progress-2026-12-29`、`careat-bignumber-2026-12`、`careat-matchmaking-and-start-slots-2026-12`、`careat-archive-reset-and-save-2026-12`、`careat-resource-paths-published-2026-12`、`careat-skin-and-vehicle-panel-2026-12`、`careat-spawner-and-performance-2026-12-23`、`careat-ui-input-and-responsive-2026-12`、`careat-fx-audio-and-anim-fixes-2026-12`）；把仓库独有的 `careat-satisfaction-playtest-2026-12-22.md` 拷回 Claude 目录；给 10 篇旧记忆追加日期段；改写 `MEMORY.md` 手写区。
- `memory_sync.py`：`update_claude_index` 渲染时截断 title 22 字 / desc 30 字压索引；`MEMORY.md` 31.7KB → 22.9KB（192 链接，无悬空、无漏索引；210 行，超 200 行软线因为 Codex 条目 110 条）。已跑 `sync --prune`，33 项。
- `oasis-wiki` skill（VERSION 仍 `1.260930.1`）：`pitfalls.md` 新增 10 节——Published Resource Paths、Looping Sound、Particle Color/Curve LUT、Mobile Combat Buttons/IsFocusable/二进制合并、Agent/Crowd Caps、SaveAssets 假成功、Reset Only Clears One Layer、Slot Types Without ZOrder、Submode Matchmaking PIE、Damage Source/Crit；`SKILL.md` Live Verification 补 4 条；`AGENTS.md` 补 4 条；`external-model-import.md` 补 Sculta 静态网格特效段。`check-skill-hygiene.ps1` clean；`check_companion_skill_versions.py` 仍 blocked（Companion 已卸载，预期）。
- Codex 副本整目录重同步，备份 `oasis-wiki.pre-1.260930.1-20261229-093655`，逐文件一致。
- 仓库 `D:\OasisCompanionBuild\git-sync\oasis-wiki-comp` 工作区：`skills/oasis-wiki` 与 `src-tauri/resources/skill` 已覆盖（均与 Claude 副本一致），`memories/` 镜像 85 篇（本次复制 25 篇）；`node --test "tests/*.test.mjs"` 57/57 绿。连同 12-25 的 22 个 wiki 文件改动一起，用户确认后于 2026-12-29 提交并推到 `origin/main`（公开仓库）：`daac9d9` 官方 wiki Version 52；`630936b` 记忆整理 + skill 坑位更新。
- 相关：[[careat-progress-2026-12-29]]、[[agent-memory-sync]]。
