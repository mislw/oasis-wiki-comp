---
name: stealitemv2-central-spirit
description: 中央灵兽购买（服务端判定、显形期无碰撞）；共护追击重做（客户端本地追击+服务端每秒判定、破阵 0.8s，已提交）；共护成功率按人数查表
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：stealitemv2-central-spirit-purchase

2026-10-29 起，镇灵台（中央共护）购买点击与商道统一：客户端 `MainUI:Button_Brain_OnPressed` 的 CanBuy/CanBuyHigher 合并成同一分支，统一发 `Server_RequestBuyBrain`；服务端在该 RPC 里识别 `CurBrainItem.bIsCentralSpirit` 后分流到 `CentralSpiritManager:RequestPurchase`（轮次/价格/空位/金币校验不变，成交后照旧走护送+镇灵阵）。**购买窗口保持策划口径 1.5 秒**（`CentralSpiritPurchaseTime`，GlobalConfig），超时未售出按原逻辑收场。旧入口 `Server_RequestBuyCentralSpirit` 保留未删，客户端已不再调用。

历史背景：商道 `8d66c8a6d` 那次"帧率/位置不同步"修复只改了灵兽移动插值（`BrainItemManager:UpdateClientBrainMove`），从未涉及中央购买链路；共护购买此前最后一次功能改动是 `8347fde65`（9-28 加 ItemID/CurBrainItem 校验）。10-27 日志实证：1.5 秒窗口下 3 轮手动竞购 6 次点击被拒（2 次金币不足、4 次"本轮购买已经结束"），因为点击 RPC 到达时窗口已关——窗口内点击本身是可用的。

策划口径：正文写"破裂结束开放 1.5 秒持续交互"；数值表把整组共护参数标注为"旧参数，停用"且未给新窗口值，最终仍按 1.5 秒实现（用户 2026-10-29 拍板）。

**Why:** 用户认定共护购买应复用商道那条稳定链路，窗口按策划 1.5 秒。
**How to apply:** 若再有人反馈共护买不了，先确认点击是否落在 1.5 秒窗口内（`tbCentralSpiritInfo.szState == Purchase`）且 `CurBrainItem == ActiveSpirit`；窗口时长改 `CentralSpiritPurchaseTime`。相关：[[ugc-stealitemv2-move-speed]]。

已验证（2026-10-29 PIE）：客户端真实点击路径 `MainUI.szBrainState=CanBuyHigher → Button_Brain_OnPressed → Server_RequestBuyBrain → CutCoins → StartEscort` 全链路通过（验证时窗口为 10 秒，代码路径与 1.5 秒完全一致，仅计时器数值不同）。PIE 启动曾被 `Screenshots/tutorial/` 里数字开头的 png 卡住（"must begin with an alphabetic character"），已改名加 `t` 前缀解决。

**2026-11-09 补录提醒**：11-02 共护购买重做提交 `d4dc668aa` 把 `CentralSpiritPurchaseTime` 临时改为 10 秒、`CentralSpiritInteractRadius=300`，并跳过 3 秒显形（StartManifest 末尾直接 StartPurchase）。**这些测试临时值目前仍在 HEAD**，与本文 1.5 秒策划口径冲突，交付前需恢复。2026-11-09 曾按要求恢复过一次，随后用户指示先改回、后续再处理，当前维持原状。详见 `~/.codex/oasis-project-cache/StealItemV2-cde98a3b2ab9/features/20261109-075630-共护购买交互统一与测试临时值风险（补录）.md`。

---

## 附录：stealitemv2-central-spirit-chaser

2026-11-02 重做了中央共护的镇灵兽追击（用户说"之前设计的追击系统有问题，重新设计"）。旧版是服务端生成狼、0.05 秒计时器直线追、追上即消失 5 秒后重生；问题是客户端看不到移动（bReplicateMovement=false）、与破封判定脱钩、生成在相机背后、计时器每秒刷 20 条日志。

