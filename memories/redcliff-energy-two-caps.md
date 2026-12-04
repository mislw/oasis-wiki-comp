---
name: redcliff-energy-two-caps
description: 体力双上限：LimitPlayerEnergy=9999 存量/领取上限，RecoverEnergyLimit=100 日常恢复上限；恢复只在低于 100 时进行
metadata:
  node_type: memory
  type: project
  originSessionId: 4db8add7-77a0-4a3c-a3b1-ac73c828e7ee
  modified: 2026-10-30T02:31:54.322Z
---

GlobalConfig.lua 里体力拆成两个上限（2026-10-30 罗确认口径后实现）：

- `LimitPlayerEnergy = 9999`：存量上限。粮仓领取/购买把体力提到这里，超出部分删除（领取前客户端弹确认框）。
- `RecoverEnergyLimit = 100`：日常自然恢复上限。体力低于 100 时按 `RecoverEnergyInterval/PerTime` 恢复；领取/购买使其超过 100 后停止恢复。
- 主界面体力显示是 **当前体力/RecoverEnergyLimit**（罗 2026-10-30 确认口径）：如 `100/100`、`1600/100`、`9999/100`。左边当前值可超右边（上限 9999），看起来"大于上限"是正常的，别当 bug 修。
- 消费点：`UGCPlayerPawn` 恢复 tick 只用 `RecoverEnergyLimit`；`UGCPlayerController:GetBarnEnergy` 用 `LimitPlayerEnergy` 截断；`ServerRPC_RequestBuyEnergy` 增加体力按 `LimitPlayerEnergy` clamp。
- 历史：10-20 我们做过"显示 当前/9999 + 超上限领取确认"（oasis 项目缓存有记录），之后 Fusijie 的 3863d55e9「体力恢复上限调整」把唯一常量 9999 改回 100，导致 100 就是唯一上限（恢复也涨到 100 就停、领取也被截到 100）。2026-10-30 按罗说明拆成双上限。
- PIE 已验证：99→100 自然恢复且到 100 停止；100+1500（30 堆）领取=1600 正常；9990+50 领取截断为 +9=9999；主界面显示依次为 1600/100、9999/100。
- 2026-10-30 已提交 69ebff305。
- 粮仓"超出上限将删除"确认框只在领取后体力会超过 `LimitPlayerEnergy`（9999）时才弹：体力 9999 + 1 堆点击领取会弹框并拦截领取（DS 无领取记录）；体力 100 + 1 堆不弹框，直接 +50 → 150（2026-10-30 PIE 验证，日志有 `UGCUIManager:ShowMessageBox` 与领取记录佐证）。
- 注意 `UGCPlayerController:GainEnergy` 是死代码（引用未定义的 `EnergyGenerateIntervalTime`，无调用方），不要当恢复逻辑参考。

相关 [[redcliff-reddot-spec-2026-10]]、[[redcliff-gm-system]]。
