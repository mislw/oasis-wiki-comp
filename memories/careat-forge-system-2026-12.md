---
name: careat-forge-system-2026-12
description: 12-18：Car_Forge 表 40 值 + Struct_CarForge、ForgeConfig.Gain 封顶（0 阶 10000/1 阶 50000）、普通重置 vs 无损熔铸、材料 1020 未上架、编辑器表缓存坑
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

2026-12-18 落地的熔铸（把已养的属性折成增益再重铸）系统：

**配置**
- `Car_Forge` 表 + `Struct_CarForge`（`Asset/Data/Table/Car/`），行字段 `ForgeCount(0 起连续) / HP / Atk / Eat / Damage / NeedAttack / CostID / CostNum / RewardID / RewardNum`，40 个值由 Lua 硬编码迁进表；用户明确要求走编辑器 DataTable + 配置表，不留在 Lua 硬编码。加行必须传 typed RowStruct 实例，软路径字段要 native 结构。
- `Script/GameConfigs/ForgeConfig.lua`：`C.Get(count)` 读表；`C.Gain(count, key, owned, gain)` 对 Attack / HealthMax 按 `cfg.Atk` / `cfg.HP` 封顶。0 阶 Atk 封顶 10000、1 阶 50000。
- `AddCarAttr` 走 `ForgeConfig.Get(self.nForgeCount)` + `ForgeConfig.Gain(...)`，持久属性（攻击/血量）受熔铸档封顶；`UGCPlayerController.EnsureCarAttrInit` 每局从空表重放加成。

**玩法口径（PIE 实测通过）**
- 普通重置与无损熔铸两种：无损熔铸保留攻击/HP、消耗 2 个金属、奖 200 零件；重启 PIE 后 DS/客户端 40 值一致。
- 熔铸材料物品 1020 已在 UGCObject 注册，但未上架商店（只能 GM/脚本发）。

**坑**
- 运行中 PIE 缓存的 DataTable 是旧内存：改表要 save → 回读 → 重开 PIE。
- 编辑器 Python：`asset.package_is_dirty()` 报 `uobject is not an UPackage`，改 `asset.get_outer().package_is_dirty()`；编辑器 Python 入口是 `import unreal_engine as ue`；`data_table_modify_row`。
- 熔铸 UI 参照 `Z_主界面.psd` 切片；修了 143 个缺失缩略图、4 个增幅器图标行 `IconTexture`/`BigIconTexture` 用 native editor save 落盘。
- 动画联动：`DrawAttack` 在 `ForgeConfig.Gain` 返回 0（0 阶封顶后增量为 0）直接 return，不播数字动画——见 [[careat-absorb-fx-and-upgrade-anim-2026-12]]。

相关 [[careat-globalconfig-naming]]、[[careat-attribute-library]]、[[careat-car-model-upgrade-2026-12]]。
