---
name: careat-performance-audit-2026-12-20
description: CarEat 性能审计（2026-12-20）：Codex 报告 6 个热点逐条静态核对 + Claude 补充热点 + 休眠半径/炮塔射程约束 + 三阶段优化方案；仅审计未改代码
metadata:
  node_type: memory
  type: project
  modified: 2026-12-20T13:20:00.000Z
---

# CarEat 性能审计（2026-12-20）

用户贴了 Codex 的性能排查报告让 Claude 复核；Claude 逐条读了相关 Lua 源码和日志：Codex 的 6 个热点全部成立，另补了若干热点，给出三阶段方案。

- **仅静态审计**：没有改任何 CarEat 代码/资源，也没做 PIE 实测。
- **数值未复算**：Codex 的服务端数值——世界逻辑中位 19.01 ms / P95 22.94 ms（对比 12-06 的 6.96 ms），7 个刷怪点、112 只怪——来自它解压的 DS `LogLiteStats`；本次只确认日志里确有 `LogLiteStats: compressed:` 与 `LS.EnableLiteStatsLuaBind:1`，没有自己解压重算。
- **行号是审计时工作区快照**：工作区一直在改（12-20 21:00 还在改 `GlobalConfig.lua`、`BP_CarTurretPawn.lua`：炮塔参数迁去 `TurretAssetConfig.lua`、新增冰塔等），行号会偏移，以函数名为准。
- 用户上轮被问「先做 P0 清理还是直接上怪物管理器」，**尚未选择**。

## 一、Codex 报告的 6 个热点（已核对源码，成立）

### 1. 刷怪点开局一次把怪全刷出来（全图同时存在）
- `Script/Blueprint/Prefabs/MonsterSpawner.lua` `ReceiveBeginPlay`（约 L114-118）：对每个激活槽位直接 `SpawnOne`，没有进圈/波次分批；7 个刷怪点 = 112 只怪全程全图存在，全部跑 AI/网络同步。`OnMonsterKilled`（约 L189-223）按刷怪点自己的 `tbPending` 定时重生。

### 2. 导航锚点每帧按刷怪点重复更新（× 刷怪点数）
- `Script/Blueprint/Prefabs/MonsterSpawner.lua` `MonsterSpawner:ReceiveTick`（约 L225-262）：每帧 `UGCGameSystem.GetAllPlayerPawn()`，对每个玩家调 `MonsterHelper:UpdatePlayerNavAnchor(Players[i])`（约 L236）。7 个刷怪点 = 每帧 7×玩家数 次重复的同一件事。
- `Script/Common/MonsterHelper.lua` `UpdatePlayerNavAnchor`（约 L26-38）：每次 `LineTraceSingleForObjects` + `K2_SetActorLocation` 把锚点挪到玩家脚下地面；行为树 Target 用这个锚点 Actor（[[careat-carcannon-autotarget-damage]]）。
- `AUTO_SEEK_RADIUS = MonsterRetreatDistance`（`MonsterSpawner.lua:17`，注释还写 2000cm，实际 `GlobalConfig.MonsterRetreatDistance = 5500`）；`UpdateAutoSeek`（约 L307-318）0.5s 一次，`SeekNearestPlayer`（约 L320-351）逐怪逐玩家调 `IsActorInSpawnerRange` + `GetBlackboard`。同一目标已跳过不重写黑板（`SeekNearestPlayer` 末尾有判断）。
- `MonsterHelper:IsActorInSpawnerRange`（约 L74-103）：每次调用都重新取范围组件的位置/旋转/缩放、Forward/Right 向量和 Actor 坐标并投影；同一刷怪点对同一玩家一轮里重复算。
- `MonsterHelper:SetMonsterTarget`（约 L49-61）：每次调用都无条件 `SetValueAsBool("IsInitState", false)` / `SetValueAsBool("IsPatrolling", false)`。

