---
name: careat-fx-audio-and-anim-fixes-2026-12
description: CarEat 12 月下旬音频/特效/动画修复：持续风声 StopSoundByID、主炮音效回退、轮尘 LookupTable 重建、激光火箭命中特效、连杀火焰、角标动画、吞噬图标、升级扫光、抽奖横幅
metadata:
  node_type: memory
  type: project
  modified: 2026-12-29T01:34:31.225Z
  originSessionId: da78616e-f46d-42cc-a4ce-15bbc707ee40
---

# CarEat 音频 / 特效 / 动画修复（2026-12-21~28）

**持续风声（12-22）**
- 根因：`CarRamReaction.Sounds.Air = Play_Footstep_Fall_Cloth_Flap` 是循环事件，撞击后一直响，不是环境音也不是主炮。
- 修法：`PlaySoundAtLocation` 返回的 SoundID 存下来，0.18s 定时后用 `StopSoundByID` 停掉；加 `AirSoundCooldown=0.35` 防止连撞叠音。

**主炮与车辆音效**
- 12-22 主炮音效选择性回退：`CannonFireSFX` 回 `876d585da1` 版本，`MainCannonSound=nil`，保留撞击音效。
- 12-22/23 改过一版载具五音效，后又回退到初版；12-24 调整主炮音量 +4dB。
- 升级横幅音效换 AbsorbUpgrade（12-22）。
- 12-28 删除引擎音效（见 [[careat-progress-2026-12-29]]）。
- 12-28 提交「添加炮塔攻击音效」。

**轮尘变红（12-22）**
- 根因：粒子 `ColorOverLife.Distribution.Table` 的烘焙表过期——改了曲线但 `DistributionLookupTable` 没重建，颜色错乱。
- 修法：重建 LookupTable；涉及 `P_WheelSpray` 17 个分布、`P_SandTread` 5 个。在编辑器里改完颜色曲线要确认烘焙表刷新，别只改字段。

**命中特效 / 伤害飘字**
- 12-23 加激光、火箭炮塔命中特效（按类型）。
- 12-22 伤害飘字聚合降刷屏，主炮独立飘字、暴击显示；`CarCombat.Damage` 返回 `(damage, isCrit)`，暴击由权威结算透传。

**连杀反馈**
- `KillStreak.lua` + `Main_KillStreakFlame` 图集；`KillStreakConfig.Window=3`、`Warning=0.8`；处理后连杀数字跳动与标题重叠（调位置）。

**小动效 / UI**
- 吞噬图标替换 `Main_Btn_Devour`；升级气泡角标 70%（208×80 → 145.6×56）。
- 升级角标动画 `fPeriod=0.65`、振幅 `0.12`。
- 12-28 吞噬升级扫光修复：`CarAbsorbUpgrade.lua:123` nil `Frames`；`BorderSlot` 没有 `SetZOrder`，扫光改挂外层 CanvasPanel 同级并复制红牌布局；**未干净重启验收**。见 [[careat-absorb-fx-and-upgrade-anim-2026-12]]。
- 炮塔十连奖励横幅（12-22）。
- 加速 HUD 特效 `CarBoostHUD.lua` + BoostFX 贴图，`SPEED_PEAK 4.5→3.0`；见 [[careat-boost-skill]]。

相关：[[careat-fx-and-assets]]、[[careat-turret-model-and-fx]]、[[careat-ui-input-and-responsive-2026-12]]
