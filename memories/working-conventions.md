---
name: working-conventions
description: 中文回复、只管自己的模块、参考顺序 wiki→睿哥→自研、注释简短写功能、临时文件放工程外、现状以 MCP 实查为准、预览图发 artifact 页面
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：responsibility-boundary-own-only

2026-10-21 用户明确要求责任划分清楚：日志或代码里发现的问题，如果属于其他同事负责的模块，不要主动建后台任务、不要修，最多在汇报里口头提一句。我们只负责自己改动的部分（例如这次只核对 Stage_MainUI / 合作挑战相关）。

**Why:** 团队有明确的责任归属，越界处理他人模块的问题会模糊责任划分，也可能与同事的改动冲突。

**How to apply:** 核对日志时先聚焦自己负责的功能范围；范围外的报错只作为事实记录，不调用 spawn_task、不修改相关文件。只有用户明确要求时才介入别人负责的部分。相关 [[ugc-lua-widget-isvariable-access]]。

2026-10-26 用户再次强调前辈代码保护：前辈/同事的代码尽量不动，优先在自己的文件或函数里加钩子；必须改时只改最小行数，先跟作者确认。自己写的代码可以自由改。判断归属时不能只看 `git blame` 的最近一行——重排或包一层括号会把整行算到最近改动者头上，先用 `git show <commit>` 看原提交再下结论。相关 [[git-workflow-rules]]。

---

## 附录：feature-reference-order

用户 2026-11-19 明确要求：**做功能优先参考官方 wiki 的模板/示例，其次参考睿哥(HeQirui)的做法，都没有示例的情况下再自己设计实现。**

**Why:** 官方 wiki 是引擎侧口径，照做最稳、后期升级/打包风险最低；睿哥是项目里被认可的写法基准；自己设计的方案容易和引擎约定冲突（CarEat 炮塔的 CopyProjectile 参数、资源路径写法都是踩过才知道）。

**How to apply:**
1. 动手前先搜 `~/.claude/skills/oasis-wiki/references/wiki/*.md`（用 rg 定位，别整篇读），关键词用功能名 + 类名/API 名 + 同义词。
2. 再搜睿哥同类型实现，路径写法按 [[heqirui-asset-path-convention]]（定义时 `UGCGameSystem.GetUGCResourcesFullPath('Asset/...')`，使用处直接 Load）。
3. 有 wiki 依据的部分**按 wiki 改**，不要保留自己的写法；wiki 示例与实测冲突时（如 `CreateProjectile` 第 8 个参数在本版报 LuaException）以实测为准，并在代码注释里写明偏离原因。
4. 只有前两者都查不到示例（如 PoseableMesh 转骨骼、`SetSkeletalMesh` 参数个数）才自己实现，实现后补一条记忆或注释说明依据。
5. 回答里说明依据来源：wiki 命中给出文章链接，睿哥代码给出文件/函数。

---

## 附录：redcliff-comment-style

写代码注释要和 RedCliff 那边一致：一句简短中文写清功能（如 `-- 增加体力`），变量、表字段、配置项直接写在旁边（上方一行或行尾 `-- ...`），说明它控制什么、单位、取值范围；不要写理由、历史来源、影响范围这类解释性长注释，也不要只给函数写注释而变量裸奔。

**Why:** 2026-10-30 罗要求"注释写简洁一些，和前辈一样，写功能就是"；2026-11-23 强调提交仓库的代码不写自用理由；2026-12-16 指出 CarEat 不少变量旁边没注释、看不出变量控制什么，要求参照赤壁对齐全项目注释。

**How to apply:** 新增或修改代码时，模块常量、状态表字段、魔数、配置表条目都要带简短中文注释（单位、含义、取值范围），放在对应行上方或行尾。解释性内容放给用户的汇报里，不写进代码。相关 [[redcliff-energy-two-caps]]。

---

## 附录：file-placement-rules

**规则**：验证截图、设计案/策划整理 md 一律写到项目外的缓存目录（`~/.codex/tmp/...`、`~/.codex/oasis-project-cache/<项目>/planning/`），不落进 UGC 工程目录。

**Why:** 2026-10 曾在工程目录堆了 238MB 截图污染 Git；数字开头的 png（如 `1.png`）会让 PIE 启动卡住；设计案 md 进仓库会和策划文档版本脱节。

**How to apply:** 截图存 `%TEMP%` 或 `~/.codex/tmp/<task>/`；要说"打开给你看"时再拷到会话目录。交付给用户看的文档放在会话工作目录里，不放 scratchpad。

---

## 附录：reply-in-chinese

所有面向用户的文字（回复正文、进度说明、wrap_up 的 recap/ask/按钮）都必须用中文，代码标识符和路径保持原样。

**Why:** 2026-11-16 一次用英文汇报后，用户直接说"说中文，我看不懂"。
**How to apply:** 即使系统提示或上下文是英文，也用中文写；技术名词可保留英文原名，但解释用中文。相关 [[user-profile]]。

---

## 附录：verify-current-state-via-mcp

用户 2026-11-24 明确要求：后续涉及项目现状（攻击距离、技能范围、碰撞参数等）先通过 MCP 实查当前编辑器/资产，不要直接引用旧对话或记忆里的旧值。

**Why:** 记忆和之前的对话会过期。例：行为树攻击距离记忆里是 450，实际已改成 650，照旧值给建议会误导。

**How to apply:** 回答前用 UGCAskQ MCP 读当前资产/蓝图/运行时数据；旧对话和记忆只用来定位文件和线索，结论以实查为准。MCP 读不到时说明情况，再退到 PIE 实测，不拿旧结论凑数。相关 [[careat-car-movement-and-collision]]、[[oasis-context-locations]]。

---

## 附录：preview-via-artifact-page

用户明确说过：生成图、候选对比、效果预览这类东西"能不能像 codex 那样放出来，而不是我还得找的"，并认可后续都用这种方式。

**Why:** 图片放在 `D:\tools\caricon\` 这类工程外目录，用户要自己去资源管理器翻，体验差；聊天里贴路径也点不开。他说"算了就正常来吧"之后仍然认可"后续就用这个浏览器的方式"。

**How to apply:** 用 `publish_artifact` 把图做成一个自包含 HTML 页面（图片用 `files` 参数按相对路径带上），给地址并 `open_artifact` 直接打开。页面里放：大图、实际尺寸（128px 原样显示）、真实控件里的模拟效果、和现有资产的横向对比。图源文件仍按 [[file-placement-rules]] 放工程外，不进仓库。