### 3. 碾压 / 移动忽略碰撞 每 0.2s / 0.1s 全场景扫怪
- `Script/Blueprint/UGCPlayerPawn.lua` `UpdateCarMoveIgnore`（约 L189-228）：0.2s 节流，约 L202 `UGCActorComponentUtility.GetAllActorsOfClass(self, self.CarRamMobClass)`。在 `ReceiveTick` 里**对客户端和服务端都调用**（没有 `HasAuthority` 限制，注释写「客户端预测和服务端权威都要设」）。
- `UpdateCarRam`（约 L453-683）：`GlobalConfig.RamInterval = 0.1`，每 0.1s 在约 L482 `GetAllActorsOfClass` 扫全部怪物；循环内约 L542、L548 对同一只怪读两次 `UGCAttributeSystem.GetGameAttributeValue(Monster, "Health")`；约 L637 每只被推的怪一次射线；约 L659 `pcall` 包 `K2_SetActorLocation`；末尾附近还有调试 `print`。
- 配置：`GlobalConfig.RamInterval = 0.1`、`RamCooldown = 2.0`（[[careat-car-movement-and-collision]]）。

### 4. 每座炮塔各自全场景扫怪 + 同帧同相位索敌
- `Script/Blueprint/Prefabs/Turret/BP_CarTurretPawn.lua` `ReceiveTick`（约 L263-303）：`TurretSearchInterval = 0.2` 到点调 `FindTarget`；炮塔都是同一帧建的，扫描同相位叠加。
- `FindTarget`（约 L1193-1241）：`GetAllActorsOfClass(self, self.TargetClass)`；对每只活怪先读 `Health`、算 `math.atan`/`math.deg` 扇区角度再和距离比（可先做距离平方剔除）；`fRange` 来自 `GetSectorConfig`（约 L739-766）：`TurretConfig` 的 `fRange > 0` 优先，否则炮位 `fRange`（兜底 `PlatformTurretRange = 1500`），最后兜底 `TurretRange = 7000`（厘米）。
- 同类扫描：`DealFlameDamage`（约 L1039 起，约 L1054 `GetAllActorsOfClass`）、`UpdateLightning`（约 L1729 起，约 L1745 `GetAllActorsOfClass`）。
- `StopMonsterBrain`（约 L208-228）已有官方 `AI_SetEnabled(false)` 写法（pcall，失败回退 `Controller.BrainComponent:StopLogic('CarTurret')`），做休眠可复用。

### 5. 受击烟雾/流血粒子清理 20 Hz 全场景扫 Emitter（客户端）
- `Script/Blueprint/UGCPlayerController.lua`：`BannedParticleNames = {'P_Characters_hurt','P_Blooding_01'}`，`HurtParticleRadiusSq = 3000*3000`，`HurtParticleInterval = 0.05`（约 L46-53）。
- 客户端 `BeginPlay` 里 `SetTimer(self, ..., HurtParticleInterval, true)`（约 L194-198），每 0.05s 调 `KillHurtParticles`（约 L212-238）：`GetAllActorsOfClass(Pawn, EmitterClass)` 扫全部 Emitter，再 `KillActorHurtParticles`（约 L70-90，`GetComponentsByClass(Actor, ParticleSystemComponent)` + `IsBannedParticle` 的 `tostring` + `string.find`）按 3000cm 半径判定并销毁。
- 日志实证：客户端警告 `InActor is invalid or not have any component` 在 12-19 几场里出现 5207（19:58）、3880（18:39）、1041（18:35）、11452（18:23）次；18:25:58–18:26:03 稳定约 20 条/秒，和 0.05s 定时器吻合。刷这条告警本身就是负担（[[careat-hurt-smoke-particle]]）。
- 官方替代方向（**未验证**）：受击特效走 `OnHurtEffectsDataAsset` / `UOnHurtComponent`（skill `references/ugc-kb/knowledge/mechanisms/on-hurt-effects.md`：Particle/Sound/CameraShake/Fresnel/HitBack 模块）；若能在数据资产层直接关掉受击粒子，就不需要客户端事后清。

### 6. MainUI / 通用技能按钮每帧重复刷新 UI
- `Script/UI/MainUI.lua` `Tick`（约 L404-508）：每帧 `GetWidget("SkillIcon_...")` 查找、调 `UpdateCD`（约 L440-476）/`UpdateNum`；0.2s 轮询血量/吞噬/车信息/抽奖等；`Destruct` 约 L511-536。
- `Script/UI/Common/Common_SkillButton.lua` `UpdateCD`（约 L114-126）：无条件 `SetColorAndOpacity`、`SetVisibility`、`SetIsEnabled`、`GetDynamicMaterial()`、`SetScalarParameterValue("Mask_Percent", ...)`、`SetText`（CD 文本每帧 `string.format`）；`UpdateNum`（约 L129-133）也无条件 `SetText`/`SetVisibility`。

