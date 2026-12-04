---
source_type: methodology
module: ugc-gameplay/pattern
title: 多副本槽位整机范式（槽位生命周期/失败回滚/泄漏保护/不串场/复活清理）
---

# 玩法模式：ectype-slot（多副本槽位管理）

> 引用方：gamemode——"同服多队同时打本不串场/组队进本/副本满员提示"类需求。
> 需求词：多副本 / 副本槽位 / 分线 / 房间 / 不串场 / 组队进本 / 副本已满 / 副本满员 / 进本退本
> 定版： 。
> **骨架不重复**：Manager 单例/结算顺序遵循 `../mechanisms/logic-placement.md` §4；传送接触点见其 §4.4。
> 层级说明："整机"范式（gameplay-patterns 层）；检索入口见 `../mechanism-dimensions.md` 维度 25「副本承载」。

---

## 1. 定性

引擎无原生多副本管理；`UGCLevelFlowSystem` 是**单副本范式**（一局一流程）。"同图多本"没有专属 API，标准实现 = **Lua Manager 槽位表 + 同图多锚点分区**：每个槽位绑定一组地图锚点（出生/刷怪/出口），槽位即"逻辑分区"。

### 选型：单副本 vs 多副本

| | 单副本 | 多副本（本范式） |
|---|---|---|
| 并发 | 全服一局 | 同图并行 N 局 |
| 流程载体 | `UGCLevelFlowSystem` 直用 | 槽位内自管流程，结算仍走 GameSettle/LevelSettle |
| 适用 | 竞速/跑酷/大逃杀 | 守护副本/RPG 闯关/组队打本 |

## 2. 核心数据结构（双映射）

```lua
self.Slots = {}   -- [slot] = 副本实例 | nil=空闲
self.PlayerSlot = {} -- [PlayerKey] = 副本实例（玩家→副本反向索引，O(1) 查询）
-- MaxSlot 可配置（Config 实配为准；策划案数值与实配可能不一致，以实配为准）
```

- 副本实例为**类继承**结构：基类承载生命周期/成员管理/阶段状态；子类差异：
 - **单人本**：MaxMembers=1，死亡即判负（无队友复活）
 - **组队本**：MaxMembers=N，允许队友付费复活，逐人消耗检查

## 3. 槽位生命周期（三段）

```
分配：ScanFreeSlot() 线性扫描 [1..MaxSlot]，空闲=nil → 占用=实例
    满员 → 传回公共区 + 提示"副本已满"
运行：槽位 ID ↔ 锚点组一一对应（出生/刷怪/出口按槽位编号偏移）——同图多本不串场
释放：退出/断线 → RemoveMember → IsEmpty()（成员=0）→ ReleaseSlot()：
    Recycle（清刷怪器/掉落物/计时器）→ 槽位置 nil
```

## 4. 进入链路失败回滚清单（每个失败分支必须有出口）

| 分支 | 出口 |
|------|------|
| 玩家已在副本中再请求 | 直接传送回所在副本落点（防重复进入） |
| 满员（ScanFreeSlot=nil） | 传回公共区 + 拦截提示 |
| 进入消耗不足 | 传回公共区 + 拦截提示（**消耗检查在占槽之前**） |
| 开本失败（数据未就绪） | **回滚**：清玩家索引 → 释放槽位 → 传回公共区 |
| 组队门逐人消耗失败 | 失败者单独退回，成功者照常进 |
| 组队门超员 | 超员者退回（防御性出口） |
| 整组无人真正进入 | **释放槽位**（防空副本泄漏） |

## 5. 空副本泄漏保护（全场景）

```
释放判定：RemoveMember(PlayerKey) → IsEmpty()（成员数=0）→ ReleaseSlot()
触发场景：结算退出 / 断线离开 / 组队整组无人进入——三条路径统一走同一出口
泄漏后果（不做保护）：幽灵副本永久占槽，N 局后全服无法进本
```

## 6. 复活与状态清理（副本内自复活 + 退出复活 双场景）

### 6.1 副本内自复活（读秒式）

```
死亡 → 记录死亡原地 → 读秒 N 秒（可配，如 5s）→ 到点：
   RespawnPlayer(Key, 0, skipDeathBox) 重建满血 pawn
   → TeleportPlayerToLocation(死亡原地, StalePawn=旧 pawn 引用)
放弃条件：读秒期间副本已结算 / 玩家已离开 → 取消并清读秒
全灭：取消所有在途读秒 → 判负进结算
复活成功钩子：OnPlayerRespawn → 存活数恢复
变体：组队本可"队友花金币复活"
```

