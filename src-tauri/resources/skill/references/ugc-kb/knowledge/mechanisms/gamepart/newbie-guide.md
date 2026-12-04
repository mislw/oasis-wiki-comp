---
source_type: methodology
module: ugc-gameplay/mechanism
title: GamePart 用法：NewbieGuide（新手引导）
---

# GamePart：NewbieGuide（新手引导）

> 目录：`UGCGame/GamePart/NewbieGuide/`——注册表形态待确认（可能随模板启用）。
> 需求词：新手引导 / 引导步骤流。

## 用法（源码 NewbieGuideAPI.lua 全读升级：占位→有完整 API）

**统一访问入口**（Client 自动用本地玩家 / DS 传 playerKey），Registry 模式（playerKey → {GuideManager, BP_UGCNewbieGuideComponent}）：

```lua
local NewbieGuideAPI = require("ugc.UGCGame.GamePart.NewbieGuide.NewbieGuideAPI")

-- ① 注册引导（id 唯一 + onActivate 激活回调）
NewbieGuideAPI.RegisterGuide({ id = "guide_001", onActivate = function(entry) ShowUI() end })

-- ② 触发 / 完成
NewbieGuideAPI.TriggerGuide("guide_001")          -- Client
NewbieGuideAPI.TriggerGuide("guide_001", nil, playerKey)  -- DS 指定玩家
NewbieGuideAPI.CompleteCurrentGuide(playerKey)       -- 完成当前引导

-- ③ 遍历全员广播
for _, key in ipairs(NewbieGuideAPI.GetAllPlayerKeys()) do
  NewbieGuideAPI.TriggerGuide("guide_broadcast", nil, key)
end

-- 配置常量导出：TriggerMode / State / RunMode（GuideConfig）
```

**目录六件**：NewbieGuideAPI（统一入口+Registry）/ GuideManager（每玩家实例）/ GuideConfig（配置常量）/ GuideEntry（条目）/ GuideRegistration（注册）/ BP_UGCNewbieGuideComponent（Actor 组件）。

**UI 侧**：`UITemplate/NewbieGuide/`（ui 域 `ui-template-engine.md`）。

## 关联

- `promise-future.md`：引导流程中的异步等待可组合
