---
name: careat-absorb-fx-and-upgrade-anim-2026-12
description: CarAbsorb 攻击数字动画（Gain=0 直接 return）、漩涡独立控件修抖动、CarAbsorbUpgrade 红盘与音效顺序、升级金光、CarUpgradeFX 落车烟幕、沙地车痕、大资产结论
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

**CarAbsorb 攻击数字动画（12-18）**
- `Script/UI/CarAbsorb.lua`：绿色增量 → 金色总攻击，约 0.95s；入口 `MainUI:PlayAbsorb`。
- 用户报「现在没动画」：根因是 `ForgeConfig.Gain` 返回 0（0 阶动力核攻击 10000 封顶、等级攻击 290），`DrawAttack` 零增量直接 return。不是 UI 问题——诊断真实路径时要看增益是否为 0（见 [[careat-forge-system-2026-12]]）。
- 漩涡抖动修复：`DrawArt` 前半段合成帧硬切 + 94%→106% 缩放跳变；拆成独立控件（`Asset/UI/AbsorbFX` 的 `Image_Core1..5` / `Stream1..5` / `Vortex` / `Inner`），`DrawArt / ArtAngle / DrawCore / DrawVortex / ART_FRAMES / CORE_TURN / VORTEX_SCALE` 控制连续轨迹。PIE 采样相邻最大位移 59px→11~12px；慢帧 164ms 来源未证实。

**升级红盘与音效（12-19）**
- `Script/UI/CarAbsorbUpgrade.lua`：红盘 55 帧序列 + 升级音效；`BANNER_HOLD, BANNER_FADE = 1.16, 0.22`；事件顺序 `AbsorbCharge → AbsorbVent → PlateSweep → PlateDing`，普通吸收只发前两个。
- 升级金光：动态材质 overlay 挂件、客户端淡出清理、等复制状态和车壳重建完成后播。
- 19 核升 1→2 级攻击 +476，PIE 验证。

**CarUpgradeFX 落车**
- 新车从天上砸下（`CarUpgradeFallTime + CarUpgradeSwapDelay` 后再 `Pawn:SetCarModel`），落地六团烟盖住；`bPlayFx and nGrowthID > Pawn.nCarGrowthModelID` 触发。改 reloadlua 不生效的坑见记忆 [[careat-car-upgrade-fall-fx]]。

**沙地车痕（12-18）**
- `Asset/Particles/CarTrail/P_SandTread` + `MI_SandTread` + `T_SandTread`，寿命 2.1→1.05s，纵向沙痕替换重复缩放纹理；临时测试资产要命名隔离，旧 PIE 缓存旧资产。

**大资产结论（12-19）**
- `T_AbsorbPlate55.uasset` 14MB 单文件本身没问题（项目已有 8 个 >10MB 资产）；真正的风险是漏提交被引用资产（`AbsorbPlateSequence.uasset` + `ReferenceAssetList.txt` 登记）。

**动力核世界坐标抖动（12-18，渲染层）**
- 动态组件挂 Pawn 才能渲染，但用定时器（20ms）写世界坐标会被父级位移带偏 100cm/451cm。修法：`Comp:SetAbsolute(true,true,true)` + `ReceiveTick` 每帧 `K2_SetWorldLocation` / `SetWorldLocationAndRotation`，拖尾挂 mesh；修复后位移≈0。改正式控制器类要重开 PIE，`reloadlua` 旧实例可能绑旧方法。

相关 [[careat-drop-model-and-vfx]]、[[codex-rollout-2026-12-18T09-10-37-GAiY-careat_absorb_vortex_jitter]]、[[codex-rollout-2026-12-19T00-53-56-Dx3T-*]]。

---

## 附录：careat-car-upgrade-fall-fx

2026-12-11 做的「升阶落车」表现，已 PIE 验证可用。

- 触发：`UGCPlayerController:CheckCarTierUpgrade` 比较新旧阶位（`CarLevelConfig.GetTier`，9 级一阶），新车型 ID 走 `CarModelConfig.GetModelIDByTier`；ID 没变就不播。
- 链路：服务端 `MulticastRPC_PlayCarUpgradeFx` → 客户端 `Script/Common/CarUpgradeFX.lua` 在 Pawn 的 `MeshContainer` 下动态建 SkeletalMeshComponent，二次曲线下落 → 落地先铺 `CarUpgradeSmokeFx`（6 团烟围车，`X`/`Y` 水平偏移）把车盖死 → `CarUpgradeHideDelay` 0.25s 藏旧壳 → `CarUpgradeSwapDelay` 0.4s 后服务端 `Pawn:SetCarModel`，换车藏在烟里 → 真车壳就位后销毁临时件。
- 用户口径：落完要「大量烟雾直接把车盖住，旧车消失换成新的」，所以是烟幕遮挡方案，不是破车壳。
- 参数全在 GlobalConfig「战车升阶」段：`CarUpgradeFallHeight`、`CarUpgradeFallTime`、`CarUpgradeSmokeFx`、`CarUpgradeHideDelay`、`CarUpgradeSwapDelay`、`CarUpgradeImpactFx`。
- 落车期间只有本地控制者锁油门（`Pawn.bCarUpgradeLock`），别人的车照跑。
- 坑：`reloadlua` 对 GlobalConfig 这种纯赋值的配置模块不生效（返回成功但运行时还是旧值），改配置要重开 PIE，或 doluastring 里手动覆盖。

12-11 复测结论（PIE 实测）：6 团烟落地后把车完整盖住；`CarUpgradeSmokeTime=4` 到点整组销毁，烟散后车正常显示；手动只调 `CarUpgradeFX.Play`（没有服务端换车）时，`Stop` 会按 `State.bHidOld` 把还挂在 Pawn 上的旧车壳恢复可见，车不会凭空消失——之前「车直接消失」就是这条兜底缺失导致的。
撞击粒子最终值：Sand 6 / Dirt 5 / Rock 2（爆炸粒子已去掉）。

剩余依赖（不是 bug）：
- `CarModelConfig` 里只有两个车型：1 皮卡 Q_Pk（15 倍，nTier=1）、2 半尺寸皮卡 Q_Pk（7.5 倍，nTier=2，挂点/主炮沿用 1 阶）。3 阶以上无视觉变化，等美术出 12 阶车型资源。
- 没有「破车壳/碎块」模型，现在是隐藏旧壳 + 尘土/碎石粒子凑，要做真砸烂需要美术资源。

参考 [[careat-camera-and-view]]、[[ugc-drop-unified-pattern]]。

## 2026-12-22~28 补充
- 升级横幅音效换成 AbsorbUpgrade（12-22）。
- 升级气泡角标 70%（208×80 → 145.6×56），动画 `fPeriod=0.65`、振幅 `0.12`。
- 12-28 吞噬升级扫光异常：`CarAbsorbUpgrade.lua:123` 报 nil `Frames`；`BorderSlot` 没有 `SetZOrder`，扫光改挂外层 CanvasPanel 同级并复制红牌布局；未干净重启验收。
- 相关：[[careat-fx-audio-and-anim-fixes-2026-12]]、[[careat-ui-input-and-responsive-2026-12]]
