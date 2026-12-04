---
name: ugc-pie-es31-mobile-repro
description: 用 PIE 客户端配置 WindowsNoEditor_ES31 复现移动端渲染/材质问题（D3D 断言、材质编译失败），但只是模拟，结论仍需真机确认
metadata:
  node_type: memory
  type: project
  modified: 2026-11-17T01:50:17.576Z
  originSessionId: 4c10aa8c-0822-4222-b388-6487505c5c9b
---

PIE 起局时把客户端配置选成 **`WindowsNoEditor_ES31`**（RemoteDS + 若干客户端，用编辑器自带的 PIE 接口），就能走和平精英移动端的渲染路径，复现只在手机上出现的问题：

- 2026-11-16 StealItemV2 验证 1023/1024 异兽恢复直刷后，用这套配置跑到两只自然刷新，客户端无 D3D 断言、无崩溃（真机上曾因旧模型触发移动端预览断言）。
- CarEat 车痕材质编译失败（`... for platform PCD3D_ES31`）也只在 ES31 下暴露，默认客户端看不到（见 [[careat-cartrail-particle-es31]]）。

**注意**：这是 Windows 上的 ES31 模拟，不是真机；对"移动端断言/材质"下最终结论仍建议测试真机确认一次。日志里自然刷新要等品质轮次，可以挂后台监听关键字（如 `SpawnItem ItemID`）再回看客户端是否报错。

相关 [[ugc-pie-verification-pitfalls]]、[[ugc-mobile-log-decrypt]]。
