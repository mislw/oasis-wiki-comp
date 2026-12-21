---
name: careat-mainui-and-turretpanel-2026-12
description: 主界面 PSD 对照（新版 WBP 拆文字/图标，吞噬图标、车卡车型图仍烘图）；炮塔面板 ReuseList2/WidgetSwitcher、展示台 SceneColor 曝光+待机动画+等级挂件、攻击角度图、待办展示台同步当前车型
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：careat-mainui-wbp-psd-alignment

2026-12-14 用 psd-tools 解析美术给的 `Z_主界面.psd`（1920×1080，在微信文件夹里），和华哥 ce39d32876 的 MainUI WBP 逐组对照：顶部 10 个入口、左列战车/炮塔/武装、右上副本/爬塔/传送、技能按钮、车信息卡、掉落倍率的文字和图标都已经是独立控件（TextBlock / Image / Button 样式底图分开）。残留：吞噬按钮图标烘在样式贴图 `Main_Btn_Devour` 里；车卡车型图和 `Main_Img_ChariotDetail_BG` 合成一张；PSD 升阶车型名带「」而 WBP 没带。用户 2026-12-14 决定这几处暂时不拆。

**Why:** 下次再听到「UI 文字和图标混在一起」时，先区分是旧版资产还是新版，不要重复拆已经拆好的控件。

**How to apply:** 改主界面前先跑一遍控件树 dump（ue.load_object(UGCWidgetBlueprint, path) + Slots/Content），以编辑器实查为准；只有吞噬图标和车卡图需要走「导 PSD 图层→导贴图→改 WBP」。相关：[[careat-main-hud-reference-spec]]、[[careat-car-model-config]]

---

## 附录：careat-turretpanel-art-rebind-2026-12

2026-12-14 把美术改版后的 TurretPanel WBP 重新绑到 `Script/UI/TurretPanel/TurretPanel.lua`，玩法规则没动，只换控件映射。

**新控件结构**（替换旧的静态 5 卡）：
- `ReuseList2`（ItemClass=Turret_Item_C，模板 `/Game/UMG/UI_BP/Rank/ReuseList2`）：`OnAfterNewItem:Add(handler, self)` + `Reload(#CardTypes)`，回调 Index 从 0 开始；`Add(handler, nil)` 会报 CacheDelegateParam Param is nil 且回调 w=nil。
- `Turret_Item` 里可用 `Image_ItemIcon` / `TextBlock_Count` / `Image_Selected_Light` / `Button_Select`；`Image_Frame_BG` 是 CustomImage。
- 槽位 `Image_SlotTurret_1..6` 现在是 `UUserWidget`（Turret_Item_C 模板），不是 UImage，没有 SetBrushFromTexture。
- 页签 `Button_Tab_Platform_Normal` / `Button_Tab_Core_Normal` + `WidgetSwitcher_Icon_1/2`：0=选中样式，1=普通样式。
- 详情数值控件 `TextBlock_Attack` 在 WBP 里没勾 Is Variable，但 `GetWidgetFromName("TextBlock_8")` 能拿到（Lua 兜底写法已验证）；标签是静态 `TextBlock_7/6`，数值只写数字。

**展示台画面（2026-12-14 结论）**：
- 用 `CaptureSource=2 (FinalColorLDR)` 时所有材质（连 /Engine/DefaultMaterial）都渲染成纯白，Raw RT 是整块白色 —— 不是材质问题，是 LDR 捕获路径。
- 改 `CaptureSource=0 (SceneColorHDR)` + `AutoExposureBias=-1.5`（PostProcessSettings 要整个结构体赋回）后车壳恢复正常，纹理可见，和局内观感接近（车本身就是浅灰白）。
- 车壳材质 Q_Pk 父材质是 `M_UGC_Default_Emissive`，自发光为主：KeyLight 强度 0/250/800/1500 截图无差别，别指望靠打光改亮度。
- 以上参数写在 `TurretPanel:ApplyShowcaseLook` 里，每次开面板生成展示台时生效，没改 BP_TurretShowcase 资产。

