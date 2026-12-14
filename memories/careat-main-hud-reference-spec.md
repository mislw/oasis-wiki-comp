---
name: careat-main-hud-reference-spec
description: CarEat 主界面规格；2026-12-07 已按 PSD 重做（MainHUD 贴图、旧 UI 清理、布局与 UMG 坑）
metadata:
  node_type: memory
  type: project
  originSessionId: c4b8e9c2-61f1-40f9-b407-ffde5cea4de0
  modified: 2026-12-14T01:48:38.494Z
---

用户 2026-11-11 提供的参考图（"破阵战车"类游戏主界面），确认为我们「吞噬战车」的操作主界面方向。布局与元素：

- **左侧**：虚拟摇杆（和当前工程/官方移动摇杆一致，已有）。
- **右侧按钮组**（样式参考赤壁右侧技能按钮）：
  - **吸收升级**（主按钮，大三角图标，右上角红点数字=可升级次数，如图中"12"）：收集足够经验后可点升级；参考图左上说明"每次升级同时提升生命与攻击"；
  - **主动技能**（参考图中央"头部装置"样式，蓝光圆钮）：点击释放主动技能；
  - **加速**（"＝"图标）：按一下直接加速（boost）；
  - **护盾**（菱形图标）；（用户口述未提，按技能位保留）
  - **清扫**（三层弧线图标）：含义暂未定，**先留接口后续再说**；
  - 另有暂停等系统按钮（右上）。
- **底部**：经验条 + 等级信息——阶层（如"二阶"）、`Lv.42`、阶段进度 `4/9`、本级经验 `62%`，双层进度条样式。
- **左上信息面板**：战车名 + 生命 `86,420/108,600` + 攻击力 `24,860`；下方**成长倍率 ×3.60（滚雪球，每级+6.7%）**。
- **顶部中间**：区域信息（`Lv4 区 | 废墙带·末段 | 剩余 10`）+ 阶段小进度条。
- **经验拾取**：经验核（绿色光点）散落地面，提示"开车碾过才吸收"（磁吸式拾取，靠近/压过吸收）。
- **升级按钮双态**：有经验可吸收=全环点亮+红点+可点；无经验=与环重合、灰、不可点。

建议实现顺序（做时参考，可调）：①底部经验条+等级/阶层数据 → ②吸收升级按钮（双态+红点+消费经验）→ ③经验球拾取（碾过吸收）→ ④主动技能按钮 → ⑤加速按钮 → ⑥护盾/清扫接口占位 → ⑦顶部信息/成长倍率面板。UI 样式与右侧按钮组实现参考赤壁工程。当前为规划阶段，未开始实现。

**2026-11-12 状态**：HUD 已实现（`Script/UI/MainUI.lua`、`MainUI_SkillIcon.lua`、`UGCPlayerController.lua` 等，已随 `a305df99d` 提交），冷启动 PIE 验证：14 个官方控件隐藏、各文本正常、三个按钮委托广播 + 用户真实点击吸收升级都生效。左上角「剩余/淘汰」已从 GameMode 源头关闭（见 [[ugc-alive-player-num-ui-gamemode]]），平台水印/「绿洲启元 CarEat」标识不动。视角见 [[careat-camera-and-view]]。
**用户 2026-11-12 新需求（未开始）**：击杀怪物掉落经验球，战车靠近自动吸取，计入"背包"（即待吸收数 `nPendingWreck`），右下角吸收升级红点同步显示，点击按钮升级（按钮→`ServerRPC_AbsorbWreck` 已有）。届时删掉 GlobalConfig 里临时演示的 `DemoInitWreckCount/DemoWreckInterval` 自动补给。"背包"是否指官方 UGCBackPackSystem 物品待确认。

