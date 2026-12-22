# 记忆索引

## 用户与工作方式
- [User: 项目负责人](user-profile.md) — 用户身份与偏好：罗佳伟（git Luojiawei），CarEat 当前主项目 + RedCliff 主力 + StealItemV2 主导；回复一律中文
- [通用工作约定](working-conventions.md) — 中文回复、只管自己的模块、参考顺序 wiki→睿哥→自研、注释简短写功能、临时文件放工程外、现状以 MCP 实查为准、预览图发 artifact 页面
- [提交纪律](git-workflow-rules.md) — 只在明确要求时 commit；提交前恢复编辑器生成文件并抽查批量重存
- [会话缓存卫生](session-cache-hygiene.md) — 新任务新会话、离开前 compact、少开并行会话、别中途改 MCP
- [历史上下文在哪](oasis-context-locations.md) — Codex 记忆库、oasis-project-cache、Claude 会话 jsonl 三处先读
- [oasis-wiki 维护](oasis-wiki-maintenance.md) — Claude 副本为维护源；Codex 副本已同步；GitHub 仓 12-20 起确认是公开的；用 uv Python
- [UI 流水线只能跑 Codex](oasis-wiki-ui-pipeline-codex-only.md) — image-generation/image_optimize/image_gen 是 Codex 内置，Claude 里跑不通；要改就得动两个脚本硬校验

