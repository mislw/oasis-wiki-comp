---
name: careat-ui-input-and-responsive-2026-12
description: CarEat UI 与输入：入口隐藏/传送切换、教学缩 70%、红点联动、移动端 IsFocusable、摇杆 resize 漂移修复、抽奖入口坐标、复活相机、固定视角拖动锁未解
metadata:
  node_type: memory
  type: project
  modified: 2026-12-29T01:34:31.171Z
  originSessionId: da78616e-f46d-42cc-a4ce-15bbc707ee40
---

# CarEat UI 交互与移动端适配（2026-12-21~28）

**主界面入口与布局**
- 隐藏 6 个未开发入口；活动区占位修正；传送入口切换（12-21，Codex）。
- 抽取炮塔按钮坐标：`GlobalConfig.GachaLotteryButtonCenterX/Y` 1213/702 → 1402/728，兜底坐标同步改（12-28，Claude，未 PIE 验证）。
- 教学界面 `GameplayGuide` 整体缩到 70%（12-21）。
- 抽奖面板 5 个编辑器重存文件等合并冲突细节见 [[careat-progress-2026-12-29]]。

**红点联动**
- 炮塔入口按钮与炮塔面板红点同步：面板里的红点状态（可安装 `InstallAll_RedDot`、可合成 `Merge_RedDot` 等）汇总到主界面入口按钮；共享状态放 `TurretInventory` 的 UI 状态里，面板/入口都读同一份，不在两边各自算。

**移动端战斗按钮抢焦点（`IsFocusable`）**
- 现象：手机上点开火/吞噬按钮后，摇杆/按钮焦点被占，拖动方向失效或按钮卡住。
- 规则：`Button_Fire`、`Button_Absorb` 设 `IsFocusable=false`；主界面其余 18 个功能按钮保持 `IsFocusable=true`（要点击反馈的按钮不动）。
- 官方抽奖入口 `WBP_OpenLotteryButton` 里的 `WidgetTree.OpenLotteryButton` 仍为 true，没改。
- 坑：12-22 合并时 `MainUI.uasset` 二进制冲突取了远端，这两个 `IsFocusable=false` 被冲掉；Codex 12-22 已重做，但要确认编辑器保存并单独提交，避免再被合并覆盖。
- 检查不能只看 Set 返回：属性是 `IsFocusable`，读回控件属性确认，最后 `SaveAssets` 并看文件字节/mtime（见 [[ugc-ui-umg-and-lua-widgets]]）。

**摇杆 resize 漂移**
- 现象：编辑器/手机改分辨率或转屏后摇杆中心漂移、拖不到边。
- 修复：`UGCPlayerController` 监听 viewport 尺寸/DPI 变化，变化时 `SetJoyStickCenter(GetJoyStickCenter())` 重设中心；`EndPlay` 解绑清理，避免切关卡后旧委托还挂着。

**炮塔面板细节**
- `TurretPanelEmptyText` 空态提示改「选中炮塔以查看详情」（26 号白字，12-23）。
- 炮位显示 P1–P6，实际炮位 ID 左上为 1；一键安装按优先级填空位。
- 战斗冷却反馈 `MainUI:UpdateFireCD` 驱动 CD 动画（配合主炮音量 +4dB，见 [[careat-fx-audio-and-anim-fixes-2026-12]]）。

**相机**
- 复活时镜头拉近：`BP_TransformCar:InitCamera` 在 `carRespawnFX` 期间把 fade speed 调到 1000，避免复活瞬间镜头拖沓。
- **未解决**：固定视角→自由视角切换时拖动锁冲突（切过去后拖动锁没释放/没接管）。自由相机本体见 [[careat-camera]]。

相关：[[careat-mainui-and-turretpanel-2026-12]]、[[careat-ui-guide-shop-2026-12]]、[[careat-skin-and-vehicle-panel-2026-12]]