### 6.2 退出回城的复活清状态（两层结论）

```
死亡判定：pawn 无效 或 HasPawnState(Pawn, Dead)
阵亡退出 → RespawnPlayer（重建 pawn = 引擎侧免费清 pawn 级状态：血量/死亡状态随旧 pawn 消亡）
     → 再传送公共区（StalePawn 传旧 pawn 保时序）
业务级状态引擎不清，必须显式重置，三层钩子：
 ① 对局数据钩子（背包/效果/商店）
 ② PlayerState 重置钩子
 ③ 战斗 HUD 钩子（回等待态）
胜利退出（玩家存活）→ 直接传送，无需复活
```

> 结论：**"复活清状态"两层——pawn 级免费 / 业务级显式**；平台 API 语义已回填 `../mechanisms/pawn-lifecycle.md` §4。

## 7. 不串场三层保障

1. **槽位↔锚点一一对应**：锚点解析**双轨**（编辑器摆放锚点 Tag 优先 → 配置坐标表回退——美术未摆放也能跑，便于先行验证）；副本区域标签按槽位编号命名（Area01/02…）
2. **每副本独立掉落容器**：未拾取经验/掉落挂副本实例（不挂全局），清理随副本走
3. **半径清理**：回收时只清**本副本锚点半径内**的掉落物/Actor（半径外不动，防误删相邻副本）
4. 归属兜底：怪/Actor 身上无副本标记时，按坐标→最近锚点半径归属

## 8. 防跳关与重开（服务端校验）

- "下一关"：消耗检查用**目标关卡**查询，且在推进状态**之前**；服务端重校验四条件（结算阶段+胜利+主线本+下一关配置存在）——不信任客户端
- "再来一局"：原地重开仅结算态允许（防重复点击/并发）；局次号自增 + 已结算局次记录（防同局重复结算）

## 9. 传送接触点（查证结论，勿自建 API）

平台**无锚点/分区传送专用 API**。进本/退本传送 = `UGCPlayerControllerSystem.TeleportTo(PC, X, Y, Z)` + **Manager 自管锚点表**（每槽位一组坐标，配置驱动），可配传送后短时无敌；复活场景传 StalePawn（旧 pawn 引用）处理重建时序。详见 `../mechanisms/logic-placement.md` §4.4。

## 10. 最小骨架（去数值化）

```lua
-- 复用 logic-placement §4.1 骨架三段式；槽位差异函数：
function M:ScanFreeSlot()
  for s = 1, CFG.MaxSlot do if self.Slots[s] == nil then return s end end
end
function M:RequestEnter(PlayerKey, LevelID)        -- 单人门
  if self.PlayerSlot[PlayerKey] then return self:TeleportBack(PlayerKey) end -- 防重复
  local slot = self:ScanFreeSlot()
  if not slot then return self:RejectFull(PlayerKey) end
  if not self:CheckEnterCost(PlayerKey, LevelID) then return self:RejectNoStamina(PlayerKey) end
  local D = NewEctype(slot, LevelID); self.Slots[slot] = D; self.PlayerSlot[PlayerKey] = D
  if not D:Start() then self.PlayerSlot[PlayerKey] = nil; self:ReleaseSlot(slot); return self:RejectNotReady(PlayerKey) end
  self:TeleportToSlot(PlayerKey, slot)
end
function M:OnLeave(PlayerKey)               -- 退出/断线统一出口
  local D = self.PlayerSlot[PlayerKey]; if not D then return end
  D:RemoveMember(PlayerKey); self.PlayerSlot[PlayerKey] = nil
  if D:IsEmpty() then self:ReleaseSlot(D.Slot) end   -- ⭐ 泄漏保护
end
-- 组队门：先过滤已在副本成员 → 整组逐人消耗/落槽 → IsEmpty 则释放（§4 回滚清单）
```

## 11. 关联机制

- `../mechanisms/logic-placement.md` §4：骨架三段式/进出场配对清理/§4.4 传送行
- `../mechanisms/team-camp.md`：组队门整组判定（Team）
- `../mechanisms/scene-spawn.md`：槽位内刷怪器生命周期（随 ReleaseSlot 清理）
- `../mechanisms/pawn-lifecycle.md` §4：RespawnPlayer 族与复活语义（本稿 §6 已回填其增补节）
- Tips 系统机制（源文档未随包提供，结论已内联于本文）：副本已满/体力不足拦截提示
- `../mechanisms/gameplay-tag.md`：副本区域标签（按槽位编号）