### 查过但不算热点的
- `HPBar_Small`/`HPBar_Elite` Tick 有 `NeedTick` 早退；`HPBar_Boss` Tick 为空。
- `TurretDraw.Tick` 只在抽奖进行时干活；`CarAbsorb.Tick` 无状态早退；`TurretPanel`/`CarPanel` 都是 0.3s 刷新；`DropRate.Tick`、`ItemGainTip.Tick` 也有早退。
- `CarCamera`、`CarRig.Get`、`CarModelConfig.GetRuntimeModel` 都有缓存。
- `Script/Scene/BP_CameraOcclusionManager.lua`（363 行）：客户端 1/30s 定时器，重活在 `max(0.1, CheckIntervalSec)`，最多 15 次 `GetAllActorsOfClass(StaticMeshActor)` 换材质，不是主热点。
- `Script/Blueprint/Prefabs/Turret/BP_CarTurret.lua` 是旧的/未被引用（`PlatformTurretClassPath` 指向 `BP_CarTurretPawn`）。

## 二、Claude 补充的热点（Codex 报告没列）

- `Script/Blueprint/Attributes/UGCGlobalDamageCalculation.lua`：每次伤害结算 3 条 `print`（约 L15、L16、L37，带 `tostring` 拼接），随后 L40 调 `DamageFloatingText.OnDamage`。高频伤害时很贵。
- `Script/UI/DamageNumber/DamageFloatingText.lua`：`OnDamage`（约 L35-49）每次伤害播 Multicast RPC `UGCGameState:MulticastRPC_ShowFloatingDamage`；`ClientShow`（约 L51-76）每次伤害 `UE.LoadClass` + `UserWidget.NewWidgetObjectBP` + `AddToViewport` + 1.1s 定时器销毁，**没有池化**。
- `Script/Blueprint/Prefabs/Monsters/Monster/MonsterBase.lua`：
  - 每个怪每帧 `ReceiveTick`（约 L67-81，0.2s 调一次 `CheckRetreat`）；
  - `CheckRetreat`（约 L164-212）读黑板、`UpdateAttackDistance`、`IsActorInSpawnerRange`，脱战还 `print`；
  - `UpdateAttackDistance`（约 L115-161）每次都 `pcall(function() return PlayerCapsule:GetScaledCapsuleRadius() end)`（约 L150），怪物自己半径也是 pcall（约 L104）；玩家胶囊半径按车型固定（[[careat-car-model-config]]、[[careat-monster-capsule-vs-mesh-scale]]），可缓存；
  - `PostTakeDamageEvent`（约 L49-65）每次受击 `GetPlayerPawnByPlayerController`、`IsActorInSpawnerRange`、`SetMonsterTarget`，每次受击重写黑板；
  - 死亡渐隐流程（约 L248-313）多处 `print`。
- `Script/Blueprint/Prefabs/Skills/Skill_CarBoost.lua`：`HIT_INTERVAL = 0.1` 周期定时器调 `UpdateBoostDamage`（约 L209-250），每次 `GetAllActorsOfClass(playerPawn, self.MobClass)` 全场景扫怪（[[careat-boost-skill]]）。Codex 漏了这处。
- `Script/Blueprint/Prefabs/Projectiles/BP_TurretShell.lua`：每发炮弹客户端 `BindMuzzle`（约 L46-105）里 `GetAllActorsOfClass(self, self.TurretClass)` 找炮塔（约 L75）。
- `Script/Blueprint/UGCPlayerController.lua` `UpdateExpOrbs`（约 L606-720）：经验球/动力核逐个每帧 `SetOrbVisualLocation`（约 L441 起：2 次 `K2_SetWorldLocation` + 1 次 `SetWorldLocationAndRotation`）。
- `Script/Common/CarTilt.lua` `CarTilt.Update`（约 L43-105）：本地客户端每帧 4 次 `LineTraceSingleForObjects`（前后左右采样）。
- `Script/Common/PlatformTurret.lua` `PlatformTurret.Tick(Pawn)`（约 L159-202）：服务端每帧遍历炮位（`GetCarPartsLevel` → `GetController`、`GetPlatformSlotCount` → `GetCarModel`；`CarModelConfig.GetRuntimeModel` 已缓存）。
- `Script/Blueprint/UGCPlayerPawn.lua`：`UpdateCameraShakeDisable`（约 L928-944）每帧反射检查；`UpdateCarTrail`（约 L967-1039）每帧 2 次射线；碾压循环里的调试 `print`。
- **40s 左右周期性卡顿**：CarEat Lua 里 `SetTimer` 没有 30–69 秒级周期定时器，找不到对应物；要用 GM/`stat unit`/GC/日志单独隔离，别硬归因。

