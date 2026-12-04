---
source_type: methodology
module: ugc-gameplay/mechanism
title: 第一/第三人称切换（SetIsFPP / 技能轨道 SwitchPerspectiveType / 锁视角）
status: active
meta:
 source_repo: 内部机制知识库（内容已内置于本包 knowledge/）
 source_path: 源仓库溯源（原始文档未随包提供，结论已内联于本文）
 generated_at: 
 evidence_mode: local-readonly-mainline
---

# 机制：fpp-perspective（第一/第三人称切换）

> **与 camera-view.md 的分工**：camera-view 管"看谁的镜头"（ViewTarget 指向/观战/大厅演出）；本篇管"第几人称"（FPP↔TPP 切换与锁定）。
> 主干参照：`UBaseFPPComponent`/`UNewFPPCameraComponent`/`UNewFPPControllerComponent`/`UNewFPPSpringArmComponent`（FPP 相机臂/开镜状态机/CVar 全为引擎内部件，UGC 不可配，判死见 §6）。

---

## 1. 运行时 Lua API（RAG 实证签名）

**主条目（【实验性】，未废弃）**：

```lua
UGCPlayerPawnSystem.SetIsFPP(PlayerPawn, IsFPP, bForce) -> bool  -- 第一人称；bForce=true 强制锁视角
UGCPlayerPawnSystem.SetIsTPP(PlayerPawn, IsTPP, bForce) -> bool  -- 第三人称
-- 生效范围：服务器；TestRequire3 官方测试样例（RAG 实证，源 UGCAPI/UGCPlayerPawnSystem.lua）
-- 速查互链：knowledge/mechanisms/pawn-lifecycle.md:99、camera-view.md:74
```

| 用途 | 写法 | 实证 |
|------|------|------|
| 切到第一人称 | `UGCPlayerPawnSystem.SetIsFPP(Pawn, true, false)` |（官方答疑直接答 `SetIsFPP`） |
| **锁定**第一人称（玩家切不回） | `SetIsFPP(Pawn, true, true)`（bForce） | pawn-lifecycle.md:99（bForce 语义） |
| 读当前人称 | `GetIsFPP(Pawn)` / `GetIsTPP(Pawn)` | 同上 |

### ⚠️ 新旧两套 API，认准新的（RAG 实证）

| API | 状态 | 说明 |
|-----|------|------|
| `UGCPlayerPawnSystem.SetIsFPP/SetIsTPP(PlayerPawn, IsFPP, bForce) -> bool` | **【实验性】未废弃，主条目** | 生效范围**服务器**；TestRequire3 官方测试样例 |
| `UGCPawnSystem.SetIsFPP/SetIsTPP`（签名同） | **【废弃】勿用** | "已迁移到 UGCPlayerPawnSystem"，可能移除 |
| `UGCPawnAttrSystem.SetCanSwitchFPP(PlayerPawn, CanSwitchFPP)`（客户端） | **【废弃】勿用** | 迁移到 UGCAttributeSystem |

⚠️ `SetIsFPP(Pawn, true)` 不传第三参时的行为未实测，需要锁定语义时**显式传 bForce**。

## 2. 技能轨道切换（PESkill 切视角配置）

技能释放时自动切人称、结束按配置还原——**无需写 Lua**（wiki/cjugcwiki/技能/Buff/属性/伤害/技能/技能编辑器（策划向）.md:147）：

| 配置值 | 行为 |
|--------|------|
| `SwitchNone` | 不切换视角 |
| `SwitchFPPWithRecover` | 切第一人称，技能结束还原原人称 |
| `SwitchFPPWithoutRecover` | 切第一人称，结束**不**还原 |
| `SwitchTPPWithRecover` | 切第三人称，技能结束还原原人称 |
| `SwitchTPPWithoutRecover` | 切第三人称，结束**不**还原 |

DSL 字段名 `SwitchPerspectiveType`（{AGENT_ROOT}/skills/ugc-workflow-combat-skill/tools/dump_skill.py:74）。

