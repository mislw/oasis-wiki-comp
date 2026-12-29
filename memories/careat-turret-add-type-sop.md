---
name: careat-turret-add-type-sop
description: v4 文档在 D:\tools\careat-docs；Type=1~6、六品质、三档成对 A/A/B/B/C/C、闪电 1019/冰能 1021、六种模型图标特效分目录、PadOffset 炮位对齐、随机种类合成；缺口：喷火/火箭二三档仍 CG035、冰能只一档
metadata:
  node_type: memory
  type: project
  originSessionId: c3e025e1-f2f7-4de0-b992-f167a5910366
  modified: 2026-12-21T09:00:42.890Z
---

## 2026-12-17~20 现状（覆盖下文旧项）

**六品质（Q1~Q6）**：绿 1002 / 蓝 1007 / 紫 1008 / 橙 1017 / 红 1014 / 粉 1018。**2026-12-21 起物品 ID 配在 `Car_Turret.ItemID` 列**（`Struct_CarTurret` 新列，Lua `Row.ItemID`），`TurretConfig.Load()` 读表自动生成 `ItemIDByQuality/ItemIDByType/ByItemID`，新塔只配表不改 Lua；`TierByTypeQuality[1] = {[1]=1,[2]=1,[3]=2,[4]=2,[5]=3,[6]=3}`（绿蓝 PT_A、紫橙 PT_B、红粉 PT_C；三档模型成对 Q1-6 = A/A/B/B/C/C）。`TurretConfig.GetTypesAtQuality(nQuality)` 返回该品质有配置且有物品 ID 的种类池（合成随机种类、`TurretPanel:CanMergeAny` 用）。`SkillValue / BurstCount` 口径，Des 模板用 `{列名}` 占位。奖池以 `UGCLottery.uasset` 实表为准（历史「1008/1014 未进奖池」已过时，别直接引用）。

**Type=1~6**：1 普通炮塔 / 2 哨兵塔 / 3 喷火塔 / 4 火箭塔 / **5 闪电塔（物品 1019，Car_Turret 行 ID 10）** / **6 冰能塔（物品 1021）**。
- 闪电塔：360°、半径 2000、CD 2s、每击 400%、首击 + 至多 4 跳（不重复）；`SetBeamTargetPoint(0,B,0)` 世界坐标、beam/hit scale 10/4；模型三档同 `LIGHTNING_MESH`；类型特效目录 `Asset/Particles/Turret/Lightning/`。原 12-04 技能原型（[[careat-turret-lightning-skill]]）已被正式实现取代。
- 冰能塔：模型只显式配了一档（`[1] Mesh`，二档/三档缺）；`Asset/Data/Table/Turret/Ice/` 有 `DT_IceAudio` / `Struct_IceAudio`；特效目录 `Asset/Particles/Turret/Ice/`。
- 六种模型：`SK_MG_Sentry`（哨兵）/`SK_Flame`/`SK_Rocket`/`SK_Lightning`/`SK_Ice` + 单管炮塔，提交 `f54e0d72d4` 已入；六种图标与特效已登记 `ReferenceAssetList.txt`，`TurretAssetConfig.lua` 现 104~309 行。**遗留**：喷火/火箭一档换了新模型但二三档仍引用 `CG035` 旧资源；冰能只配一档；接入后未重新 PIE 验证。
- 特效统一按 `Asset/Particles/Turret/{Cannon,Sentry,Flame,Rocket,Lightning,Ice}/` 分目录；`MuzzleFxByType / LightningByType` 自动派生。

**炮位对齐 PadOffset**：6 炮位贴片圆心不都在挂点骨上（中间 `hang3` 骨骼不是圆心）；`CarModelConfig` 加 `PadOffset`（模型空间，六处）+ `GetMountLocation(Mesh, szBone, PadOffset)` 统一先加 offset 再 scale/yaw，Pawn / PlatformTurret / TurretPanel 共用。DS 仍用旧 `Q_Pk`，未完成全验证。

