# 记忆索引

## 用户与工作方式
- [User: 项目负责人](user-profile.md) — 用户身份，git 用户 owner，CarEat 当前主项目 + RedCliff 主力 + StealItemV2 主导
- [回复一律用中文](reply-in-chinese.md) — 用户看不懂英文，正文和 wrap_up 都写中文
- [责任边界：只管自己的模块](responsibility-boundary-own-only.md) — 别人的报错不建任务、不修；前辈代码只做最小改动
- [掉落统一走 DropItemMgr](ugc-drop-unified-pattern.md) — 前辈惯例：DropItemMgr + DropItemConfig 两个文件，不按来源拆模块
- [做功能的参考顺序](feature-reference-order.md) — 官方 wiki 模板/示例 → 睿哥做法 → 都没有才自己设计
- [注释风格：简洁写功能](redcliff-comment-style.md) — 和前辈一致，只写简短功能描述，不写解释性长注释
- [提交纪律](git-workflow-rules.md) — 只在明确要求时 commit；提交前恢复编辑器生成文件并抽查批量重存
- [临时文件放工程外](file-placement-rules.md) — 验证截图、设计案 md 不进仓库（截图曾堆 238MB）
- [预览图走浏览器页面](preview-via-artifact-page.md) — 候选图/对比图发布成 artifact 页面并直接打开，别只报路径
- [会话缓存卫生](session-cache-hygiene.md) — 新任务新会话、离开前 compact、少开并行会话、别中途改 MCP
- [历史上下文在哪](oasis-context-locations.md) — Codex 记忆库、oasis-project-cache、Claude 会话 jsonl 三处先读
- [项目现状以 MCP 实查为准](verify-current-state-via-mcp.md) — 旧对话/记忆会过期，数值和配置先查编辑器，查不到再 PIE 实测
- [oasis-wiki 维护](oasis-wiki-maintenance.md) — 只维护 Claude 副本、私有仓库已同步、官方链接已迁新站 path_hash、用 uv Python；Companion 2026-11-30 已卸载
- [UI 流水线只能跑 Codex](oasis-wiki-ui-pipeline-codex-only.md) — image-generation/image_optimize/image_gen 是 Codex 内置，Claude 里跑不通；要改就得动两个脚本硬校验