## 3. qa 高频问题 FAQ（答疑库实录）

| 问题 | 官方答案 | SOURCE |
|------|---------|--------|
| 怎么给玩家锁定第一人称？ | `SetIsFPP`（bForce 锁定） | |
| 切换第一人称视角有没有事件可监听？ | **无切换事件**。workaround：隐藏官方切换 UI + 用 SetIsFPP 自行切换 + 自行做头套隐藏（配合 `HideBoneByBoneName`） | |
| 想拿第一/第三人称相机朝向做反向冲量？ | 走技能 task 加冲量（相机朝向读取未给直调 API） | |

> **结论（写死）：人称切换无 Lua 可订阅事件**——UGCGenericMessageSystem 消息族无 FPP/TPP 项，官方答疑 的"自管 UI + SetIsFPP + 头套隐藏"workaround 即官方默认答案；切换成败用 `SetIsFPP` 的 bool 返回值判定。

## 4. 组件面与坑

- 玩家 Pawn 上 FPP 相关组件（只读认知，勿改）：`NewFPPMesh`（第一人称模型）、`NewFppSpringArm`、`STExtraScopeSpring`（开镜相机臂）——wiki/cjugcwiki/玩家与主角/UGC角色设置.md:31-33；另有 `FPPSArmsComp`（FPP 手臂）、`ObserverCameraFPPMode`（组件面板实录）。
- ⚠️ **FPP 资源缺失坑**：PIE 下 DS 端 FPP 动画蓝图资源缺失会表现异常——（源仓库踩坑记录未随包提供，结论已内联于本文）。
- 人称相关的枚举/结构体 `EPlayerPerspectiveType` / `FPersistForcePersonPerspectiveInfo` / `FPersonPerspectiveInfoData`：主干名在 UGC 全库 0 命中，**按 c09 结论不可见**，禁止凭同名假设可用（_work/c09_class_c.txt）。

## 5. [待验证]

| 项 | 查证方式 |
|----|---------|
| 官方"切换视角"UI 的关闭开关字段（qa 只说"隐藏官方切换UI"未给字段名） | UGCGameSystem/UGCUISystem 元数据搜 "视角|Perspective"；或官方答疑再检索"切换视角 UI" |

## 6. 主干判死边界（不迁移）

| 主干件 | 判定 |
|--------|------|
| `UBaseFPPComponent`（开镜 6 子路径/ScopeZoomFovCurveMap/BoltAction/DollyZoom，PK:UBaseFPPComponent/full_depth.md:18-22） | 引擎 ADS 内部状态机，UGC 仅暴露武器蓝图配置面（准心/开镜配件），不补 |
| `UNewFPPCamera/Controller/SpringArmComponent` 三件套 | FPP 相机臂与控制器，组件面板可见但无运行时脚本面，不补 |
| `USTextraSightScopeMgr`（ADS 状态机节点/开镜曲线） | 同上，开镜细控归武器域武器蓝图配置 |

## 选型决策

| 场景 | 用 |
|------|-----|
| 按钮切换人称（玩家自选） | `SetIsFPP/SetIsTPP`（自管 UI，官方答疑 范式） |
| 锁定某人称整局 | `SetIsFPP(Pawn, true, true)` bForce |
| 技能期间切人称并还原 | PESkill `SwitchPerspectiveType` WithRecover 档 |
| 死亡观战/大厅镜头（看谁） | 不在本篇——camera-view.md 姿势 A/B |

## 关联机制

- `camera-view.md`：ViewTarget 归属（看谁）；载具内 FPP 视角 Pitch 限制（camera-view.md:42-48）
- `pawn-lifecycle.md` §5：SetIsFPP/SetIsTPP 原始速查 + 头套隐藏 `HideBoneByBoneName`
- `fpp` 资源坑：（源仓库踩坑记录未随包提供，结论已内联于本文）