**合成规则（12-20 改）**：每 `TurretMergeNeedCount`（默认 4）个同种同品质**未装车库存**合成 1 个品质+1 的**随机种类**（从 `GetTypesAtQuality(nQuality+1)` 抽），产物可继续合成。`PlatformTurret.lua:473-540 ServerMergeTurrets`。

**三视图对照（Codex note 2026-12-19，策划参考图非项目 Type）**：01 单管→普通炮塔、02 机枪→哨兵塔、03 火箭→火箭塔、04 喷火→喷火塔、05 电击→闪电塔、06 冰能→冰能塔；黄黑警示涂装/做旧金属/圆底座，未指定品质；策划另列激光塔无图。

**MCP 坑（本轮新增）**：`doluastring` 客户端要传 `player_key`；`data_table_as_dict` 读表；软路径字段 / 给表加行要传 native struct / typed RowStruct 实例；`PIE` start 超时但会话可能已在启动，别重发 start。

以下为 v4（12-17）及更早内容。

以后再出炮塔，照流程走，别从头摸底。

**入口文档**：`D:\tools\careat-docs\炮塔新增与接表流程.md`（工程外，按 [[file-placement-rules]] 放）。2026-12-17 更新为 v4：`TurretAssetConfig.lua` 单一资产入口已落地，接入 PT_C/炮塔3 并补 PT02/PT03 混合空间与开火后坐规则。

**v4 现状（2026-12-17）**
- `TurretAssetConfig.lua`（已登记 `UGCLuaBindFiles.txt`）按 `[Type][Tier]` 管模型/攻击动画/12 向/混合空间/骨骼/炮口·飞行·命中粒子/专属参数；`BP_CarTurretPawn`、`BP_TurretShell`、`TurretPanel` 统一从它取。`BoneByTypeTier` 分档覆盖并缓存。
- Type=1 四行：绿 Q1 ID1 PT_A 1002 / 蓝 Q2 ID6 PT_A 1007 / 紫 Q3 ID5 PT_B 1008 / 橙 Q4 ID7 PT_C 1014。`TierByTypeQuality[1]={[1]=1,[2]=1,[3]=2,[4]=3}`；`ItemIDByQuality[1]={[1]=1002,[2]=1007,[3]=1008,[4]=1014}`。
- PT_C 模型 `SK_UGC_PT_C`，攻击动画 `UGC_PT_Attack_C_Anim`，AimOffset `PT03/PT03`（15 样本含 ±180/±90/0、±60/0），炮口闪光 `P_CG035UGCM_Turret_PT_C_01`，飞行 `/Game/UGC/Arts/Turret/Effect/Turret/Particle/P_Turret_PT_C_01`，命中 `P_CG035UGCM_Turret_PT_C_03`，图标 `Icon_UGC_PT_C`。`BoneByTypeTier[1][3]`：muzzle=M_barrel03、from=M_barrel02、to=M_barrel03、pivot 0/62、len 125、zero=19.3。
- 面板 `TurretMaxCard=12`；新增 Lua 要登记 `UGCLuaBindFiles.txt`，Lua 引用资源登记 `ReferenceAssetList.txt`。PIE 探针: `AddVirtualItem` 要发 `target:'ds'`；勿往 DS 炮塔 Actor 写 `LockedTarget`，只写 `fTurretYaw/fAimPitch/bHasTarget`。
- **12-17 混合动画实战被盖修复**：原 `bAimBlend and not bAttacking`，攻击动画 1.533s > 冷却 1s，连射时每次 `OnRep_nFireCount` 重置计时致 `bAttacking` 常驻、8 向混合永远看不到。现混合档位 `PlayAttack` 不切序列帧、不置 `bAttacking`，混合常驻；开火只叠 `ApplyAimRecoil`（0.18s、4°、绕 `BarrelBone` X），非混合档位原攻击动画不变。PIE 验证连射 4 发 `visYaw=45/elev=49.57` 保持、0.1s 后坐偏到 `46.5/50.81` 后回落；DS 同步 `fTurretYaw/fAimPitch` 同样进入混合。