新架构：
- 服务端（`CentralSpiritManager`）不再有追击 Actor，只在每秒破封判定里决定扑阵：判定未命中时 `TryChaserPounce` 按 3~6 秒（破封概率越高越短）不可靠多播"挡下"；命中或超时走 `StartChaserBreak`，可靠多播"破阵"，0.8 秒后才 `CompleteCentralSpirit(false)` 并给护送者上 `SoulStunningNeedleSlipBuff` 2 秒（期间 `bChaserBreaking` 锁定，不再判定到家/超时）。每秒概率表未动。
- 客户端：`UGCGameState:OnRep_tbCentralSpiritInfo` → `RefreshCentralSpiritChaser` 按 szState+nRoundID 本地生成/收场/清理 `BP_CentralSpiritChaser`（蓝图 bReplicates/bAlwaysRelevant 已改 false）；`Multicast_CentralSpiritChaserPounce` 转给追击兽。
- 追击兽 Lua 状态机 Wait/Appear/Chase/Leap/Bounce/Bite/Halt/Flee/Vanish，沿护送者脚下路径点追（1100±200），参数在 `CentralSpiritChaserConfig`（GlobalConfig）和脚本内 `tbMotionConfig`。

**Why:** 追击只是表现，放客户端才能每帧平滑且不占带宽；结果必须仍由服务端每秒判定决定。
**How to apply:** 调追击手感改这两张配置表；动画用 Wolf01（/Game/Arts_Player_PVE/Wolf/Wolf01/Anim），音效用核心 WereWolf 事件（/Game/WwiseEvent/Survive/Monster）。音效只验证了加载成功，未听感验证。"叼走灵兽"目前是撕咬+灵兽退场烟雾，没有口中叼着的模型。购买测试临时值已在提交前还原，见 [[stealitemv2-central-spirit-purchase]]、[[git-workflow-rules]]。**已随 11-02 提交 d4dc668aa 入库**（同批含灵俑品质字段绑定、5 秒重生间隔与「镇灵兽追来/暂时退去」两条提示）。**仍未做**：灵力连接/阵纹变亮/环形符纹（人多降低风险的可视反馈）、成功回家认主光柱、呼吸声（脚步声只在 Run 动画触发，Walk 速度 240 时无脚步）。
**改破封概率时追击兽怎么动：** 客户端追击兽不读概率，只接 `Multicast_CentralSpiritChaserPounce(roundID,bBreak)`，改概率表（GlobalConfig `CentralSpiritBreakRateByProtectCount`）无需动追击兽脚本/蓝图。挡下扑阵节奏由 `TryChaserPounce` 用「当前每秒概率 ÷ 0人档概率」归一化后插值到 `CentralSpiritChaserConfig.nPounceIntervalMin/Max`（3~6 秒），整表等比缩放节奏不变，只改部分档才影响节奏。注意 0 人档是归一化分母，不能改成 0（会 inf→永远 3 秒）。破阵扑击由 `StartChaserBreak` 触发，时机自动跟随概率；表现参数 nBreakLeapTime(0.7) 必须小于服务端 nBreakImpactTime(0.8)。

---

## 附录：qiling-coop-guard-tuning-2026-10

2026-10-27 对表结论。源文件：`C:\Users\Administrator\Documents\xwechat_files\wxid_jeqduazce9cc11_882d\msg\file\2026-10\启灵玩法优化.docx` 与 `《我在山海当阁主》数值文档_两位有效数取整版.xlsx`（微信收件目录，可能失效）。

