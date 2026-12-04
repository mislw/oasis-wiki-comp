# knowledge 索引（战斗技能域）

> AI 激活本 skill 后第一个读此文件，按场景决定后续读什么。
> ⛔ 禁止全量读取所有知识文件；单次任务按需读 1~3 个。

## 按场景加载

| 场景 | 读取文件 |
|------|---------|
| 需求解析 / 技能类型判定（主动/被动/选点/蓄力/触发） | `skill-system.md` §1 系统结构 + `intent-to-tags.md` |
| 编排选型（用什么 Task/Event/Condition/Picker/MagicField） | `intent-to-tags.md` 匹配标签 → `catalogs/<type>-catalog.md` 定向检索；未命中读 `catalogs/_fallback-lookup.md` 语义兜底 |
| 效果→Task 组合速查 | `catalogs/effect-atoms.md` |
| 编排模式（需求→组件组合映射） | `catalogs/orchestration-patterns.md`（必读） |
| CD / 消耗 / 蓄力 / 数值 Calculator 选型 | `skill-system.md` §3 / §3.5 |
| 字段/枚举/结构体真值 | `field-truth.md`（唯一真源，命中即停） |
| 组件组合约束（冲突/数据流/生命周期/顺序/拓扑） | `composition-rules.md` |
| 场景专题（被动 ECA / 技能输入 / 位移 / 预测 / Task 生命周期） | `skill-scenes.md` 对应节 |
| 表驱动技能量产（多技能×多等级） | `skill-system.md` §4 |
| 表现层选型（动画/特效/音效/顿帧 + LifeMode 生命期语义） | `presentation.md` |
| 产出 Lua 运行时代码 | `lua-patterns.md`（§0 共存铁律必读）+ `pitfalls.md` §B + `field-truth.md` §8 运行时枚举 |
| 产出编辑器配置步骤说明（技能侧） | `editor-config-guide.md`（§0 落地 SOP + API 姿势 + 引擎真值速查；pskill_* API + ObjectToolset 写法；写入形态单源在 editor-ops 的 `property-write-toolset.md`） |
| 交付前自查 | `skill-scenes.md` 机制维度表 + `pitfalls.md` §A + §C 逐条过 |

## catalog 按需检索规则

⚠️ **禁止全量加载 catalog 文件。**

```
Step 1: 读 intent-to-tags.md → 匹配标签
Step 2: search_content(pattern="标签", path="catalogs/<type>-catalog.md")
Step 3: 多标签取交集
Step 4: 需详细参数时按条目名搜索该行

--- Fallback（Step 2 未命中时）---
读 catalogs/_fallback-lookup.md → 语义匹配最近条目 → 再按条目名回查对应 catalog
```

## 文件职责速查

| 文件 | 一句话职责 |
|------|-----------|
| `skill-system.md` | 配置决策指南（系统结构 + CD/消耗选型 + 跨模块 + 数值模式） |
| `intent-to-tags.md` | 意图→标签映射（catalog 检索入口 + 跨域依赖提示） |
| `catalogs/*.md` | 组件清单（Task/Event/Condition/Picker/MagicField/效果原子/编排模式） |
| `field-truth.md` | Task/Picker 字段真值 + 枚举/结构体真值（唯一真源） |
| `composition-rules.md` | 组件组合约束规则（五篇合一） |
| `skill-scenes.md` | 场景专题 + 机制维度自查表（六篇合一） |
| `presentation.md` | 动画/特效/音效配置策略 |
| `lua-patterns.md` | Lua 生命周期回调 + API + 编码模板 |
| `editor-config-guide.md` | pskill_* API 与复杂属性写入（配置步骤说明的事实来源） |
| `pitfalls.md` | 配置约束（§A）+ Lua 铁律（§B）+ 行为级验证沉淀（§C：EffectList Instanced/表现层必填/时间轴/周期 Interval） |

## 不在本 skill 中的内容

| 内容 | 归属 |
|------|------|
| 通用资产配置知识（属性集/数据表/抛体/资产搜索/工厂资产/官方资产编辑指南） | `../../ugc-basic-editor-ops/knowledge/` |
| 编辑器通用写入范式与保存规则 | `../../ugc-basic-editor-ops/knowledge/pitfalls.md` |
| Buff 本体（生命周期/叠加/互斥/Lua 钩子） | 本 skill 只"引用已有 Buff 类"（AddBuff/PostBuffList）；新建/修改 Buff 本体不在范围，需明确提示用户 |
| 编辑器自动执行 / DSL 编译落地工具链 | 本 skill 为纯推理模式，不产出 .ir，不调用编辑器 MCP；落地由配置步骤说明交给用户或具备工具的 agent |

## 外部公共知识引用约定

> 知识文件中引用的 `mechanisms/*.md`、`contracts/*.md` 等为跨域公共机制/契约知识，
> **已随附于 `../../knowledge/`**（通识知识库，入口 `../../../knowledge/_index.md`）。
> 处理规则：命中这类引用时读取 `../../knowledge/` 下对应文件；该库未覆盖的缺口在方案中标注「待核对」，不静默臆断。