## CarEat（吞噬战车）— 当前主项目
- [CarEat 相机与震屏](careat-camera.md) — 官方自由视角、AddViewLimitPitch 俯仰限制、近墙锁镜头、自由相机打转死路；震屏来源：炮弹不震屏，受击 DamageShakeClass + 爪击 PESkillTask_CameraShake、全局 Custom1 禁用
- [CarEat 战车移动与碰撞](careat-car-movement-and-collision.md) — 移速走角色属性、车盒不挡移动只有胶囊挡、碾压伤害=攻击力50%、贴坡 CarTilt；12-15 修怪不攻击/前方有怪开不动/侧边经过被撞到（均 PIE 验证）
- [CarEat 车型配置表 CarModelConfig](careat-car-model-config.md) — 一车型一行：车壳/车盒/胶囊/6 炮位挂点/主炮/车痕/PartMounts 挂件点；胶囊 500/250、悬挂骨会跟轮子转、R_hang4 与 1 号炮位冲突
- [CarEat 战车等级/车型/属性（12-18 最终口径）](careat-car-model-upgrade-2026-12.md) — 外观/成长分离（nCarModelID/nCarGrowthModelID）、Car_Level 108 行每级增量、删 Car_Model 表、挂件 Parts 1~9 与炮位解锁 1/2/4/5/7/8、GM S_LevelUpCar；12-15/16 段落为历史
- [CarEat 战斗与怪物 AI + 胶囊缩放](careat-carcannon-autotarget-damage.md) — 战车炮/头部炮台/车怪/刷怪点/寻路；12-10 主炮 0.5s CD、攻击力100%、纯抛物线；怪物索敌/命中按胶囊、模型只放大 Mesh（Elite_4 缩放 15× 胶囊仍 90/24）
- [CarEat 炮塔模型/骨骼/AimOffset 与炮弹特效](careat-turret-model-and-fx.md) — SBT/PT_A/PT_B/PT_C 骨骼与混合（PT02/PT03）、TurretAssetConfig.lua 统一、连射 bAttacking 常驻与 ApplyAimRecoil 后坐修复；飞行/命中特效按类型、EffectList、PlayMuzzleFx、SBT 命名
- [CarEat 特效与资源清单](careat-fx-and-assets.md) — 喷火火柱按射程四份粒子、受击烟来源与关法、车痕特效 ES31、Lua 字符串引用的资源必须登记 ReferenceAssetList.txt
- [CarEat 怪物血条](careat-monster-healthbar.md) — 迁自赤壁 HPBar_Small，资产/Lua/绑定/挂载与客户端 API 坑
- [CarEat 经验球/动力核](careat-exp-orb-drop-global-message.md) — 击杀掉球→磁吸→背包→吞噬→升级加属性全链路；12-18 起掉落改走 Stage_MonsterSpawner、MonsterDrop 注销、背包 ID 读 UGCObjectMapping
- [CarEat 掉落：刷怪点表、动力核 ID、落地、掉落物表现](careat-drop-spawner-and-core-id-2026-12.md) — MonsterDrop 注销改 Stage_MonsterSpawner（StageID+PointID、`,`/`|` 分组）；V2 背包统一 ID 读 UGCObjectMapping；落地高度与真实击杀缺口；原生 HUD 隐藏；PlayerArchive.lua；掉落物模型/特效（挂 Pawn 才渲染、放大、券 Roll 90）
- [CarEat 属性库](careat-attribute-library.md) — 照赤壁三层：属性管理器/短名/Lua 映射表；Car_Level 改每级增量；倍率属性建好未接公式
- [CarEat 抽炮塔闭环](careat-turret-gacha-loop.md) — 材料→官方抽奖→VirtualItemManager 库存→装车校验；装备制、空车开局；六品质 1002/1007/1008/1017/1014/1018、4 个合成随机种类产物；奖池以 UGCLottery 实表为准
- [CarEat 新增炮塔流程](careat-turret-add-type-sop.md) — v4 文档在 D:\tools\careat-docs；Type=1~6、六品质、三档成对 A/A/B/B/C/C、闪电 1019/冰能 1021、六种模型图标特效分目录、PadOffset 炮位对齐、随机种类合成；缺口：喷火/火箭二三档仍 CG035、冰能只一档
- [CarEat 炮塔十连演出](careat-turret-draw-2026-12.md) — TurretDraw.lua 按品质表现、稀有停留、Ready 呼吸提示、Wwise 事件、GlobalConfig 新键
- [CarEat 加速技能](careat-boost-skill.md) — Skill_CarBoost 独立技能+自动油门+车头车尾粒子；86 个 CONFIG 迁 GlobalConfig；12-03 已停用撞击伤害
- [CarEat 配置命名与落点](careat-globalconfig-naming.md) — GlobalConfig 用 PascalCase 全局名、不写 CONFIG_ 前缀；小配置并 GlobalConfig 分区，要策划调的数值/进阶表走编辑器 DataTable
- [CarEat 主流程现状与 MVP](careat-main-flow-status.md) — 12-21 现状：六品质六种炮塔、熔铸、掉落改刷怪点、引导/官方商城、外观成长分离已落地；仍缺车型详情/皮肤/二三档模型与 MVP 关卡主流程
- [CarEat 主线关卡策划案](careat-main-line-levels-2026-11.md) — 每关一场景/整堆刷怪/动力核入包/战力解锁；MapMode=0 是最大风险
- [CarEat 主界面与炮塔面板美术重绑](careat-mainui-and-turretpanel-2026-12.md) — 主界面 PSD 对照（新版 WBP 拆文字/图标，吞噬图标、车卡车型图仍烘图）；炮塔面板 ReuseList2/WidgetSwitcher、展示台 SceneColor 曝光+待机动画+等级挂件、攻击角度图、待办展示台同步当前车型
- [CarEat 熔铸系统](careat-forge-system-2026-12.md) — 12-18：Car_Forge 表 40 值 + Struct_CarForge、ForgeConfig.Gain 封顶（0 阶 10000/1 阶 50000）、普通重置 vs 无损熔铸、材料 1020 未上架、编辑器表缓存坑
- [CarEat 吞噬/升级表现与落车](careat-absorb-fx-and-upgrade-anim-2026-12.md) — CarAbsorb 攻击数字动画（Gain=0 直接 return）、漩涡独立控件修抖动、CarAbsorbUpgrade 红盘与音效顺序、升级金光、CarUpgradeFX 落车烟幕、沙地车痕、大资产结论
- [CarEat 引导/商城/相机图标/特权 UI](careat-ui-guide-shop-2026-12.md) — GameplayGuide 新手引导、官方 UGCStoreAssets ShopV2 接回（打开首个有商品 tab）、相机切换图标、掉落倍率特权/新手礼包 UI 并入 GlobalConfig
- [CarEat 历史记录（原型/方案/复盘）](careat-history-notes.md) — 闪电塔技能原型、炮塔基类方案、火箭塔 Type4、炮塔技能设计稿、展示台 SceneCapture 原型、战车五部位、11 月养成对照、吞吞堡垒碰撞参考、主界面旧规格、场景图归属、刷怪点丢失事故
- [CarEat 策划调参手册](careat-tuning-doc.md) — 腾讯文档 DYmZjaGVLQWx6VGtu，八类参数；入口变了要同步
- [CarEat 策划案汇总在线表](careat-planning-doc.md) — 《【吞噬战车】- 策划案汇总》DYkp0Z3F1cnV0YXR6（12-19 用户再提供，正文需登录）
- [CarEat 12-15~12-19 进展快照](careat-progress-2026-12-19.md) — 按提交标题整理；12-19 用户口述“主流程差不多，接下来走模型”
- [CarEat 12-19~12-20 进展与交接](careat-progress-2026-12-20.md) — CarPanel 组件化、裂地坦克、五座炮塔模型/减面/图标/特效/冰能音效、性能审计、交接包（D:\CarEat_Art）
- [CarEat 战车面板 CarPanel 组件化](careat-car-panel-componentization-2026-12-19.md) — CarPanel/CarModelItem/CarStatRow、ReuseList2 模式、资源登记、单人 PIE 验证范围
- [CarEat 性能审计 12-20](careat-performance-audit-2026-12-20.md) — 仅静态审计未改代码：刷怪全图存在、导航锚点×刷怪点、碾压每 0.1s 扫怪、炮塔各自全场景扫怪等 6+ 热点与三阶段方案
- [CarEat 裂地坦克与主炮通用炮口](careat-tank-muzzle-2026-12-20.md) — 二阶 TK_Bind 适配、A_hang/Muzzle 约定、三路弹道偏移、履带 SpeedY、染色槽 1、验收清单；未实机验收
- [CarEat 割草爽感实测与建议（12-22）](careat-satisfaction-playtest-2026-12-22.md) — PIE 脚本实测：开局 18 秒 10 杀、满速碾压 0 杀、碾压 ×3.1 可 2 秒连碾 6 只、吞噬 1→2 级攻击 80→484；六问题（碾压封顶/怪群分散/吞噬预览/技能解锁晚/打击感/HUD）+ 过载玩法 + 量化指标与 P0 优先级