## 三、动手前必须知道的约束 / 坑

- **休眠半径必须大于炮塔最大射程**：`GlobalConfig.TurretRange = 7000` 是炮塔兜底索敌半径（表或炮位配了更大值要按最大值算）。怪在离车 7000cm 内就休眠的话，远程炮塔/火箭塔会打不到或不唤醒。二选一：休眠半径 > 最大炮塔射程；或炮塔索敌时也唤醒休眠怪。
- **休眠/唤醒成对**：参考 `BP_CarTurretPawn:StopMonsterBrain` 的 `AI_SetEnabled(false)`（pcall，失败回退 `Brain:StopLogic`）；再加 `SetActorTickEnabled(false)`、`UGCGenericCharacterSystem.DisableMovement/EnableMovement`（或 `bAllowBPReceiveTickEvent`）。唤醒时机至少：玩家进入唤醒半径、`PostTakeDamageEvent`（挨打必醒）、炮塔/技能选目标时、碾压/加速撞击前。
- **先有管理器再做休眠**：碾压、加速撞击、炮塔/技能索敌改成查 `MonsterManager` 的活怪列表/分桶，再谈休眠；否则省下的扫描又被 `GetAllActorsOfClass` 找回来。
- 官方依据：`references/wiki/进阶内容_GamePlay系统_怪物系统.md`（`AI_SetEnabled(false/true)` 宠物示例，约 L1715-1760）；`references/ugc-kb/knowledge/mechanisms/performance-tick.md`（Tick 内禁 `GetAllActorsOfClass`/`FindClass`/字符串拼接日志）；`references/pitfalls.md`「Tick Does Too Much」；`references/wiki/性能优化及异常处理_怪物性能优化.md`（NetUpdateFrequency、距离分档网络优化、移动 Tick 间隔）。

## 四、三阶段方案

### 阶段 1：低风险 P0 清理（不动玩法语义）
- 导航锚点：每个玩家每帧只算一次（或在各刷怪点共享），可再降频到 0.05–0.1s，车没大幅移动/高度没变就跳过 `LineTraceSingleForObjects` + `K2_SetActorLocation`。
- `UpdateAutoSeek`：同一刷怪点对同一玩家的 `IsActorInSpawnerRange` 一轮只算一次；`IsActorInSpawnerRange` 的组件位置/旋转/缩放/Forward/Right 按刷怪点缓存到外层；`SetMonsterTarget` 目标未变时不重写 `IsInitState`/`IsPatrolling`。
- 碾压：合并 542/548 两次 `GetGameAttributeValue(Health)`；先做水平距离平方（车盒半长 + 怪半径）剔除再算局部坐标/冷却；去 `print`；冷却只对 `CarRamCooldown > 0` 的怪倒计时。
- 伤害计算：删 `UGCGlobalDamageCalculation.lua` 的 3 条 `print`（或加默认关闭的调试开关）。
- 受击粒子：先查官方 `OnHurtEffectsDataAsset` 能否直接从数据资产关掉怪物模板上的受击粒子；不行再改客户端清理（限定新生成 Emitter、缩半径、降频、避免 `tostring`/`string.find`），目标是把 ~20 条/秒的日志告警降到 0。
- UI：`MainUI:Tick` 缓存 `SkillIcon_*` 控件引用，别每帧 `GetWidget`；`Common_SkillButton:UpdateCD/UpdateNum` 记住上次的值/状态，只在变化时调 `Set*`、`GetDynamicMaterial()`、`format`。
- GM 性能面板：已查到相关实现——前辈在 StarFleet `Script/utils/GM.lua` 的 `C_Stat` 先例（commit `bd2e479cbe`，`ExecuteConsoleCommand(playerController, "stat unit", playerController, true)`）。CarEat `Script/utils/GM.lua` 现在只有服务端 `S_*`，没有 `C_*`，可照此加「性能」分组，用于优化前后计时对比和 40s 卡顿定位。

