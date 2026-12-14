---
name: ugc-audio-import-flow
description: 编辑器导入 wav 音效的固定流程与三个坑（下划线文件名、强制落 WwiseEvent、选项框只能真鼠标点）
metadata:
  node_type: memory
  type: reference
  originSessionId: dd6758e0-99bc-457c-9c04-0166f45b6531
  modified: 2026-12-14T01:49:00.222Z
---

导入 wav 到 UGC 工程（2026-12-11 CarEat 炮弹音效实测）走 `ue.import_asset(绝对路径, 目标目录)`，生成的是 **AkEventObject**（Wwise 事件），同时自动产出 `Asset/WwiseAudio/<平台>/<名>.bnk` + `.wem`。

三个坑：

1. **文件名不能带下划线**，会弹「文件名有不规范字符:_」直接失败。用 `CannonFireSFX.wav` 这种纯字母名。
2. **目标目录参数会被忽略**，资产固定落在 `<工程>/Asset/WwiseEvent/<名>`（目录不存在也会自动建）。要放别的目录得导入成功后再 `UGCAskQAssetToolset.Move` 过去，并 `save_package()`。
3. **导入必定弹「Audio导入选项」框**（2D / 3D / 背景音乐 / 路径 / 导入 / 取消），选择框是 UMG 弹窗，alert 桥看不到，`alert_resolve` 不可用。GUI 专属能力（wiki 明确写了音频导入不硬编 API）。MCP 调用会一直卡住直到框被点掉；办法是并行跑一个 PowerShell：`EnumWindows` 找标题 `Audio导入选项` → `SetForegroundWindow` → DPI-aware 的 `SetCursorPos`+`mouse_event` 点「导入」（按钮在客户区约 150,278，窗口位置每次不同要实时 GetWindowRect）。点「取消」或发 `WM_CLOSE` 也能解卡。

导入后把路径写进 `ReferenceAssetList.txt`，否则打包后 Lua `UE.LoadObject` 加载不到（见 [[careat-car-anim-reference-asset-list]]）。播放接口见 [[oasis-wiki-maintenance]] 里的 audio 机制文档：3D 才支持定点播放，BGM 走 `PlaySoundWithLoop`。

## 2026-12-14 炮弹音效：导进去的不是给的文件（当前仍是错的）
- 用户给的是 `CannonFire_SFX.wav`（2.6s、499KB），工程里 `Asset/WwiseSoundWave/CannonFireSFX.wav` 却是 1.475s、283KB，两个 PCM 前 1.475s 相关系数 0.0003 —— 是**另一个完全不同的音频**，不是截断。所以游戏里听起来不一样。
- 重新导入后助手核实过 499,240 字节 / 2.6s，但**没有落进提交**：`153474dfb5` 提交里这个 wav 是 283,236→283,270 字节。现在工作区文件仍是 1.475s / 283,270 字节。用户随后说"没有发射的音效了现在"，会话中断，问题未收尾。
- 结论：**导入后必须核对文件字节数/时长（及 PCM 相关系数）再绑定**，并且提交前用 `git show <commit>:<path>` 确认进库的是正确版本。事件 ID `1879683971` 不变，重新导入覆盖 wav 后不用重绑 `Skill_CarCannon`。
- 要修：把 2.6s 源文件复制到工程外、去下划线改 `CannonFireSFX.wav`，重新走导入覆盖现有资产，核对 499,240 字节后再让用户提交。音效挂在 `Skill_CarCannon` 的 `PESkillTask_PlaySound` 上，不是炮弹蓝图。