- 分工：用户=中央共护区表现/引导（低优先）、**共护区成功率调整（优先）**、M列背负加速、协助奖励口径；黄=兑换印记、轮回砂、终身累计偷取、23/24/52/53名称、商城文案；必改=离线系数两套、离线H30漏算特权、异变页98/2、活动1750分。
- 共护成功率权威表在 `共互区概率` sheet：C列每秒破封概率 0–9人 = 5.5659%/3.6675%/2.3816%/1.5409%/0.9382%/0.5198%/0.386%/0.2548%/0.1902%/0.1262%，D列特权=减半；E/F/G 的 0/28/56 轮回成功率由 16/13.79/12.06 秒风险窗口推导，不需单独配。`参数与概率` 的中央共护参数块标注“旧参数，停用”，勿直接当配置（18秒是预计运输时间，不是强制失败时限；强制失败时限要求 ≥30 秒）。
- 2026-10-27 已按新表落地并提交（`0b31f6e23`，编辑器升级自动变化的资产随 `f98e100c8` 另提）：`GlobalConfig.lua` 改为 0–9 人每秒破封率查表、特权×0.5、判定间隔 1 秒；`CentralSpiritManager:GetCurrentBreakRate` 查表并封顶 9 人，`StartEscort` 首判改到安全期结束（保证 16 秒窗口内 16 次判定）；`MainUI` 显示“每秒破封风险”。护送超时仍 60 秒（满足强制失败时限 ≥30 秒）。PIE 日志实测 0 人档 BreakRate=0.0557、约 1 秒一次判定、首判 3.18s（改后约 2.1s），第 14 次判定触发破封，符合 0 人档 40% 成功率的失败分支。
- 2026-11-03 日志复核（10-27～11-02 DS 全量日志）：0 人档 BreakRate=0.0557、1 人档=0.0367 与表一致；286 次判定间隔 280 次正好 1.0s；首判普遍在 StartEscort 后 2.00s（安全期结束）；所有 Break[true] 均满足 RandomRate≤BreakRate，10-27 那段第 14 次判定破封、CompleteCentralSpirit Failed「破封判定触发」，符合 0 人档失败分支。日志中 BreakRate[0.0000] 段全部是 PIE 控制台的 dostring 测试注入（10-29 `G[k]=0`、10-30 MV_TEST4 购买测试、11-02 `tbRate[0/1]=0.000001`），不是配置问题。**未覆盖**：HavePrivilege[true]（特权减半）和 ProtectCount≥2 在所有日志里从未出现，未实测。
- `Table_Rebirth.travelspeed` 已是 0.005/轮增量，代码逐轮累加=28% 封顶口径；2026-10-29 已加旧档封顶：`RebirthMgr:GetTotalTravelSpeed` 新增，读档时缺失字段按累计补算、已有值超过上限则收敛（2026-10-29 PIE DS 已验证：GetTotalTravelSpeed(0/28/56)=0/0.14/0.28，模拟封顶 7.98→0.28、0.3→0.05）。`addmass` 表在轮回 2/9/20/30/40/50 各 +0.1，Excel 写在 1/9/…，差一轮待确认。
- 协助奖励已于 2026-10-29 改为按品质随机（见下）；`Table_CentralSpiritAssistReward`（1001–1005 凡兽固定池）降级为配置异常时的兜底。

- 2026-10-29 已落地协助奖励：`问题汇总(1).docx`（10-26）确认口径——协助者累计护阵 ≥6 秒且本次共护成功，按本次灵兽**低一品质常规灵兽**随机一只（SourceType=0，每档 5 只），失败无奖励，凡兽档兜底同品质。`BrainItemManager:GetRandomRefreshItemIDByQuality` 新增，`CentralSpiritManager:GrantAssistReward` 改走该接口，旧表仅兜底；PIE DS 实测 1–8 档各只出对应 5 只常规，日志无报错。改动已入库（当前 HEAD 的 `StealItemV2/Script/CentralSpiritManager.lua:813` 调的就是该接口）。`Table_Rebirth` 仍未重导（实测第 2 轮 CostCoins 5430 vs 新表 10000，CoinMultiple 仍 0.1/轮，NeedStealTimes 仍是本轮 Times-1），轮回经济整体仍卡在黄/策划。
- 2026-10-29 发现：`Table_BrainItem` 只有 56 行基础兽（1001–1056），没有 +100/+200/+300 的异变变体行，`DrawSpiritMutationResult` 命中异变后都会回退原兽——异变当前实际未生效，与 Q&A“这个版本不开放异变”一致。图鉴奖励 Q&A 写“专属房屋+金币加成20%”，当前 `CollectionConfig` 是 30%/30%/50%/50% 四档，仍待策划确认。
- 2026-10-29 名称核对：56 只灵兽的名称/品质/来源与《灵兽数值》E 列新名称 56/56 一致（含 23/24/52/53），品质 8 档代码文本也一致。`Table_SpiritDollConfig` 1606 仍叫「仙兽灵俑」，按品质表应为「机甲兽灵俑」；UGCShop 9001040 仍叫「灵兽抓捕幸运值x2」，实际效果是中央共护破封概率，文档要求改「中央共护区成功率x2」；策划案「中央区」页签 8 只共护限定仍是旧名（游戏内用 E 列新名）。玩家可见提示仍有约 16 处「光子鸡」旧称。

