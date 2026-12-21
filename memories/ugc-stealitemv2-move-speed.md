---
name: ugc-stealitemv2-move-speed
description: 巡游/普通背负/中央共护三套公式，BrainItemConfig.MoveSpeed 是死配置
metadata:
  node_type: memory
  type: project
  originSessionId: 948aaa1c-753e-4b2c-9b36-2a061c58c2f5
  modified: 2026-12-21T00:48:20.000Z
---

StealItemV2 三套移速互不相干：

- **巡游**：`BrainItemManager.lua:46` `RouteMoveSpeed = 100√2`（局部写死），`:388` 乘 `BrainMoveSpeedScale`（`GlobalConfig.lua:430` 当前为 1）→ 141.42 单位/秒 ≈ 1.41 m/s。`BrainItemConfig.MoveSpeed = 2.5` 是偷鸡1 遗留死配置，Lua 无读取点，改它无效。
- **普通背负**：`UGCPlayerPawn:RefreshStealTravelSpeed()`（`Script/Blueprint/UGCPlayerPawn.lua:1121`）按品质基础质量和原主 `nAddMass` 减速，疾跑同系数；灵俑跳过。黄哥 `97e16bba2`（2026-10-12）实现，早前“函数为空”的记录已过时。
- **中央共护**：`CentralSpiritManager:CalculateEscortMoveSpeed()`（`:586`）= 普通背负前移速 × `CentralSpiritCarryBaseSpeedScale`(0.5) × (1 + `nTravelSpeedMultiple`) × 特权倍率（`CentralSpiritCarrySpeedScale`=2）；`nTravelSpeedMultiple` 每轮轮回 +0.005（56 轮 0.28）。

**共护移速与轮回（2026-11-02 排查“共护移速轮回后没变化”）**：链路本身通——PIE 实测 10 次轮回 `nTravelSpeedMultiple=0.05` → 护送倍率 0.50→0.525，共护移速 240→252（MaxWalkSpeed 479.5×倍率，前后端一致）。每级仅 +0.5%（Table_Rebirth.travelspeed=0.005，与策划表“本次背负加速增量”一致），240 基数上每级只 +1.2、界面 %.0f 取整，1~2 次轮回肉眼不可见。隐患：`InitControllerInfo`（UGCPlayerController.lua:883-905）只在存档缺字段时重算，字段存在但偏低时只向下 clamp、不向上补——旧档若存了 0 会永久无加成；该值本就是轮回次数的纯函数，读档直接按 GetTotalTravelSpeed 重算最稳。**2026-11-03 已按此修复**：InitControllerInfo 改为无条件按 `GetTotalTravelSpeed(nRebirthCount)` 重算并打印 fix 日志；PIE 实测（内存改存档 轮回10/系数0 → 直接调 InitControllerInfo）输出 `fix nTravelSpeedMultiple[0] -> [0.05] RebirthCount[10]`；已提交 419406821。

**右上角 HUD「共护移速」显示（2026-11-03 修复）**：日志证实服务端系数正常累积（轮回 14 次 0.005→0.07），但 `MainUI:RefreshMoveSpeedDisplay` 旧逻辑平时显示 `MaxWalkSpeed`（480）、只有本人护送时才显示 `nEscortMoveSpeed`，所以标签写着共护移速、数值却永不随轮回变化。修复：未护送时按 `MaxWalkSpeed × CentralSpiritCarryBaseSpeedScale(0.5) × (1+nTravelSpeedMultiple) × 特权(2/1)` 计算显示；`bHaveCarrySpeedPrivilege` 补进 `GetReplicatedProperties` 供客户端使用；`OnUpdateRebirthCount` 回调后立即刷新；`InitUI` 登录刷一次 + 2s 补刷（等复制数据）。PIE 验证：轮回 0 显示 240，轮回 14（0.07）显示 257；实机连点 31 次轮回 240→277 与公式一致。已提交 ed114bae6。注意：该 HUD 从此恒显示共护移速，不再反映当前普通/背负移速。

