---
name: careat-monster-healthbar
description: CarEat 怪物头顶血条迁自赤壁 HPBar_Small，资产/Lua/绑定/蓝图挂载方式与客户端 API 坑
metadata:
  node_type: memory
  type: project
  originSessionId: d2410332-b300-457d-b3d2-872bcf9681b5
  modified: 2026-11-24T07:11:56.116Z
---

2026-11-24 把 CarEat 怪物血条从引擎默认样式换成赤壁的 HPBar_Small。

- 资产：`CarEat/Asset/Blueprint/Prefabs/UI/HealthBar/HPBar_Small.uasset`，从 RedCliff 同名文件跨项目复制。它只依赖 `/Game/UGC/UITemplate/Asset/030_HealthBar/*` 官方模板，没有别的 RedCliff 资产，所以同路径复制后加载正常（无需 dup/重建）。
- Lua：`Script/Blueprint/Prefabs/UI/HealthBar/HPBar_Small.lua`，已在 `UGCLuaBindFiles.txt` 的 [LuaFiles] 注册。
- 挂载：4 个怪物蓝图 CDO 的 `HealthBarWidgetClass` = `HPBar_Small_C`（MonsterBase、Monster/BP_TestMonster、Monsters/BP_TestMonster、BP_Monster_Car）。改法：`bp.get_property('GeneratedClass').get_cdo().set_property(...)` 后 `bp.save_package()`。
- 坑：`UGCPersistEffectSystem.GetPersistBaseComponentByContent` 只在服务器可用，血条在客户端创建，原代码每只怪都刷一条 API 环境警告；CarEat 没有持久 buff，已把 PreConstruct 里的绑定整段删掉，Destruct 的 GMP.Unbind 加了判空。
- 显示规则照搬赤壁：初始隐藏，怪物受伤后弹出，`ResetHealthBarHideTimer` 是 500 秒（赤壁原值，等于常驻）。
- 未迁：HPBar_Elite / HPBar_Boss / HPBar_Building 变体。

相关：[[careat-carcannon-autotarget-damage]]、[[ugc-asset-operations]]
