---
source_type: methodology
module: ugc-gameplay/mechanism
title: 守护目标机制（可被攻击/扣血的守卫对象）
---

# 机制：guard-target（守护目标）

> 引用方：gamemode（波次防守/塔防类玩法）。解决"防守类玩法里，那个被守护的目标怎么做、怎么扣血、怎么判负"的选型问题。

---

## 1. 选型决策树

```
守护目标的表现形式？
├─ 不需要可见实体，只要"漏怪扣血" → 路径 A（纯逻辑虚拟目标，最简）
├─ 要一个可见、可被怪物攻击的建筑 → 路径 B（场景建筑资产 + 血量，用防御塔/哨塔资产）
└─ 要一个可移动/可战斗的守护单位 → 路径 C（NPC 蓝图，挂玩家阵营）
```

| 路径 | 复杂度 | 表现力 | 资产依赖 |
|------|--------|--------|---------|
| A 纯逻辑虚拟目标 | 最低 | 无实体（只有血量条） | 无 |
| B 建筑资产 + 血量 | 中 | 有实体可被攻击 | 防御塔/哨塔资产（引擎自带） |
| C NPC 蓝图 | 高 | 可移动可战斗 | NPC 蓝图 + AI |

---

## 2. 路径 A：纯逻辑虚拟目标（最简，无资产依赖）

GameMode Lua 维护守卫目标血量字段，怪物"漏过防线"即扣血，血空判负。

```lua
-- 空壳 UGCGameMode.lua 内
function UGCGameMode:InitConfig()
  -- ... 空壳原有钳制 ...
  self.GuardTargetHP  = self.CFG_GuardHP or 100   -- 守卫目标血量
  self.GuardTargetMaxHP = self.GuardTargetHP
  self.LeakDamage    = self.CFG_LeakDamage or 20  -- 每漏一只怪扣的血
end

-- 怪物"漏过防线"时调用（到达终点 / 自然死亡）
function UGCGameMode:OnMonsterLeak(MobPawn)
  self.GuardTargetHP = self.GuardTargetHP - self.LeakDamage
  if self.GuardTargetHP <= 0 then
    self:OnLoseCondition()  -- 空壳已固化：防重复 + 进 Settlement
  end
end
```

> 触发"漏怪"的两种信号：① 怪物死亡消息 `MobPawn.PostBeKilled` 里判断 `Killer == nil`（自然死亡 = 到达终点）② 怪物到达终点碰撞体（场景 Trigger，走 scene 域）。

---

## 3. 路径 B：场景建筑资产 + 血量（可被怪物攻击）

守护目标 = 场景建筑资产，挂玩家阵营，怪物阵营敌对 → 怪物自动攻击建筑。

**UGCM 现成资产（find_assets 实测）**：

| 资产 | id | 分类 | 用途 |
|------|-----|------|------|
| 哨塔 | 1626 | 建筑 | 守卫目标外观（最简） |
| 塔楼 | 1924 | 建筑 | 守卫目标外观 |
| 城堡塔楼 | 1700 | 建筑 | 守卫目标外观 |
| 防御塔生成点 | 2102 | 玩法 | 塔防放置点 |
| 防御塔商店 | 2103 | 玩法 | 塔防商店 |
| 防御塔全局管理器 | 2012 | 玩法 | 塔防全局逻辑 |

> ⭐ 引擎原生带"防御塔"整套玩法资产（生成点/商店/全局管理器），塔防是引擎一等公民，守卫目标可直接复用"防御塔"体系，不必从零造。

**接入**：建筑资产摆到场景 → Lua `UGCCampSystem.SetCampForActor(Building, 1)`（挂玩家阵营）→ 怪物阵营敌对 → 监听建筑血量归零判负。

---

## 4. 路径 C：NPC 蓝图（可战斗守护单位）

用怪物域 NPC 蓝图（`UGCGenericCharacter` 子类），挂玩家阵营 + 血量，作为可移动守护单位。进阶用，涉及怪物域 AI，复杂度最高。

---

## 5. 判负/结算统一出口

无论哪条路径，血量归零都走空壳已固化的 `OnLoseCondition()`（防重复 + `ChangePhase(Settlement)` + `bIsVictory=false`）。胜利（撑过全部波次）走 `OnAllWaveClear()`（见 gamemode 域 `snippets/wave-spawn/spawner-manager.md`）。

---

## 6. 关键规则

- 守卫目标血量写在 `CFG_` 变量（`CFG_GuardHP` / `CFG_LeakDamage`），配蓝图 CDO 默认值，Lua `self.CFG_xxx` 读。
- 扣血/判负逻辑只在服务器（引擎事件 DS 触发，无需额外 IsServer 守卫）。
- 建筑资产的阵营设置用 `UGCCampSystem.SetCampForActor`（非队伍），与玩家 `SetCampForTeam` 区分。

---

## 关联机制

- `scene-spawn`：波次刷怪（漏怪/全灭是守卫目标扣血的两大信号）
- `damage`：怪物攻击建筑走统一伤害结算
- `attribute`：建筑/怪物血量走 GA 属性
- `datatable`：守卫目标血量/漏怪扣血也可走表驱动