## UGC 编辑器与工具链
- [表/结构/属性库 MCP 操作](ugc-datatable-and-attribute-mcp.md) — 建 DataTable/结构体/行的已验证步骤、枚举项增删改、属性管理器 ue.ga_*、配置工作台 D:\tools\ugc-config-workbench、UGCObjectMapping 别删、AttributeKey 枚举改字符串 key
- [WBP/UMG/Lua 控件操作](ugc-ui-umg-and-lua-widgets.md) — widget_add/Canvas 布局/字体克隆、CanvasPanel 期望尺寸、Lua 只能访问 IsVariable、复制变量写法、取类名与软路径、贴图通道 BGRA/RGBA、OpenUI 缺资产崩溃、UI 贴图放 UIresources、新 Lua 要登记 UGCLuaBindFiles
- [UGCAskQ MCP 桥接](ugc-mcp-bridge.md) — 端点 12463/mcp、端口消失通常编辑器没崩、render_thumbnail/PIE stop 是诱因；按类查资产会全量加载用 find_assets_by_class、LineTrace 要传全参数
- [PIE/缓存刷新与存档](ugc-pie-and-cache.md) — 编辑器没有刷新缓存、DataTable 要重载+重开 PIE、表页签回写旧快照；PIE 验证坑（DoString 崩、热重载旧委托不换、资产来源不同、地图跟 ugcproj 走）；ES31 只是模拟；PIE 存档不跨局
- [编辑器封禁接口与资产操作](ugc-editor-safety-and-assets.md) — os/io/package/debug 等封禁接口；绝不按类批量删 Actor；资产移动=复制+删、禁直拷 uasset、删前查引用+扫二进制；wav 导入流程与字节/时长核对
- [关卡切换/刷怪点与技能编辑器](ugc-levels-and-skills.md) — 三种切关方案、刷怪四模板、怪物死亡全局消息；技能编辑器入口状态不能带 Sequence、RPC 不传 FVector；技能预览只列内置预设、Lua 不跑
- [手机日志获取](ugc-mobile-logs.md) — ShadowTrackerExtra-backup 是 XOR 0x73、DS 日志明文；无 adb 用 Shell.Application 走 MTP 拿日志和 core.pak
- [左上角剩余/淘汰计数](ugc-alive-player-num-ui-gamemode.md) — 源头是 GameMode bAlivePlayerNumEnabled，Lua 压不住
- [掉落统一走 DropItemMgr](ugc-drop-unified-pattern.md) — 前辈惯例：DropItemMgr + DropItemConfig 两个文件，不按来源拆模块
- [官方埋点通道规则](oasis-tlog-channel-rules.md) — SendGameTlog 仅正式服、SendPgc 仅正式服、SendGrey 仅灰度且跑满一天；1.39 未改
- [全服存档 UGCModeArchiveSystem](oasis-mode-archive-system.md) — 官方灰度文档已沉淀到 oasis-wiki references/wiki
- [睿哥资产路径写法](heqirui-asset-path-convention.md) — 定义时转全路径，使用处直接加载，不做兜底