## CarEat（吞噬战车）— 当前主项目
- [CarEat 相机与视角](careat-camera-and-view.md) — 官方自由视角、AddViewLimitPitch 俯仰限制、近墙锁镜头、自由相机打转死路
- [CarEat 震屏来源与禁用](careat-camera-shake-disable.md) — 炮弹不震屏；受击 DamageShakeClass + 爪击 PESkillTask_CameraShake；全局 Custom1 禁用
- [CarEat 战车移动与碰撞](careat-car-movement-and-collision.md) — 移速走角色属性、车盒不挡移动只有胶囊挡（12-04 防穿模射线试后回退）、碾压伤害=攻击力50%、车壳贴坡 CarTilt + 炮塔跟着倾斜、怪打不到车=胶囊重叠判定
- [CarEat 车型配置表 CarModelConfig](careat-car-model-config.md) — 一车型一行：车壳/车盒/胶囊/6 炮位挂点/主炮/车痕，换车只加数据；皮卡挂点 L/R 镜像等坑
- [CarEat 碰撞参考：吞吞堡垒](careat-wanderburg-collision-reference.md) — 参考游戏车主动撞/碾/吞，小怪不挡路；当前配置两头不靠及改法
- [CarEat 战斗与怪物 AI](careat-carcannon-autotarget-damage.md) — 战车炮/头部炮台/车怪/刷怪点/寻路，含炮口太高打不中；怪不追车=车原点离地 480 导航终点投不上网格
- [CarEat 炮塔炮弹特效](careat-turret-shell-fx.md) — 飞行特效按 nTurretType 取、命中爆炸走 EffectList、炮口开火闪光 PlayMuzzleFx、SBT 命名规则
- [CarEat 炮塔换哨兵塔模型](careat-turret-model-sbt.md) — SBT 资产表、朝向动画缺 RE、骨骼常数 0/58/47、测骨骼的正确接口
- [CarEat 火箭塔 Type=4（待修炮管瞄准）](careat-rocket-turret-type4.md) — HJT 三档 + 12 向已接入并 PIE 验证；俯仰暂为 F/FU/FD 三档，M_barrel 可做连续俯仰，炮口骨骼只 A 档有
- [CarEat 怪物血条](careat-monster-healthbar.md) — 迁自赤壁 HPBar_Small，资产/Lua/绑定/挂载与客户端 API 坑
- [CarEat 经验球/动力核](careat-exp-orb-drop-global-message.md) — 击杀掉球→磁吸→背包→吞噬→升级加属性全链路，含 Car_Core/Car_Level/MonsterDrop 三张表与遗留缺口
- [CarEat 属性库](careat-attribute-library.md) — 照赤壁三层：属性管理器只留 Attack、表配 car_atk 短名、Lua 映射表翻引擎 key
- [CarEat 战车五部位设计](careat-chariot-parts-design.md) — 炮塔/平台/头部/车体/引擎纯 Lua 搭建；六炮塔已落地，车顶主炮 Q_pao 已挂 A_hang，档位同步待迁复制变量
- [CarEat 加速技能](careat-boost-skill.md) — Skill_CarBoost 独立技能+自动油门+车头车尾粒子；86 个 CONFIG 迁 GlobalConfig；12-02 撞击伤害 12-03 已停用
- [CarEat 配置命名规范](careat-globalconfig-naming.md) — GlobalConfig 用 PascalCase 全局名、不写 CONFIG_ 前缀，与赤壁/启灵一致
- [CarEat 炮塔技能设计稿](careat-turret-skill-spec-2026-11.md) — 7 种炮塔数值表（冷却/射界/半径/倍率）+ 火箭塔核心与闪电塔核心各 5 级
- [CarEat 新增炮塔流程](careat-turret-add-type-sop.md) — 表/配置/运行时/界面/验证五步，文档在 D:\tools\careat-docs；4~7 号塔有四个前置卡点（卡片上限 5、库存只到 5、360°被炮位卡死、专属参数分散）
- [CarEat 炮塔基类改造方案](careat-turret-base-class-plan.md) — 一塔一蓝图+公共 Lua 基类（抄赤壁），分工/迁移顺序/SuperClass 与 pairs 复制两个坑，12-04 定案未开工
- [CarEat 闪电塔技能原型](careat-turret-lightning-skill.md) — Skill_Turret_Lightning 资产结构、DoDamage 链式伤害、电弧 RPC、资源登记；缺攻击动画、未挂塔、未 PIE
- [CarEat 主流程现状与 MVP](careat-main-flow-status.md) — 12-04 现状：炮塔 1~3 落地、车型表、碾压/胶囊修完；MVP 关卡流程仍未开工
- [CarEat 主线关卡策划案](careat-main-line-levels-2026-11.md) — 每关一场景/整堆刷怪/动力核入包/战力解锁；MapMode=0 是最大风险
- [CarEat 主界面参考规格](careat-main-hud-reference-spec.md) — 摇杆+技能钮+经验条布局，HUD 已实现并 PIE 验证
- [CarEat 战车养成对照](careat-car-upgrade-recon-2026-11.md) — 【战车】页签 7 节全为零；缺六个底座；7 条待策划确认
- [CarEat 场景图归属](careat-scene-map-ownership.md) — 12-03 起起始图是 Scene，出生点还在 UGCmap 致 PIE 掉 0,0,0；待往 Scene 补 BP_STPlayerStart
- [CarEat 手机端动画丢失](careat-car-anim-reference-asset-list.md) — Lua 字符串引用的资源必须登记 ReferenceAssetList.txt；待重打包复验
- [CarEat 车痕特效](careat-cartrail-particle-es31.md) — ugc-vfx-gen 生成 FX_CarTireMark；自建材质 ES31 静默回退
- [CarEat 烟雾来源与关法](careat-hurt-smoke-particle.md) — 炮弹命中粒子走 EffectList 的 bIsEnable；受击烟靠客户端清理；读非粒子组件 Template 会刷爆日志
- [CarEat 策划调参手册](careat-tuning-doc.md) — 腾讯文档 DYmZjaGVLQWx6VGtu，八类参数；入口变了要同步
- [CarEat 炮塔展示台原型](careat-turret-showcase-scenecapture.md) — SceneCapture 链路已搭，RT 里网格全黄未解；面板中间车是背景图不是捕获

