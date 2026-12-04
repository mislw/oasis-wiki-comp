---
name: stealitemv2-central-spirit-chaser
description: 中央共护镇灵兽追击已重做为客户端本地表现+服务端扑阵节奏（2026-11-02，PIE 验证，已提交 d4dc668aa）
metadata:
  node_type: memory
  type: project
  originSessionId: 4f24471e-cab0-46a6-9ad4-e57d0b7e7852
  modified: 2026-11-03T06:08:22.215Z
---

2026-11-02 重做了中央共护的镇灵兽追击（用户说"之前设计的追击系统有问题，重新设计"）。旧版是服务端生成狼、0.05 秒计时器直线追、追上即消失 5 秒后重生；问题是客户端看不到移动（bReplicateMovement=false）、与破封判定脱钩、生成在相机背后、计时器每秒刷 20 条日志。

新架构：
- 服务端（`CentralSpiritManager`）不再有追击 Actor，只在每秒破封判定里决定扑阵：判定未命中时 `TryChaserPounce` 按 3~6 秒（破封概率越高越短）不可靠多播"挡下"；命中或超时走 `StartChaserBreak`，可靠多播"破阵"，0.8 秒后才 `CompleteCentralSpirit(false)` 并给护送者上 `SoulStunningNeedleSlipBuff` 2 秒（期间 `bChaserBreaking` 锁定，不再判定到家/超时）。每秒概率表未动。
- 客户端：`UGCGameState:OnRep_tbCentralSpiritInfo` → `RefreshCentralSpiritChaser` 按 szState+nRoundID 本地生成/收场/清理 `BP_CentralSpiritChaser`（蓝图 bReplicates/bAlwaysRelevant 已改 false）；`Multicast_CentralSpiritChaserPounce` 转给追击兽。
- 追击兽 Lua 状态机 Wait/Appear/Chase/Leap/Bounce/Bite/Halt/Flee/Vanish，沿护送者脚下路径点追（1100±200），参数在 `CentralSpiritChaserConfig`（GlobalConfig）和脚本内 `tbMotionConfig`。

**Why:** 追击只是表现，放客户端才能每帧平滑且不占带宽；结果必须仍由服务端每秒判定决定。
**How to apply:** 调追击手感改这两张配置表；动画用 Wolf01（/Game/Arts_Player_PVE/Wolf/Wolf01/Anim），音效用核心 WereWolf 事件（/Game/WwiseEvent/Survive/Monster）。音效只验证了加载成功，未听感验证。"叼走灵兽"目前是撕咬+灵兽退场烟雾，没有口中叼着的模型。购买测试临时值已在提交前还原，见 [[stealitemv2-central-spirit-purchase]]、[[git-workflow-rules]]。**已随 11-02 提交 d4dc668aa 入库**（同批含灵俑品质字段绑定、5 秒重生间隔与「镇灵兽追来/暂时退去」两条提示）。**仍未做**：灵力连接/阵纹变亮/环形符纹（人多降低风险的可视反馈）、成功回家认主光柱、呼吸声（脚步声只在 Run 动画触发，Walk 速度 240 时无脚步）。
**改破封概率时追击兽怎么动：** 客户端追击兽不读概率，只接 `Multicast_CentralSpiritChaserPounce(roundID,bBreak)`，改概率表（GlobalConfig `CentralSpiritBreakRateByProtectCount`）无需动追击兽脚本/蓝图。挡下扑阵节奏由 `TryChaserPounce` 用「当前每秒概率 ÷ 0人档概率」归一化后插值到 `CentralSpiritChaserConfig.nPounceIntervalMin/Max`（3~6 秒），整表等比缩放节奏不变，只改部分档才影响节奏。注意 0 人档是归一化分母，不能改成 0（会 inf→永远 3 秒）。破阵扑击由 `StartChaserBreak` 触发，时机自动跟随概率；表现参数 nBreakLeapTime(0.7) 必须小于服务端 nBreakImpactTime(0.8)。