**旧口径（2026-12-16 用户确认）**
- `Type` 只区分炮塔种类/玩法（1 普通炮塔 / 2 哨兵塔 / 3 喷火塔 / 4 火箭塔）；品质颜色绿=1、蓝=2、紫=3、橙=4、红=5、粉=6。
- 品质显式存储：`Pawn.tbPlatformTurretQuality`、`GetPlatformTurretQuality(slot)`、`InstallPlatformTurret(slot,tier,type,quality)`、同步串 `tier:type:quality`；`GetTurretCfg` 按 `(Type,Quality)` 取，不能按档位反查品质（同档多品质）。
- 1008、1014 尚未进抽奖奖池；蓝色数值/名字仍暂复制绿。无固定验收脚本，仍需 DS 注入 + 客户端探针。

**两种接入路径**
1. 新种类（新 Type）：Car_Turret 加行 → 物品/抽奖/ItemIDByType → 脚本按 Type 分支（模型/动画/朝向/特效、索敌/开火流程）→ GlobalConfig 兜底与专属参数 → 面板 Showcase/染色/库存上限 → ReferenceAssetList → 验证。
2. 同种类新品质/新档位：先改 Type+Quality 数据模型 → 模型/动画（先实测新模型骨骼朝向、炮管参考线、转轴/炮口）→ AimOffset 或朝向动画 → 特效/展示台/图标 → 重复路径检查 → 刷新验证。

**2026-12-16 炮塔2 踩坑（详见文档第 1 节）**
- PT_B 的 `M_barrel01 → M_barrel02` 在 F 姿势竖着朝上（实测 124.2°），照抄 PT_A 骨骼参考会把炮头拧趴；每套新模型都要实测炮管参考线，配 `fPitchZeroByTier[2]=124.2`。
- `PT02` AimOffset 混合空间 X 轴正方向是往模型左侧，和 Actor +yaw 相反，`SetBlendSpaceInput` 要传 `-fShowYaw`；修正前停火看起来像"回位"。
- 混合空间只在客户端、`bAimBlend and not bAttacking` 时由 `UpdateBarrelPitch` 每帧写输入；攻击动画结束必须 `StartAimBlend()` 重新切回来；`OnRep_bHasTarget` 不能覆盖姿势；服务端 bAimBlend 永远 false，出膛数学不变。
- 验收用 `PoseMesh:GetBoneLocationByName('M_barrel02'/'M_barrel03', 1)` 算 visYaw / visElev，不靠截图；UGC Lua 用 `math.atan(y,x)`，没有 atan2；测完恢复 fDebugYaw/fDebugPitch 为 nil。
- 刷新铁律：改表重开 PIE；改 Lua 函数体/模块常量/新增模块要 restartclient 或重开 PIE，`reloadlua` 不换老闭包（见 [[ugc-editor-cache-and-refresh]]）。

**已知欠账**：1008、1014 未进奖池；蓝色数值/名称仍占位；无固定验收脚本；PT_B 骨骼仅以 `fPitchZeroByTier[2]=124.2` 兜底，异常时再按 tier 覆盖完整骨骼；卡片扩行需同步改 `TurretMaxCard=12` 与 WBP。

验证相关：图标被卡底盖住要显式 `SetZOrder`（见 [[careat-turret-shell-fx]]）；抽奖闭环见 [[careat-turret-gacha-loop]]；PT_B 模型细节见 [[careat-turret-model-sbt]]。

## 2026-12-21~22 补充
- `Car_Turret` 42 行（3001–3042），Type 1–7；六品质三档成对 `{1,1,2,2,3,3}`，伤害倍率 100/120/150/180/200/240%；二三档暂复用一档模型/图标/特效。
- `TurretPanelEmptyText` 空态文案：「选中炮塔以查看详情」。
- 移动端炮塔模型整体缩放：`PlatformTurretScale` 1.5 → 2.25（`TurretScale` 是另一层缩放，别混）。
- 数值文本走大数（[[careat-bignumber-2026-12]]）。