## UGC 编辑器与工具链
- [官方埋点通道规则](oasis-tlog-channel-rules.md) — SendGameTlog 仅正式服可拉数要找运营、SendPgc 仅正式服、SendGrey 仅灰度且要跑满一天；1.39 未改
- [编辑器缓存与刷新](ugc-editor-cache-and-refresh.md) — 没有刷新缓存；DataTable 要重载+重开 PIE；打开的表页签会回写旧快照；设计器预览不刷新
- [WBP 控件编辑](ugc-wbp-edit-via-mcp-widget-api.md) — widget_add/Canvas 布局/字体克隆/对象定位/SetProperties+SaveAssets/必须编译保存；两版 uasset 属性 diff 审查
- [CanvasPanel 期望尺寸](ugc-umg-canvaspanel-desired-size.md) — 全屏子控件会撑大界面；label 文案变长会压旁边控件
- [资产操作](ugc-asset-operations.md) — 移动=复制+删、禁止直拷 uasset、批量重存会回退修复、删 Actor 用 actor_destroy
- [PIE 验证坑](ugc-pie-verification-pitfalls.md) — DoString 建 UMG 会崩、热重载旧委托不换、客户端 vs 远端 DS 资产来源不同、起始地图跟 ugcproj 走
- [PIE 用 ES31 复现移动端](ugc-pie-es31-mobile-repro.md) — WindowsNoEditor_ES31 只是模拟，结论仍要真机
- [Lua 取类名与软路径](ugc-lua-get-class-and-softpath.md) — GetClass 是 nil，用 GetObjectClass；软路径字段用 UE.GetName/GetPathName
- [Lua 只能访问 Is Variable 控件](ugc-lua-widget-isvariable-access.md) — 未勾选控件在 Lua 里是 nil，用 has_property 验证
- [Lua 复制变量写法](ugc-lua-replicated-properties.md) — 类表字段 + GetReplicatedProperties + OnRep，不用改蓝图
- [OpenUI 缺资产断言崩溃](ugc-openui-null-class-crash.md) — UIList 注册了但 WBP 缺失 → 引擎断言冻结 PIE
- [左上角剩余/淘汰计数](ugc-alive-player-num-ui-gamemode.md) — 源头是 GameMode bAlivePlayerNumEnabled，Lua 压不住
- [自定义 DataTable 创建](ugc-custom-datatable-creation.md) — MCP 建结构体/表/行的已验证步骤，别对 UserDefinedStruct 用反射
- [属性管理器脚本接口](ugc-attribute-manager-mcp.md) — ue.ga_* 建/改/导出自定义属性，属性必须先在这里定义
- [MCP 按类查资产会全量加载](ugc-mcp-asset-query-loads-everything.md) — 用 find_assets_by_class；LineTrace 要传全参数
- [UGCAskQ 桥接脆弱性](ugcaskq-mcp-bridge-fragility.md) — 端点 12463/mcp；端口消失通常编辑器没崩；render_thumbnail/PIE stop 是诱因
- [技能编辑器状态机坑](skill-editor-state-machine-pitfalls.md) — 入口状态不能带 Sequence（崩DS）、RPC 不传 FVector
- [技能编辑器预览限制](ugc-skill-editor-preview-limits.md) — 预览 Actor 只列内置预设、运行时装模型看不到、选目标才有粒子、Lua 在预览不跑；页签要 update_ui
- [关卡切换与刷怪点](ugc-level-switch-and-spawner.md) — 三种切关方案、刷怪四模板、怪物死亡全局消息
- [UI 贴图放 UIresources](ugc-ui-resource-placement.md) — 贴图统一 Asset/UIresources/<模块>/，Asset/UI 只放 WBP
- [配置工作台](ugc-config-workbench.md) — D:\tools\ugc-config-workbench，表浏览/体检/Excel 导入导出
- [手机日志解密](ugc-mobile-log-decrypt.md) — ShadowTrackerExtra-backup 是 XOR 0x73，DS 日志明文
- [MTP 直读手机日志](ugc-mobile-log-pull-mtp.md) — 无 adb 用 Shell.Application 走 MTP 拿日志和 core.pak
- [编辑器封禁接口](oasis-editor-ban-risk-apis.md) — os/io/package/debug+C++ 文件接口+LaunchURL 一碰就封号
- [绝不按类批量删 Actor](ue-never-bulk-destroy-actors.md) — is_a 会误伤 CH_Base_SK* 关卡角色，只删自己的引用
- [全服存档 UGCModeArchiveSystem](oasis-mode-archive-system.md) — 官方灰度文档已沉淀到 oasis-wiki references/wiki
- [睿哥资产路径写法](heqirui-asset-path-convention.md) — 定义时转全路径，使用处直接加载，不做兜底
- [PIE 存档不跨局](pie-player-archive-no-persist.md) — 造旧档走不通；改内存存档后重跑 InitControllerInfo