**2026-11-24 更新（经验球已落地，查代码确认）**：公共模块 `Script/Common/ExpOrbDrop.lua` 的 `NotifyMonsterDie` 由 `BP_TestMonster` / `BP_Monster_Car` 击杀时调用，服务端对每个玩家 `ClientRPC_KillDropExpOrbs`；客户端 `UGCPlayerController` 在死亡点散出粒子球（`ExpOrbCountPerKill/ScatterRadius`），`UpdateExpOrbs` 做磁吸（`ExpOrbMagnetRange/Delay/SpeedMax/Accel`）与拾取（`ExpOrbPickupRange`），每球 `ExpOrbExpPerOrb` 经验。**`DemoInitWreckCount=12 / DemoWreckInterval=3` 仍在 GlobalConfig.lua，还没删。**

相关：[[careat-carcannon-autotarget-damage]]。

**2026-12-07 改版（按用户 PSD 重做，已 PIE 验证）**：用户给了 `Z_主界面.psd`，主界面整体重做，旧临时 UI 清理掉。要点：
- 新贴图全部在 `Asset/UIresources/MainHUD/`（HUD_Skill1/2/3、HUD_Absorb、HUD_Boost、HUD_CarInfo、HUD_LeftBtnCar/Turret/Armed、HUD_RedDot、HUD_Signin、HUD_Gift、HUD_BtnDungeon/Tower/Teleport、HUD_DropRate、HUD_White），已登记 `ReferenceAssetList.txt`。
- 旧 `Asset/UIresources/MainUI/` 只保留 `MainUI_Icon_ExpOrb`（被 `ExpOrb_1` 与 `UGCBattleItem` 引用），其余 16 张已删除。
- PSD 里的「炮台弹窗」组就是已有 `TurretPanel`，坐标一致，保持不动。
- 控件结构：`CanvasPanel_Left` 内左侧 战车/炮塔/武装 三个按钮，10 个活动入口（签到×2列/礼包），右上 副本/爬塔/传送 + 掉落倍率，右侧 5 个 `MainUI_SkillIcon`（战车炮击/护盾/清扫/加速/吞噬），底部 `Image_CarInfoBg` + 等级/经验条/攻击/生命。
- 坑：① `UImage` 的 `Brush.ImageSize` 默认 32×32，必须设成控件尺寸才铺满；② `Button` 的 `WidgetStyle.Normal/Hovered/Pressed.DrawAs` 默认 Box 会画白底，要设 0；③ `ProgressBar.WidgetStyle.BackgroundImage.DrawAs` 同样要设 0；④ `Button_Turret.RenderOpacity` 曾被设成 0 导致按钮整块不显示，排查要读运行时 `GetRenderOpacity()`。
- 要升级为通用组件的技能按钮：`Asset/UI/Common/Common_SkillButton`（类 `Common_SkillButton_C`）+ `Script/UI/Common/Common_SkillButton.lua`，接口 `UpdateInfo/SetName/AddClick/ClearClick/UpdateCD/UpdateRedDot/SetActive`，外部传 `szBgPath/szIconPath/szRingPath/szName/tbActiveColor/tbInactiveColor` 即可复用。MainUI 里 5 个实例是重建出来的（原资产改名把子控件类引用弄断，细节见 [[ugc-wbp-edit-via-mcp-widget-api]] 第 18 条）。**这个资产不要再移动/改名**，否则父 WBP 又会断引用。
- **2026-12-07 补：右侧第 6 个按钮（中间开火位）**。PSD 里 `开火` 组（bbox 1545,717–1718,886，173×169，圆圈里一颗子弹）就是「战车炮击」。已导出 `HUD_Fire`（`Asset/UIresources/MainHUD/HUD_Fire`，173×169，整张按钮美术，无图标/环）。MainUI 里新增 `SkillIcon_Fire`（Common_SkillButton_C，1545,717 173×169 ZOrder8）绑定战车炮击与 CD；原顶部小技能位 `SkillIcon_Skill` 改成占位，标签由「战车炮击」改为「技能」，点击弹「技能功能开发中」。右侧 6 个位置：Fire(1545,717 173×169)/Skill(1583,554 98×106)/Shield(1418,627)/Sweep(1359,803)/Boost(1734,624 111×112)/Absorb(1715,755 210×209)。
- **Common_SkillButton 模板默认外观**（2026-12-07）：`Image_Bg` 默认贴 `HUD_Skill1`、白字，环/图标 alpha 0 且折叠，CD/红点折叠，`Button_Skill` 四态 DrawAs=0。这样设计器里 6 个实例都显示成一个技能圆钮，不再是空白橙块；实例真实美术仍由 `MainUI.lua` 的 `SkillIconInfo` 在运行时 `UpdateInfo` 覆盖。`UpdateInfo` 给 szIconPath/szRingPath 时会先把对应 Image 颜色恢复白色，避免被模板的 alpha 0 吃掉。
- **2026-12-07 再改：名字标签做进组件**。用户要求「把组件本身做成参考图那样：暗色圆钮 + 技能名称在下面」。现在 `TextBlock_Name` 模板默认可见、文案 `技能名称`、字号 20 居中，槽位 anchors(0.5,1)、Alignment(0.5,0)、Offsets(0,-26,0,0)（该槽 `bAutoSize=True`，自动尺寸下位置 = 锚点 + Left/Top − Alignment×文本框尺寸，所以用 Alignment.x=0.5 实现水平居中、Top=-26 贴在按钮底沿）。MainUI 侧：`SkillIconInfo` 每项加 `szName`（吞噬/技能/加速/护盾/清扫，Fire 不传所以按钮内名字自动折叠），MainUI 自己的 5 个 `TextBlock_SkillName_*` 已设 Collapsed 防止重名。PIE 实测 6 个按钮文字位置正确。
- **2026-12-07 三改（已被用户否掉，别照做）**：曾把 `Common_SkillButton` 改成固定设计框 100×124、6 个槽位统一尺寸。30 分钟后用户指出"组件固定 100×124、其余六个按钮统一尺寸和原 PSD 尺寸不符"，要求按 PSD 原尺寸恢复各按钮尺寸、组件内部改成跟着帧拉伸。最终以 PSD 尺寸为准（开火 173×169、吞噬 210×209 等）。
- 坑：CD 遮罩 `Image_Cd` 用的是 `Build_Radar_CD_Inst` 雷达材质，模板里 alpha 设 0（否则设计器预览会画出一个扇形楔子），运行时由 `Common_SkillButton.lua` 的 `CdMaskColor={0,0,0,0.63}` 在 `UpdateCD` 里恢复，已用 doluastring 确认 alpha=0.63、vis=4。
- 踩坑：改完模板**必须重启 PIE 客户端**才生效；**MainUI 的设计器预览会一直缓存子组件旧样子**（`close_editor_for_asset` / `close_all_asset_editors` 都刷不掉，只有重启编辑器才行），组件自己的设计器页签关掉重开能刷新。运行时不受影响。