## RedCliff（赤壁）
- [赤壁合作挑战](redcliff-coop.md) — 合作波次奖励掉落组（DropGroupID/DropItemsByGroup）；4 格宝箱与邀请弹窗；合作不做历战强化；十连固定 10 张卡（条数不足抛异常）
- [赤壁升阶/红点/主城/属性](redcliff-progression-and-attributes.md) — 装备升阶 20 阶；红点 8-16；主城等级字段；属性乘区 42 条四层草稿（未实施）
- [赤壁埋点/TLog](redcliff-telemetry.md) — 90 次/分预算 + 补发队列；12-01 换新表 647 事件 +799 平移进 800800–801446、商城顺延
- [赤壁数值与杂项规则](redcliff-numbers-and-rules.md) — 体力双上限 9999/100；每日特惠定价待确认；顶部按钮图标是烘焙贴图；MOBA 相机重 Possess 掉回 Pawn；手机端签到不可用
- [龙玉充值重连后不到账](redcliff-jade-recharge-reconnect-issue.md) — PIE 六轮复现不了；UseUGCCommodity2 异步扣商品存档；线上重连后 UI 停 0
- [赤壁 GM 系统](redcliff-gm-system.md) — Script/utils/GM.lua 加命令；DS 弹 tips 要走 UnrealNetwork RPC；改完重启 PIE

## StealItemV2（启灵/偷鸡2）
- [项目背景](stealitemv2-project-context.md) — 用户主导 + 黄哥共同开发，单体大仓按路径过滤，核心系统地图
- [移速体系](ugc-stealitemv2-move-speed.md) — 巡游/普通背负/中央共护三套公式，BrainItemConfig.MoveSpeed 是死配置
- [匹配改十人档位](stealitemv2-match-team-size-10.md) — 10/8/6/4/3/2/1 + TeamID2PlayerKey；只能 4 人的根因是小队人数
- [中央灵兽与共护](stealitemv2-central-spirit.md) — 中央灵兽购买（服务端判定、显形期无碰撞）；共护追击重做（客户端本地追击+服务端每秒判定、破阵 0.8s，已提交）；共护成功率按人数查表
- [灵兽内容与数值](stealitemv2-spirit-content.md) — 刷新权重、模型材质映射与动画、异变物品行/离线收益缺口、离线倍率口径（nBrainCoinMultiple）、GM 指定刷新灵兽
- [游戏说明三页签](stealitemv2-guideui-tabs-2026-11.md) — 属性说明/共护玩法页已提交；更新奖励入口失联待决策
- [山海阁三层台子](stealitemv2-shanhaige-floor3-platform.md) — 资源没丢，三层底板比二层小致台子悬空；邵晟已修
- [重连路径](stealitemv2-reconnect-path.md) — 重连会重建 PC 重跑读档；测试用客户端管理器重启
- [全局BGM播放链路](stealitemv2-bgm-playback.md) — PlaySound2D 对 BGM 资源无声，必须 PlaySoundWithLoop 挂本地PC；bank 保活；资产名=事件名

## 外部工具与账号
- [腾讯文档 MCP（只读）](tencent-docs.md) — 用户级配置，HTTP + Authorization 头，token 在 ~/.claude.json；策划案/数值以线上最新为准，禁止 MCP 改
- [在线/本地生图通道](image-generation.md) — Agnes 在线生图默认（图像免费、视频余额 0）；本地 MOSS-Image E:\ai-image ComfyUI 8188/8190 兜底
- [粘贴图片做 icon 流程](pasted-image-to-icon-pipeline.md) — 剪贴板取图、PIL 抠底裁剪、import_asset 导入、ReferenceAssetList 登记；UI 图必须设 TC_EditorIcon/NoMip/UI组/NeverStream
- [agent-desktop 桌面操控](agent-desktop-computer-use.md) — desktop_* 工具读写 Windows 应用 UIA；UE 编辑器无 UIA 树
- [ApkStart 跑不了 ARM 手游](apkstart-arm-apk-lan-share.md) — x86_64 镜像转译崩溃；附局域网发 APK 方法
- [agent-memory-sync 记忆同步脚本](agent-memory-sync.md) — D:\tools\agent-memory-sync，Claude 记忆镜像到 Codex（AGENTS.md 托管区块）+ Codex notes/rollout 导入 Claude，手动跑 sync
- [Sculta 与 BoneDry 工具](sculta-bonedry-tools.md) — 用户指定建模用 E:/sculta、骨骼动画用 E:/bonedry；Sculta 不保留骨骼动画导出；单管炮塔产出路径
- [Codex 桌面端杂项](codex-desktop-notes.md) — cc-switch 用量数据口径（proxy_request_logs）；开机卡登录页不是 cc-switch