## RedCliff（赤壁）
- [埋点限流与关键事件补发](redcliff-tlog-rate-limit.md) — 官方按调用次数 100 次/分，一次 Report 占 2 次；统一 90 次预算 + 补发队列，实测 60 条放行 45
- [龙玉充值重连后不到账](redcliff-jade-recharge-reconnect-issue.md) — PIE 六轮复现不了；UseUGCCommodity2 异步扣商品存档；线上重连后 UI 停 0
- [装备升阶](redcliff-equip-ascension-design-2026-11.md) — 20 阶规则、已落地范围、遗留红点；字体活引用/PNG 法线导入/别动前辈页签
- [红点梳理表对照](redcliff-reddot-spec-2026-10.md) — 16 条，我们负责 8-16；主城/粮仓已实现，剩作坊
- [主城等级表字段](redcliff-maincity-level-fields.md) — ConditionKingLevel/ConditionBuildingLevel/UnlockDesc；塔解锁看 Tower.UnlockMainCityLevel
- [体力双上限](redcliff-energy-two-caps.md) — 存量上限 9999、日常恢复上限 100，显示 当前/100
- [GM 系统](redcliff-gm-system.md) — Script/utils/GM.lua 加命令；DS 弹 tips 要走 UnrealNetwork RPC；改完重启 PIE
- [埋点接入](redcliff-telemetry-integration.md) — 12-01 换策划新表：647 事件 +799 平移进 800800–801446，商城顺延 801447–801472
- [合作波次奖励掉落组](redcliff-coop-wave-reward-dropgroup.md) — 列名对齐 DropGroupID、改走 DropItemsByGroup，2000 次抽样吻合
- [合作挑战 4 格宝箱与邀请弹窗](redcliff-coop-chest-4-and-invite-ui.md) — 配置4界面只有3导致点不动；四格像素对齐；邀请换 Common_Tip
- [MOBA 相机掉回 Pawn](redcliff-camera-possess-reset.md) — 重 Possess/复活后 ViewTarget 回 Pawn；bNeedResetCameraOnPossess=True、复活没重调 InitCamera
- [合作不做历战强化](coop-no-rogue-kill-enhance.md) — CoopStage 的 KillPercentTarget 已删，主线 Stage 仍保留
- [十连固定10张卡](redcliff-lottery-tendraw-item-count.md) — 条数不足会抛异常整块面板不显示；根源是宝石池用概率未用权重
- [顶部按钮图标是烘焙贴图](redcliff-top-btn-icons-baked.md) — 改字只能改图或找美术
- [属性乘区规划（草稿）](redcliff-attribute-system-plan-pending.md) — 42 条属性四层流水线，2026-10-23 草稿未实施，待确认
- [AttributeKey 改字符串 key](ugc-attribute-key-enum-to-string.md) — 宝石/装备突破表改字符串属性库 key，31 个 key 已接
- [每日特惠定价待确认](special-sell-pricing-pending.md) — 刷新已定每日4次×400元宝；龙玉折算/招募券溢价等罗定口径
- [手机端签到不可用](redcliff-signin-mobile-activity-2026-11.md) — 活动模板未下发致 ActivityComponent assert；子大厅 ExtendResource 冲突

