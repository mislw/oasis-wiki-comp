---
source_type: methodology
module: ugc-gameplay/mechanism
title: 小地图动态标记（据点/目标图例选型）
---

# 机制：map-mark（小地图动态标记）

> 场景 Actor 在小地图上的图标显示与动态更新。谁引用：gamemode（据点归属变色）/ 怪物（方位提示）/ 物品（拾取物标注）。来源：cjugcwiki《UI/新版小地图》《通用方位提示UI》+ RAG。

## 选型决策

| 需求 | 方案 |
|------|------|
| PC UGC 工程，场景 Actor 常驻图标 | **新版小地图"普通 Actor 图例"体系**（本机首推） |
| 手机 UGCMobile 工程 | UGCMapMarkManagerSystem Add/Update/RemoveLocalCustomMark 三件套（Mobile 侧 API，勿混用到 PC 工程） |
| 主干 cjbattle 工程 | ActorMarkComponent 组件（BP_BattleField_HardPointActor 大战场据点同款） |

## PC UGC 图例体系运作规则

1. UI 编辑器 → 元件 → 小地图 → 图例 → 创建"普通 Actor 图例"UMG；
2. 小地图图例配置里为目标 Actor 类填 `UI资源路径`（指向该图例 UMG）；
3. 图例 UMG 内基类能力：
  - `self:GetMarkOwner()` —— 取图例所挂的 Actor 实例（据点归属等业务状态从这里读）；
  - `GetMapMarkConfigInfo()` —— 读 FUGCMapMarkConfigInfo{Icon, IconSize, Priority, MaxVisibleCount, IsDynamic, IsAlwaysVisible, FrameColor, Title, Desc...}；
  - 提供图例显示回调等重载函数，可在其中按 Owner 当前业务字段切换 Icon/FrameColor；
4. 动态刷新：DS 改 Owner 字段 → Replicated 广播（OnRep）→ 客户端事件触发图例重读 GetMapMarkOwner 刷新图标。

## 非实体编辑器创建的 Actor

自定义蓝图手动添加 **Actor Mark 组件**（组件面板搜 actormark），细节面板选指定控件蓝图（怪物侧会自动配置的路径不适用时手工选），其余配置与实体系一致。

## 图例动态刷新代码骨架

```lua
-- 图例 UMG 内（普通 Actor 图例基类派生）
function WBP_MyMark:OnMarkRefresh()            -- 图例显示回调/Owner OnRep 触发
  local Owner = self:GetMarkOwner()           -- 拿图例所挂 Actor 实例
  if Owner == nil or not UE.IsValid(Owner) then return end
  local Cfg = self:GetMapMarkConfigInfo()        -- FUGCMapMarkConfigInfo
  -- 按 Owner 业务字段切图标/描边色（据点归属变色即此模式）
  if Owner.CampID == 1 then
    self:SetMarkIcon("/Game/UI/Icons/Mark_Blue")
    Cfg.FrameColor = {R=0.2, G=0.6, B=1.0, A=1.0}
  else
    self:SetMarkIcon("/Game/UI/Icons/Mark_Red")
  end
end
-- 刷新链：DS 改 Owner.CampID → Replicated + OnRep → 客户端 SendEvent → 图例重读 Owner 切图标
```

## 罗盘标记与状态重放（补录）

除小/大地图图例外，还有**罗盘（屏幕顶部方位条）标记**通道：

| 能力 | 语义 | SOURCE |
|---|---|---|
| 加/删罗盘标记 | `AddCompassMark` / `RemoveCompassMark`（主干同名 API）；标记带 `GetCompassUIInstanceID` 实例 ID | 主干 UMapUIMarkManager |
| 双通道对称 | 小地图、大地图、罗盘三通道 API 对称（同一份数据三个视图） | 主干 UMapUIMarkManager |
| 状态重放范式 | `NotifyStateChangeMark` 把标记状态变更写入 `StateChangeParamMap` → Widget **异步创建完成后**由 `UpdateMarkAllState` 逐条重放——解决"标记先于 UI 存在"的时序问题 | 主干 UMapUIMarkManager |

**状态重放是可复用的通用范式**：任何"数据先到、UI 后建"的场景（HUD 图标/血条/任务追踪）都按"变更入 Map → UI 就绪后全量重放"处理，不要在 UI 创建回调里逐条补偿。

### UGC 标记正道（确权）

主干 `AddCompassMark` 族（罗盘）在 UGC 侧 **PIE 运行时确认不存在**（doluastring `UGCGameSystem.AddCompassMark ~= nil` → false）——UGC 的标记 API 是 `UGCMapMarkManagerSystem` 双通道：

| API | 通道 | 说明 |
|---|---|---|
| `UGCMapMarkManagerSystem.AddCustomMark(...)` | **服务器同步** | 带 `EMarkDispatchRange` 分发范围参数——谁能看到这个标记 |
| `UGCMapMarkManagerSystem.AddLocalCustomMark(...)` | **客户端本地** | 只本机可见（本地任务指引/私密标记） |
| `UpdateMarkLocation` / `UpdateMarkRotation` / `RemoveMark` | 维护 | 移动/旋转/删除 |

`EMarkDispatchRange`（编辑器反射确权 8 值， ）：`EMAMDT_OWNER_ONLY(0) / EMAMDT_TEAMMATE(1) / EMAMDT_ENEMIES(2) / EMAMDT_TEAMMATE_RANGED(3) / EMAMDT_ENEMIES_RANGED(4) / EMAMDT_ALL_RANGED(5) / EMAMDT_ALL(6) / EMAMDT_OWNER_SPECTATOR(7)`。⚠️ 反射输出的 ToolTip 与枚举名存在一格错位（如 TEAMMATE 的 desc 是"Only dispatch to owner"）——**按名字语义使用，具体分发口径先 PIE 打印核对**。另外官方 ToolTip 注明：*PlayerState 未指定时，小于 ALL_RANGED 的分发类型会被拒绝*。

- 罗盘 UI 本体（屏幕顶部方位条）：UGC 无直接 API，需 UI 自绘（→ `ugc-workflow-ui`）。
- 大量标记性能范式：分帧批量提交 + 双缓冲（主干有分帧批量语义作参照），UGC 侧按同思路自管。

## 引用方式（域内）

gamemode/UI 业务文档引用时只写「地图标记见 mechanisms/map-mark.md，图例=X」，API 细节与工程真值由 RAG（find_api_by_intent "map mark legend widget"）兜底核实。
