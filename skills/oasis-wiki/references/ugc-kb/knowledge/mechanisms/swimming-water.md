---
source_type: methodology
module: ugc-gameplay/mechanism
title: 水域与游泳（自定义游泳区域/水体积/BP_SwimController/速度缩放）
status: active
meta:
 source_repo: 内部机制知识库（内容已内置于本包 knowledge/）
 source_path: 源仓库溯源（原始文档未随包提供，结论已内联于本文）
 generated_at: 
 evidence_mode: local-readonly-mainline
---

# 机制：swimming-water（水域与游泳）

> 引用方：水战/海岛/泳池/潜水寻宝。解决「做一片能游的水、水下憋氧、游泳速度」的配置与排障问题。
> 证据链：官方答疑 case（自定义游泳区域/水体积/BP_SwimController）+ 官方水体文档 + 主干 AWaterSwimActor 源分析（边界对照）。

---

## 1. 能力面（编辑器配置为主，无游泳专用 Lua API 库）

| 能力 | 配置方式 | 说明 | SOURCE |
|------|---------|------|--------|
| 水域划分 | 编辑器放置「**自定义游泳区域**」Actor + 「水体组件」 | 官方水体文档：水体分**自定义游泳区域**和**水体组件**两部分；放置面板搜 `water` 可找到 |（水体文档截图）; |
| 游泳物理生效 | 区域内加 **PhysicsVolume，勾选水体积** | 自定义水体/游泳区域放置后仅是范围标记，**没有物理体积就没有游泳行为**——官方答疑两问同一解法 |;（均答「加一个物理体积，勾选水体积，调整一下」） |
| 游泳行为参数 | 角色下 **`BP_SwimController` 组件**（编辑器属性面板） | 参数面板实测：游泳姿势高度差(60)/水面距离(50)/**最大呼吸值(100)**/耗氧速度(-5)/缩放速度最大深度(50) | wiki/cjugcwiki/玩家与主角/UGC角色设置.md:70;,28 |
| 水下憋氧 | 改角色下 BP_SwimController 的**最大呼吸值/耗氧速度**属性 | 「能修改游泳氧气无限大吗」→ 答「修改角色下的该属性」 |,28 |
| 游泳速度 | `UGCPawnAttrSystem.SetSwimSpeedScale(PlayerPawn, SwimSpeedScale)`（服务器）/ `GetSwimSpeedScale(PlayerPawn)`（服务器&客户端） | ⚠️ **已废弃 @deprecated，官方注明 "please use UGCAttributeSystem instead"，可能被移除——新代码禁止使用**（官方模板 VariableSpeedBoard 的 `BuffAction_CharacterModifySpeed:ModifySpeed` 已把 SetSwimSpeedScale 调用注释掉=官方自己都迁走了；Template_PeekabooZ 的 `Action_ChangeTeamPlayerSpeed` 仍用同族 SetSpeedScale 属存量，运行时暂可用）。实证：UGCAPI/UGCPawnAttrSystem.lua（RAG high 置信）+ case 截图 |,28; |

> 官方游泳逻辑总文档入口：答疑直接给 wiki 链接 `developer.gp.qq.com/wikieditor/#/catalog/284`（即水体文档，含上述两部分划分）——。

### ⚠️ 速度修改接口迁移指引（全族废弃中）

`UGCPawnAttrSystem` 以下接口**已废弃 @deprecated（"please use UGCAttributeSystem instead"），可能被移除，新代码禁止使用**：

```lua
-- 废弃族（实证：UGCAPI/UGCPawnAttrSystem.lua，RAG high 置信）
SetSpeedScale / SetSprintSpeedScale / SetCrouchSpeedScale / SetProneSpeedScale / SetSwimSpeedScale  -- 服务器
GetSpeedScale / GetSwimSpeedScale                                   -- 服务器&客户端
-- SetSpeedScale 语义（源注释原文）："移动速度总系数，影响走路、冲刺、蹲下、趴下与游泳"
-- 存量仍在用（运行时暂可用但已弃）：Template_PeekabooZ Action_ChangeTeamPlayerSpeed（SetSpeedScale）
-- 官方已迁移样例：Template_VariableSpeedBoard BuffAction_CharacterModifySpeed:ModifySpeed（SetSwimSpeedScale 调用被官方注释掉）
```