- 2026-10-29 GuideUI 现状（截图存 `StealItemV2/Screenshots/`）：标题「游戏说明」，单页签「玩法介绍」+3 个详情；P2 仍是旧的「彩虹异变活动」文案（彩虹光子鸡/彩虹房屋/3月8日），P3 是 V1.0–V1.6 更新日志；没有「属性说明」「共护玩法」页签，也没有「下次不弹出」。面板在新对局 `Client_NewAddGame` 自动弹出。

- 2026-10-30 对照《启灵玩法优化》全文复核（367a3e5d0、0243a95b0 已提交入库）：
  - 已完成：协助奖励低一品质随机（门槛 CentralSpiritValidProtectTime=6，购买者+协助者每日任务 5–9 均接）、轮回移速累计+旧档封顶、共护概率查表、护送 60 秒满足≥30 秒；兑换表/UI/每日任务（黄 0243a95b0）已提交，Table_Redeem 的 Quantity/Times/Number 与文档一致。
  - 新发现：Table_Redeem 第 2 行（青灵昆虫 1013）DeadTime=2026.10.23 已过期，其余行 2027.01.01，需黄修。
  - 我们未做：GuideUI 仍单页（无「属性说明」「共护玩法」「下次不弹出」，Client_NewAddGame 每局自动弹）；中央共护表现只有「已进入/已离开共护范围」文字，无追兽/灵力连接/环形符纹/扑击表现，离开提示不是文档文案。
  - 黄/必改未做：商城 9001040 仍「灵兽抓捕幸运值x2」；9001033 轮回砂仍 20 币（文档 10）；9001034/9001035 轮回石/玉仍在售；新手礼包 UI 仍轮回砂×1+轮回石×1（文档要轮回砂×6）；Table_Rebirth 仍旧 10% 经济、NeedStealTimes=Times-1（终身累计未改）；GetExitCoins 仍硬编码 0.5 + PlayerExitMulti=0.8 双系数且未乘 nBrainCoinMultiple（H30 144 万 vs 288 万）；无山海开阁活动模块。
  - 已核实一致：BrainRefreshTime=5 秒、灵俑刷新 10%、Table_BrainItem 1001 权重 45/40.5/30.5；23/24/52/53 名称（异兽机器/异兽鸡/天命盔仔/天命呆）一致；addmass 里程碑 2/9/20/30/40/50=+0.1（Excel 1/9/… 差一轮）待确认；图鉴仍 30/30/50/50（Q&A 20%+专属房屋）待策划。

**2026-11-16 测试单 16/17「共护的破封概率动态判定与配置不符」复核**：逐项对腾讯数值文档，代码与面板全部一致——共护破封率 10 档（0–9 人每秒 5.5659%…0.1262%）、特权×0.5、每 1 秒判定、面板显示「每秒破封风险」。3 人档实测显示：1.5409%×0.5=0.7704% → 显示 0.8%，共同守护 3/9 人，均对得上。测试说的"不符"是拿**成功率列/原型图**去对每秒风险，属口径问题，需策划确认后回复测试，代码不用改。顺带发现数值文档《中央区》8 档共护限定灵兽写的是「玄翎神驳/并翼蛮蛮/同心比翼鸟/共誓开明兽/合契英招/灵犀夫诸/山河青龙/万灵祖龙」，而游戏凡兽档刷出「苍羽狼」，文档若为新改的名则表未同步——待策划确认，别当 bug 直接改。

相关：[[stealitemv2-project-context]]、[[ugc-stealitemv2-move-speed]]、[[stealitemv2-match-team-size-10]]
