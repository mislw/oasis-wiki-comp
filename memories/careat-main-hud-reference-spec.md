---
name: careat-main-hud-reference-spec
description: CarEat 主界面规格（摇杆+技能钮+经验条）；HUD 已实现，经验球掉落/吸取也已落地（ExpOrbDrop）
metadata:
  node_type: memory
  type: project
  originSessionId: c4b8e9c2-61f1-40f9-b407-ffde5cea4de0
  modified: 2026-11-24T00:47:43.329Z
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