**2026-11-25 共护移速无限叠加（穿鞋子后每轮 +3）**：原实现用 `UGCGeneralMoveSpeedScale` 做共护减速——开始护送时把「当前总值」存起来再 `SetGameAttributeValue(pre × 0.5)`，结束时写回 `pre`。但鞋子（RunningShoes 8310003 的 MoveFastBuff）给的是该属性的**动态加成**（每层 `AddDynamicModifierBySimpleData ModOp_N +1.5`，Plus），Set 改的是基础值，于是每次护送结束把「1.0 基础 + 鞋子 3.0」= 4.0 写回成新基础，下一轮鞋子再加 3.0 → 4.0→7.0→10.0…，HUD 共护移速 241→964→1687→2409（=481.8×倍率×0.5）。DS 日志 `LogAttrModify` 可完整对上（11-25 11:45:13 加 ModOp_1/2，11:45:40 删净到 1.0，:840 被 Set 成 2.0，11:45:59 写回 4.0 后又加 ModOp_3/4 变 7.0）。已改为只用 `UGCPawnAttrSystem.SetWalkSpeedScale`（与普通背负同一条路，`PreStealWalkSpeedScale × nEscortSpeedScale`），结束时恢复并交给 `RemoveStealBuff` 兜底，不再碰 `UGCGeneralMoveSpeedScale`，鞋子的动态加成不会再被固化。未做 PIE 复验。
**2026-11-25 共护口径：不吃装备加成，只按标准移速**（用户定）。标准移速 = `CharacterMovement.MaxWalkSpeed / UGCGeneralMoveSpeedScale`（该属性值含鞋子等 ModOp 动态加成，MaxWalkSpeed 是乘过它的）。`StartEscort` 现在按标准移速算 `nEscortMoveSpeed`，并用 `SetWalkSpeedScale(preWalk × nEscortSpeedScale / nGeneralMoveSpeedScale)` 把装备倍率抵消掉，实际速度=标准移速×0.5×(1+轮回)×特权；带鞋（×4）时共护仍是 ~248 而不是 ~964。
**2026-11-25 普通背负也改成标准移速**（用户口径：背负和共护一样不吃装备加成）。`UGCPlayerPawn:RefreshStealTravelSpeed` 的 `nWalkSpeedScale`/`nSprintSpeedScale` 原本直接乘在含 `UGCGeneralMoveSpeedScale` 的 MaxWalkSpeed 上，带鞋背负等于 4 倍设计速度。现改为两者都除以该倍率，且只在 `self:HasAuthority()` 为真时读属性（`SetWalkSpeedScale` 客户端调用会刷 `[UGCApiEnvCheck]` 警告）。实际流程里普通背负开始前 `CurrentWeaponAttachToBack` 已把武器上的 MoveFastBuff 摘掉，除数是兜底；背负途中无法再挂武器 buff（`bCanStealBrain == false` 时直接挂背不叠 buff），所以除数值不需要实时重算。
**2026-11-25 顶部「共护移速」非护送分支原来会随疾跑跳数**：`MainUI:RefreshMoveSpeedDisplay` 原来直接取客户端实时的 `PreStealMaxWalkSpeed`/`CharacterMovement.MaxWalkSpeed`，疾跑（站立 480 → 疾跑 588，增量约 108）会让显示从 988 跳到 1210（比值 1.225 正好对上）。已加 `MainUI:GetStableNormalMoveSpeed`：按 PlayerKey 缓存玩家**站立**（水平速度 <1）时采样到的标准移速，换 Pawn 重新采样，护送中仍用服务端 `nEscortMoveSpeed`。未 PIE 复验；旧局里被叠过的属性基础值要重开一局才干净。
**2026-11-25 PIE 复验结果（两局，RemoteDS）**：① 客户端能读到 `UGCGeneralMoveSpeedScale`（鞋子时读到 4.0），HUD 除法在客户端成立；② 鞋子 MoveFastBuff 让 MaxWalkSpeed 479.5→1918（General 1.0→4.0），`MaxWalk/General` 恒为 479.5，除数前提成立；③ 品质 3（质量 110）背负：`QualityScale[0.90] GeneralMoveSpeedScale[1.00] WalkSpeedScale[0.90]`，实际 431.55；且 `AddStealBuff` 执行时鞋子 buff 已被摘掉（前一刻 General 还是 4.0），所以真实流程里除数是 1，除装备倍率只是防御性代码；④ 共护连跑 3 轮均为 `EscortMoveSpeed[240] EscortSpeedScale[0.50]`，`UGCGeneralMoveSpeedScale` 全程保持 1.000、结束回 1.0，叠加 bug 不再复现；带鞋共护同样是 240；⑤ HUD：无鞋 240，穿鞋后强制 `RefreshMoveSpeedDisplay` 仍是 240（修复前会是 960）。未验证：装备倍率在背负/共护途中变化的极端顺序、手机端。DS 侧日志要停 PIE 后才同步到 `Saved/Logs/StealItemV2/DSlog/FullLog`，跑 PIE 时想实时看数值只能让 DS 把值同步到 `tbCentralSpiritInfo` 再由客户端 print。
**2026-11-25 HUD 共护移速改成只在共护期间显示**（用户要求，原来恒显示）：`MainUI:RefreshMoveSpeedDisplay` 开头先取 `SizeBox_11`（MainUI_Top 里包着 `CanvasPanel_23` → `Image_93` 底图 + `HorizontalBox_0`（TextBlock_10「共护移速:」+ TextBlock_12 数值）），`tbInfo.szState ~= Escort` 时整块 `Collapsed`，是 Escort 才 `SelfHitTestInvisible` 并写数值（护送者用服务端 `nEscortMoveSpeed`，其他人按自己轮回/特权折算）。刷新入口没变（InitUI 两次 + OnRep_tbCentralSpiritInfo + OnUpdateRebirthCount）。**PIE 已验证**（14:10 那局）：开局 `SizeBox_11` 可见性 1=Collapsed；假造 Escort 信息调用后 4=SelfHitTestInvisible、文本 240（本人与别人买都是 240）；回 Cooldown 又变 1；真实共护期间客户端状态 Escort、speed 239.75、HUD 显示 240，共护结束回 Collapsed。
**2026-11-25 共护期间冲刺能绕过减速**（用户反馈）：`StartEscort` 原来只压 `SetWalkSpeedScale`，冲刺完全不受限。PIE 实测（一队一人、无装备、无特权）：走路 239.7、**冲刺 640.0**，冲刺是走路的 2.67 倍，比不背灵兽的 479.5 还快——共护惩罚被整个抵消。
**`SetSprintSpeedScale` 确实作用于冲刺，但不够**：把它设成和 `walkScale` 同一个 0.5 后，冲刺从 640 降到 320，仍是走路的 1.33 倍。原因是这个倍率乘在「正常冲刺速度」（479.5 + 约 160 疾跑增量 = 640）上，角色自带的 +33% 疾跑优势被原样保留。要压平得再乘 `479.5/640 ≈ 0.75`，但那是随基础移速浮动的量，不好算死。
**最终方案：共护期间直接禁用冲刺状态**——`UGCPawnSystem.DisabledPawnState(BuyerPawn, EPawnState.Sprint, true)`（`EPawnState.Sprint = 1`），结束时 `false`。PIE 实测：在 `sprintScale` 仍为 1.0（改前配置）的前提下，按 Shift 速度恒为 239.7~239.9，完全冲不起来。代码落在 `StartEscort` 紧跟 DriveVehicle/InVehicle 禁用之后、`ClearEscortState` 对应恢复处。注意 `DisableJoyStickSprint` 只禁摇杆疾跑，PC 键盘 Shift 走的是 Sprint 状态，两者都要。
**附带修掉**：`ClearEscortState` 里 `UGCPlayerControllerSystem:EnableJoyStickSprint` 的冒号调用改成点调用——该表是静态表，项目其它地方都是点调用，冒号会把表自己当第一个参数，共护结束后摇杆冲刺可能恢复不了。
**测试坑**：共护造出来常被两件事立刻结束——①玩家站在洞府门口，`IsEscortFinished`（`CentralSpiritFinishDistance`）直接判成功；②每秒一次 `TryBreakEscort` 随机破封（无特权 5.57%/秒）。调试时把 `CSM.IsEscortFinished` 临时替换成 `return false`、`nNextBreakCheckTime`/`nStageEndTime` 推远即可，PIE 一停就没了。DS 的 print **能**实时看：`Saved/Logs/StealItemV2/DSlog/FullLog/*_realtime.log`（旧记录说「停 PIE 才同步」已过时）。
**未验证**：手机端（理论同一条路径）、Sprint 状态禁用对技能冲刺（LeapSkill 的 GameplayTask Sprint）的影响。
**手动造共护的坑**：测试里强行 SpawnSpirit+StartPurchase+StartEscort 之后，`CentralSpiritManager:Update` 的自然周期会因为 `nBuyerPlayerKey` 非 0 在 FinishPurchase 里再 StartEscort 一次，walkScale 被叠成 0.5→0.25，结束时 `ClearEscortState` 只按第二次的 `nPreEscortWalkSpeedScale`(0.5) 恢复，速度残留在半速。真实流程不会重复 StartEscort（buyer 只由 RequestPurchase 设置），但 `nPreEscortWalkSpeedScale` 这层恢复对重复调用没有幂等保护，以后若要加 GM 一键共护要留意。
**Why:** 搜索 `MoveSpeed` 容易命中死配置或改错系统，三套公式的入口完全不同。

**How to apply:** 调移速前先确认是哪一套，再改对应入口；数值以当前源码为准。详细版见项目缓存 `features/20261026-004127-移速体系-巡游-背负-中央共护.md`（[[oasis-context-locations]]）。
