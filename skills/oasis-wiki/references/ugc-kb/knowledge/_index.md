# UGC 通识知识索引（ugc-kb）

> 本文件是 `references/ugc-kb/` 通识层的入口。导入范围、来源与删除方式见 `../IMPORTED.md`。
> 原专家包中的 `aiwiki/`（147 篇官方 AI 指南）与 `snippets/` 未导入；需要时查 `references/wiki/` 或原始导出包。

## 按主题导航

| 主题 / 需求 | 读取 |
|------------|------|
| 某实体对外暴露哪些字段（怪物/玩家/物品/武器/排行榜/Buff/技能/GameMode） | `contracts/<名字>.contract.md`（索引 `contracts/_index.json`） |
| 跨域机制怎么运作（伤害/Buff/抛体/属性/背包/网络/场景生成/载具/天气/刷怪链/逻辑归属…） | `mechanisms/<主题>.md`（清单见 `mechanisms/README.md`） |
| GamePart 注册与启用（空投/毒圈/背包/任务/排名/新手引导…） | `mechanisms/gamepart/<名称>.md`，先看 `mechanisms/gamepart-access.md` |
| 一个玩法子系统从头到尾怎么做（体力/副本槽位/宠物） | `gameplay-patterns/<主题>.md` |
| 资产目录与发布打包规则（`ReferenceAssetList.txt`） | `modules/asset/common-asset-catalog.md` |
| RAF / ScriptModule 框架（生命周期、MVVM、异步、远端消息） | `modules/lua-scripting/raf-framework/`（入口 `README.md`） |
| 引擎现成能力边界（73 个接口库） | `ugc-capability-base.md` |
| 需求拆解自查（26 个机制维度） | `mechanism-dimensions.md` |
| 技能编排 / 字段真值 / 编辑器写入形态 | `../skills/ugc-workflow-combat-skill/knowledge/`、`../skills/ugc-basic-editor-ops/knowledge/` |

## 检索纪律

1. **先查本地库，再问官方文档**：机制原理、字段取值、写入形态这里已经有，别重复翻 wiki。
2. **按需加载**：单次任务只读命中的 1~2 个文件；大文件（如 `modules/asset/common-asset-catalog.md` 48KB）用 `rg` 定位行区间，不整读。
3. **裸文件名是检索线索不是路径**：文件里出现的 `world-play.md`、`damage.md` 等按名称在本目录搜，不要当相对路径直接打开。
4. **未导入的引用**：`*_AI_Guide.md`、`snippets/`、`ugc-workflow-ui` 等指向包外内容，视为来源标注，不要臆造。