### 阶段 2：结构性改造（MonsterManager + 区域休眠）
- 新增 `MonsterManager`（挂 GameState 或全局单例）：维护活怪列表/按刷怪点或网格分桶；`UpdateCarRam`、`UpdateCarMoveIgnore`、`Skill_CarBoost.UpdateBoostDamage`、炮塔 `FindTarget`/`DealFlameDamage`/`UpdateLightning` 改查它，不再各自 `GetAllActorsOfClass`。
- 炮塔：索敌相位错开（按 `nSlot`/索引偏移初始计时器，避免同帧齐扫）；`FindTarget` 先按距离平方剔除再算角度/读属性；无目标时保持低频。
- 怪物休眠：按 `MonsterManager` 分桶判断与玩家的距离；超出休眠半径（> 最大炮塔射程 7000 + 余量）停 AI / Tick / 移动；进圈、挨打、被技能选中时唤醒（见上节约束）。
- `MonsterBase.ReceiveTick` 每怪每帧 Lua tick：改成 `MonsterManager` 统一节拍（如 0.1–0.2s 批量）或事件驱动；`UpdateAttackDistance` 缓存玩家胶囊半径，去掉每次 pcall。

### 阶段 3：客户端与资源
- 伤害飘字池化（复用 widget，减少 `LoadClass`/`NewWidgetObjectBP`/`AddToViewport`），评估合并 RPC。
- `UpdateExpOrbs` 降频/合批（别每球每帧 3 次世界变换）；`CarTilt` 采样降频或按车速跳过；`BP_TurretShell.BindMuzzle` 结果按炮塔缓存。
- 纹理压缩：其他项目已有先例（星穹 `cff4c2023e`、葫芦 `12b88350f5`，约 16.9MB→4.3MB）；CarEat 查 UI 图/大贴图压缩设置。
- 40s 周期卡顿单独隔离验证（GC / 官方系统 / PIE 本身）。

## 五、验收口径（建议）
- DS：同一场景同波次用 `LogLiteStats` 对比：19.01 ms 中位 / 22.94 ms P95 → 目标回到 12-06 的 6.96 ms 中位附近，P95 同比例下降。
- 客户端/日志：`InActor is invalid or not have any component` 从约 20 条/秒降到 0；GM `stat unit` 对比 Game/GPU/Draw。
- 回归：碾压伤害/冷却、怪物索敌/脱战/追踪、炮塔开火与伤害、刷怪与重生、加速/喷火/闪电/火箭技能都要 PIE 双端验证；改怪物网络同步/休眠时注意别引入玩法差异。

## 六、证据位置
- DS 日志：`D:/WeGameApps/rail_apps/OasisEraEditor(2001776)/ShadowTrackerExtra/Saved/Logs/CarEat/DSlog/FullLog`（搜 `LogLiteStats: compressed:`）；
- 客户端日志：`Saved/Logs/CarEat/Clientlog/FullLog`（搜 `InActor is invalid`）；
- 官方文档：skill `references/wiki/性能优化及异常处理_怪物性能优化.md`、`references/ugc-kb/knowledge/mechanisms/performance-tick.md`、`on-hurt-effects.md`、`references/pitfalls.md`。

相关：[[careat-carcannon-autotarget-damage]]、[[careat-car-movement-and-collision]]、[[careat-hurt-smoke-particle]]、[[careat-boost-skill]]、[[careat-car-model-config]]、[[careat-monster-capsule-vs-mesh-scale]]、[[careat-progress-2026-12-19]]。