**替代方向（✅ PIE 运行时实证 ）**：`UGCAttributeSystem.SetGameAttributeValue(Pawn, 'SpeedScale'/'SwimSpeedScale', X)`——PIE 实测 `GetGameAttributeValue(Pawn, 'SpeedScale')` 与 `'SwimSpeedScale'` 均返回 **1.0**（默认缩放系数语义吻合，调用合法），即废弃 Set 族对应的迁移属性名就是 **`SpeedScale` / `SwimSpeedScale`**；监听用 `UGCAttributeSystem.AddGameAttributeChangedDelegate(Pawn, 'SwimSpeedScale', cb)`（姿势见 `attribute.md` 监听节）。

---

## 2. 踩坑速查表（官方答疑 4 问 + 1 bug 反馈）

| 症状 | 根因 | 解法 | SOURCE |
|------|------|------|--------|
| 放置面板找不到「自定义游泳区域」 | 放置项名被改过 | 搜索关键词 **`water`** 即可找到 | |
| 「游泳区域已经废弃了吗」 | **未废弃**；开发者没配高度 | 正常使用，把区域高度配出来 | |
| 进入区域只出现卧倒锁定，不切游泳姿势 | 只有范围标记，无水物理 | **加物理体积 + 勾选水体积**，调整范围 | |
| 自定义水体没有游泳物理效果 | 同上 | 同上（官方两次答疑同一答案，高置信） | |
| 速度缩放设置"没啥用了" | SetSpeedScale 族 bug（答疑确认）；**该族已废弃** | 当时以"直接取"绕过；绕过与替代方案参考 §1 迁移指引 | |

---

## 3. 能力边界（主干有、UGC 无暴露，C 类，勿再调研）

主干 `AWaterSwimActor` 的以下机制在 UGC **无 API/配置入口**（均为引擎内部管线）：

| 主干语义 | UGC 现状 | 主干 SOURCE |
|----------|---------|-------------|
| 四种检测模式（Box/Cylinder/Mesh/PhysicsVolume）+ `IsLocationInWater`/`GetWaterZHeight` 查询 API | 未暴露；UGC 侧水的"检测"由物理体积+移动系统隐式完成 | AWaterSwimActor/full_depth.md:18-22 |
| Server 端 `UWaterSwimDataMgr` 注册（AI 行为树/寻路消费水域查询） | 未暴露 | AWaterSwimActor/full_depth.md:20 |
| Client 端 `PC->ClientLocalSwimActors` 注册（水下特效组件/相机水下判定消费） | 未暴露 | AWaterSwimActor/full_depth.md:20,55-58 |
| 水面材质按画质分级（`UpdateWaterMaterial`/`DeferredWaterMaterial` PC 延迟渲染） | 未暴露 | AWaterSwimActor/full_depth.md:46 |

`AWarteringAreaCPP`（浇水/多人挂接互动区）为主干专属紧耦合实现，UGC 的对应替代范式是**多人打卡 checkin 交互物**（Position0~3 + FakePossess），见 `{AGENT_ROOT}/skills/ugc-workflow-interactive-actor/knowledge/component-catalog/orchestration-patterns.md:53-57`。

---

## 4. 与其他机制的关系

- `pawn-lifecycle.md`：**无游泳段落**，水下憋氧/游泳行为参数由本篇承接。
- `attribute.md`：游泳速度缩放归 `UGCPawnAttrSystem`（`SetSwimSpeedScale` 已废弃，见 §1 迁移指引）。
- `parachute-respawn.md`：跳伞入水场景的两级出生配置与本篇无 API 交集。

## 关联机制

- `world-play`：水域常与信号圈/空投组合做海岛玩法
- `weather-time`：雨天/水位变化纯表现层，不影响本篇配置