## StealItemV2（启灵/偷鸡2）
- [项目背景](stealitemv2-project-context.md) — 用户主导 + 黄哥共同开发，单体大仓按路径过滤，核心系统地图
- [移速体系](ugc-stealitemv2-move-speed.md) — 巡游/普通背负/中央共护三套公式，BrainItemConfig.MoveSpeed 是死配置
- [灵俑/品质1刷新权重](stealitemv2-spirit-refresh-weights.md) — 石纹鹿 1006 30%/买后60%、红冠鸡 1001 12%，配置全在 GlobalConfig
- [中央灵兽购买](stealitemv2-central-spirit-purchase.md) — 服务端判定、显形期无碰撞；1.5s 口径，HEAD 里 10s/300 是测试值
- [中央共护追击重做](stealitemv2-central-spirit-chaser.md) — 客户端本地追击+服务端每秒判定，破阵延迟 0.8s，已提交 d4dc668aa
- [匹配改十人档位](stealitemv2-match-team-size-10.md) — 10/8/6/4/3/2/1 + TeamID2PlayerKey；只能 4 人的根因是小队人数
- [灵兽模型材质校正](ugc-stealitemv2-spirit-model-audit.md) — 各 ID 映射、1051 换青龙、1023/1024/1053 补动画
- [异变与离线收益缺口](stealitemv2-mutation-offline-gaps.md) — 异变物品行缺失；离线收益已重做为 SettleExitCoins
- [离线收益倍率口径](stealitemv2-offline-income-multiplier.md) — 用综合收益倍率 nBrainCoinMultiple，轮回+双倍+房屋+狂飙+图鉴全算
- [共护成功率口径](qiling-coop-guard-tuning-2026-10.md) — 按人数每秒查表已提交；旧档封顶/协助奖励待办
- [游戏说明三页签](stealitemv2-guideui-tabs-2026-11.md) — 属性说明/共护玩法页已提交 f4a3d370f；更新奖励入口失联待决策
- [GM 指定刷新灵兽](stealitemv2-gm-force-brain-item.md) — GM.lua 注册项 + RefreshBrain 钩子；Action 模块不能 reloadlua
- [山海阁三层台子](stealitemv2-shanhaige-floor3-platform.md) — 资源没丢，三层底板比二层小致台子悬空；邵晟已修
- [重连路径](stealitemv2-reconnect-path.md) — 重连会重建 PC 重跑读档；测试用客户端管理器重启
- [全局BGM播放链路](stealitemv2-bgm-playback.md) — PlaySound2D 对 BGM 资源无声，必须 PlaySoundWithLoop 挂本地PC；bank 保活；资产名=事件名

## 外部工具与账号
- [腾讯文档 MCP](tencent-docs-mcp.md) — 用户级配置，HTTP + Authorization 头，token 在 ~/.claude.json
- [腾讯文档只读](tencent-docs-read-only.md) — 策划案/数值表以线上最新为准，禁止 MCP 改
- [agent-desktop 桌面操控](agent-desktop-computer-use.md) — desktop_* 工具读写 Windows 应用 UIA；UE 编辑器无 UIA 树
- [Agnes 在线生图](agnes-image-api.md) — 默认生图通道，图像免费、视频余额 0
- [本地 MOSS-Image 生图](local-moss-image-generation.md) — E:\ai-image ComfyUI 8188/8190，生图兜底
- [ApkStart 跑不了 ARM 手游](apkstart-arm-apk-lan-share.md) — x86_64 镜像转译崩溃；附局域网发 APK 方法
- [CC Switch 用量数据](cc-switch-usage-cache-analysis.md) — cc-switch.db 的 proxy_request_logs，命中率口径
- [Codex 开机卡登录页](codex-boot-signin-not-ccswitch.md) — 桌面版冷启动 account/read 超时，非 cc-switch