## 来自 Codex 的同步
<!-- agent-memory-sync:begin -->
- [CarEat 主 UI 风格参考](codex-note-2026-12-10-careat-main-ui-style.md) — 深灰棕底、古铜包边、米白图标、橙色交互
- [赤壁合作挑战进度（10-13）](codex-note-20261013-redcliff-coop-challenge-progress.md) — 未完成：门票、奖励、独立关卡、重连
- [CarEat 项目整体策划案](codex-note-20261217-112333-careat-design-doc.md) — 12-17 指定的腾讯文档总表
- [Sculta 与 BoneDry 分工](codex-note-20261219-143519-994-sculta-bonedry-workflow.md) — 建模 E:/sculta，动画 E:/bonedry
- [炮塔模型六款三视图参考](codex-note-20261219-181738-careat-turret-three-views.md) — 废土涂装、类型对应说明
- [CarEat 主炮游戏音效制作](codex-rollout-2026-12-11T07-32-03-m9ZP-careat_game_audio_iteration.md) — 雄厚音效迭代与去音乐版
- [CarEat 怪物掉落动画与中心抛散](codex-rollout-2026-12-14T01-59-22-rHkl-careat_monster_loot_ballistic_scatter.md) — 掉落动画排查 + 中心抛散效果
- [CarEat 掉落显示/重生属性/动画平滑](codex-rollout-2026-12-14T02-12-14-Fo2X-careat_drop_display_respawn_float.md) — drop display, respawn, smoothing
- [CarEat 调试与 PIE 验证](codex-rollout-2026-12-14T02-40-27-6jom-careat_ugc_mcp_pie_visual_validation.md) — gameplay debugging 记录
- [CarEat 载具特效与经验动画](codex-rollout-2026-12-15T08-53-32-I2l8-careat_vehicle_fx_xp_chain.md) — vehicle FX + XP chain
- [CarEat 小配置合并与掉落率 UI](codex-rollout-2026-12-17T01-02-06-mpvb-careat_global_config_and_drop_rate_ui.md) — GlobalConfig 合并、掉落率界面
- [CarEat 玩法引导接入与宽图改版](codex-rollout-2026-12-17T01-13-33-DwTh-careat_gameplay_guide_mcp_umg.md) — GameplayGuide 接入
- [CarEat 奖励 UI 与奖池诊断](codex-rollout-2026-12-17T01-45-59-JoDP-careat_reward_ui_pool_diagnosis.md) — reward UI / pool diagnosis
- [CarEat 在线设计文档登记](codex-rollout-2026-12-17T03-22-35-kB7Y-careat_design_document_reference.md) — design document reference
- [CarEat 货币概念与登记](codex-rollout-2026-12-17T03-23-20-9Lfx-careat_currency_registration.md) — currency registration
- [CarEat 档位视觉升级感排查](codex-rollout-2026-12-17T03-43-21-uF8B-careat_tier2_visual_qa.md) — 二阶视觉辨识度 PIE 验证
- [CarEat 六品质配置与实机验证](codex-rollout-2026-12-17T03-49-52-hmFb-careat_six_quality_pie_validation.md) — six-quality config PIE
- [CarEat 闪电塔与新车型挂载](codex-rollout-2026-12-17T07-03-17-Hh4N-careat_lightning_turret_and_pk_mounts.md) — lightning turret + PK mounts
- [CarEat 升级金光与跳级 GM](codex-rollout-2026-12-17T07-04-09-IG86-careat_upgrade_glow_level_gm.md) — upgrade glow, next-level GM
- [Sculta 部署与 CarEat 工作](codex-rollout-2026-12-17T07-23-45-5w6S-careat_sculta_deployment_and_data_merge.md) — Windows 部署记录
- [Sculta/BoneDry 能力核查与部署](codex-rollout-2026-12-17T07-30-12-mh6w-careat_bonedry_windows_deployment.md) — 结论：不保留骨骼动画导出
- [CarEat 动力核背包 ID 排查](codex-rollout-2026-12-17T09-01-55-2ZxV-careat_power_core_inventory.md) — power-core inventory ID
- [CarEat 架构评审与第一阶段重构](codex-rollout-2026-12-17T09-16-25-WJ4S-careat_architecture_events_initialization.md) — events / initialization
- [CarEat 方向差异排查与移动端 PIE](codex-rollout-2026-12-17T10-25-27-jPQ5-careat_direction_debugging_mobile_pie.md) — direction debugging
- [CarEat 分配功能规划审计](codex-rollout-2026-12-18T00-53-53-qtnm-careat_planning_progress_audit.md) — 已完成/剩余功能盘点
- [CarEat 车型外观与等级属性统一](codex-rollout-2026-12-18T01-12-04-Mwrp-careat_vehicle_progression_level_delta.md) — 等级增量与外观分离
- [CarEat 熔铸 UI、配置与测试](codex-rollout-2026-12-18T01-46-29-uBaY-careat_forge_datatable_pie_shop.md) — Forge 面板与 PIE 测试
- [CarEat 沙地车痕特效打磨](codex-rollout-2026-12-18T01-47-23-vFDb-careat_sand_tread_vfx.md) — sand-tread VFX
- [CarEat 动力核拾取与 HUD 回归修复](codex-rollout-2026-12-18T02-16-29-WObE-careat_core_official_mapping_and_native_hud.md) — official mapping + native HUD
- [CarEat 等级属性修正与真机验证](codex-rollout-2026-12-18T06-48-41-F3UX-careat_level_attributes_pie_validation.md) — level attributes PIE
- [CarEat 一阶核重复掉落排查](codex-rollout-2026-12-18T07-54-17-9A5V-careat_repeated_core_drops_spawner_ids.md) — spawner IDs
- [CarEat 复用星穹 ShopV2 商城](codex-rollout-2026-12-18T08-06-52-p1dU-careat_star_mon_shopv2_migration.md) — 商城迁移
- [CarEat 相机模式图标与接入](codex-rollout-2026-12-18T08-12-58-6QFs-careat_camera_mode_icon_umg_layout.md) — camera-mode icon UMG
- [CarEat 升级 VFX 评审与概念预览](codex-rollout-2026-12-18T08-25-39-hbvQ-careat_upgrade_vfx_concept_preview.md) — upgrade VFX preview
- [CarEat 吞噬攻击力动画与封顶](codex-rollout-2026-12-18T08-50-56-TG5r-careat_absorb_animation_cap_diagnosis.md) — 绿色增量动画诊断
- [CarEat 吞噬漩涡抖动排查与复测](codex-rollout-2026-12-18T09-10-37-GAiY-careat_absorb_vortex_jitter_pie.md) — absorb vortex jitter
- [CarEat 动力核落地/磁吸抖动修复](codex-rollout-2026-12-18T09-23-28-KZaZ-careat_power_core_world_transform_jitter.md) — world transform jitter
- [CarEat ShopV2 诊断/移除/重连](codex-rollout-2026-12-18T10-26-23-c9zZ-careat_shopv2_official_reconnect_pie.md) — missing stably 报错
- [CarEat 红色升级反馈 PIE 验证](codex-rollout-2026-12-19T00-53-56-Dx3T-careat_red_upgrade_plate_pie_verification.md) — red upgrade plate
- [CarEat 怪物属性绑定验证](codex-rollout-2026-12-19T01-13-35-h5Yh-careat_monster_attribute_binding.md) — 确认属性真正生效
- [CarEat 掉落落地高度修改](codex-rollout-2026-12-19T02-05-28-e2Gw-careat_monster_loot_ground_height_pie.md) — loot grounding；真实击杀未验
- [CarEat 抽炮塔 UI 实现与验证](codex-rollout-2026-12-19T07-46-30-Vrxi-careat_turret_draw_ui_and_large_asset_review.md) — turret-draw UI + 大资产评审
<!-- agent-memory-sync:end -->