**待机动画**：车壳必须播 `Q_Pk_Anim` 才是组装好的车形；播完 `PlayAnimation(Anim, true)` 后 `CarMesh:GetAnimInstance():SetPlayRate(0)` 冻结在首帧就是待机（局内停车时同样速率 0）。改完要 reloadlua + CloseUI/OpenUI 重开面板才生效。

**右下角攻击角度预览（2026-12-14 加，12-15 改映射）**：`Image_Angle_1..6` 是六个 60° 扇形，图上位置 1 左上、2 右上、3 左中、4 右中、5 左下、6 右下。`TurretPanel:RefreshAnglePreview` 里用 `AngleSlotByIndex = {[1]=6,[2]=5,[3]=4,[4]=3,[5]=2,[6]=1}` 把扇形号换成炮位号（按位置和左侧格子对齐：左上格子=车头左=6号炮位=1号扇形）。六个扇形常驻当底环，透明度压到 0.3；当前选中炮位（`PanelState.nSelectSlot`）且该炮位装了炮塔（`GetPlatformTurretTier > 0`）时对应扇形设 1.0。选中炮位装的是射界 360° 的炮塔（火箭塔 Type=4，`TurretConfig.Get(type).fArc >= 360`）时六个扇形全部点亮，不管其它炮位空不空（`bFullAngle or (nTier > 0 and nSlot == nSelectSlot)`，别把 `nTier > 0` 套在 bFullAngle 外面，否则只有装了塔的格子亮——这是 12-15 修过的 bug）。挂在 `RefreshSlotIcons` 末尾（Tick 每 0.3s 刷）和 `SelectSlot` 里。左侧格子是列优先命名：左列上到下 `Button_Slot_1/2/3`→炮位 6/4/2，右列 `Button_Slot_4/5/6`→炮位 5/3/1。

**展示台等级挂件（12-15 加）**：`RefreshShowcaseParts` / `CreateShowcasePart` 按客户端 `PC.nCarLevel` 取 `CarLevelConfig.GetUnlockedParts(nLevel)`，用 `STExtraGameplayStatics.DynamicCreateComponents(展示台Actor, StaticMeshComponent)` 建组件挂到展示台 CarMesh 骨骼，挂法照搬 `UGCPlayerPawn:CreateCarPart`（`CarModelConfig.PartMounts` 的骨骼/Offset/Rotation/Scale）。SceneCapture 的 `ShowOnlyActors={Actor}` 能渲染后加的动态组件，不用重设；Tick 0.3s 里刷，等级变了自动重挂，DestroyShowcase 清 Parts。实测 L1=空、L10=1 个（B_hang:pj_q17）、L108=5 个，位置和局内一致。验证等级可用 DS 上 `require("Script.utils.GM"):S_SetCarLevel("10", PC)`。

**展示台车顶主炮（2026-12-15 加）**：`RefreshShowcaseMainTurret` 按 `CarModelConfig.MainTurret`（Q_pao 挂 A_hang）在展示台 Actor 上建 StaticMeshComponent，挂法照搬 `UGCPlayerPawn:BuildMainTurret`；局内开局就有，展示台现在也一致。

**展示台车型待办（2026-12-15 记）**：展示台 `ApplyShowcaseCar` 固定用 `CarModelConfig.DEFAULT_ID`（1 阶皮卡），升阶后局内会换成 Model 2（缩小版）而展示台不跟着换。用户拍了板：先记着，等后续新车型做出来再一起把展示台同步成按当前阶/当前车型取模型和动画（同时检查挂件 `RefreshShowcaseParts` 的 PartsCar 缓存要在换车壳时失效）。

**面板拖拽**：`Image_Showcase` 必须 `SetVisibility(4)`（SelfHitTestInvisible）否则吞掉 `Button_ShowcaseDrag` 的点击；面板打开期间 `PC:SetIgnoreLookInput(true)` 屏蔽主视角滑屏，Destruct 里按 `CarCamera.IsTopDown` 恢复。

相关：[[careat-turret-showcase-scenecapture]]、[[ugc-pie-verification-pitfalls]]
