---
name: careat-car-upgrade-fall-fx
description: 战车升阶落车表现：CarUpgradeFX 模块、触发链路、参数位置与剩余美术依赖
metadata:
  node_type: memory
  type: project
  originSessionId: df10680c-f098-4e6e-b633-d79e68e0448f
  modified: 2026-12-11T07:53:19.707Z
---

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
