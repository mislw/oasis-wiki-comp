# knowledge 索引（编辑器资产配置域）

> AI 激活本 skill 后第一个读此文件，按操作意图决定读什么。
> ⛔ 禁止全量读取所有知识文件；单次任务按需读 1~2 个。
> 注意：技能编排 API（pskill_*）是 combat-skill 域知识，不在本 skill 中。

## 按意图加载

| 操作意图 | 读取文件 |
|---------|---------|
| 属性集（GA）初始化/增删改/推导/公式 | `attribute-editing.md` |
| 数据表（DataTable）创建/行操作/嵌套结构体/Lua 读表 | `datatable-editing.md` |
| 抛体（碰撞/轨迹/EffectList/特效） | `projectile-editing.md` |
| **属性写入形态**（标量/Struct/UObject 引用/类引用/TArray/TMap/TSet/Instanced 子对象/Tag 怎么写）⭐ 全域单源 | `property-write-toolset.md` |
| 搜索/挑选表现资产（特效/动画/模型/音效/贴图） | `asset-search.md` |
| 非物编资产创建（Enum/Curve/UserDefinedStruct/DataAsset/Material） | `enum-factory-assets.md` |
| 官方资产编辑指南（材质/建筑/物件/植被/UI 材质/特效编辑器/音频） | `wiki-assets-editor.md` |
| 通用写入范式 / 物编资产创建参数 / 保存规则 | `pitfalls.md`（§C-F；§E 含 Toolset 总原则 + RefPath 矩阵 E16 / 数组歧义 E16b / 空占位 E16c / 点路径 E16d / 语法错误 E16e / 回滚误导 E16f / 守卫级别 E16g） |

## 禁止

- ❌ 全量读取所有知识文件
- ❌ 同时读取 3 个以上文件
- ✅ 按当前任务只读对应 1~2 个文件

## 不在本 skill 中的内容

| 内容 | 归属 |
|------|------|
| 技能编排 pskill_* API / PESkillTask_Lua 绑定 / 封装类型赋值（PESkill 体系） | `../../ugc-workflow-combat-skill/knowledge/editor-config-guide.md` |
| 技能字段/枚举真值 | `../../ugc-workflow-combat-skill/knowledge/field-truth.md` |
| Buff 本体字段真值（TriggerTypeMask/MergeTypeMask 位值等） | 公共机制知识 `../../../knowledge/mechanisms/buff.md`（Buff 本体制作不在范围） |
| ops-dictionary（MCP 调用模板词典，纯执行形态） | 不纳入纯推理版：配置语义已由各知识件覆盖；运行环境有该词典时可参考 |

## 定位说明

> 本 skill 为纯推理配置知识：产出「编辑器配置步骤说明」交给用户或具备工具的 agent 执行，
> 不直接调用编辑器工具。凡知识文件中的执行脚本（ue_py/ue.* API）均作为**步骤说明的语义参考**，
> 转写为步骤时保留字段语义与取值约束。