## 2026-12-08 椭圆 + 方块字（两个配置错误）
- **按钮压成竖椭圆**：技能按钮底图/环/图标/CD 四张图铺满组件、底部留 24px 名字条，锚点铺满时把 `Bottom` 写成 `-24`。锚点铺满时 `Bottom` 是往里收的距离，`-24` 等于往外多伸 24px，100×124 的按钮里圆图被画成 100×148。改成 `+24` 即为 100×100 正圆。
- **中文显示成方块**：`TextBlock_CarName` 的 `FontObject=None`，引擎没字体可用。项目中文统一 `/Game/UMG/Fonts/ZZGF`（字型名 `Font`，39 个界面在用），数字用 `AgencyFB_Bold`；车名/技能名都换 ZZGF，技能名字号 20→18。
- 组件最终仍按 PSD 尺寸、内部随帧拉伸。设计器缓存旧样子的问题依旧存在，改完重启 PIE/编辑器再看。

## 2026-12-11 / 12-14 美术又改了两版 PSD（12-14 那版未完成）
- 12-11 华哥优化新版主 UI，按要求重新绑定；改完把部分面板默认隐藏。
- 12-14 美术再次改 `Z_主界面.psd`，用户明确要求**按 PSD 图层细化**：按钮的层级组件、文字、图二那部分组件都要拆开；不能像图 3 那样把文字和 icon 合成一张图——"如果 PSD 里面也细分了那我们肯定也是需要的"。
- 12-14 这个细化任务被"整理记忆/优化 skill"打断，**没有做完**，下次接着做。
