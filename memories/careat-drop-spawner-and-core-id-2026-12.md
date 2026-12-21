---
name: careat-drop-spawner-and-core-id-2026-12
description: MonsterDrop 注销改 Stage_MonsterSpawner（StageID+PointID、`,`/`|` 分组）；V2 背包统一 ID 读 UGCObjectMapping；落地高度与真实击杀缺口；原生 HUD 隐藏；PlayerArchive.lua；掉落物模型/特效（挂 Pawn 才渲染、放大、券 Roll 90）
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

2026-12-18 起，CarEat 怪物掉落不再用 `MonsterDrop` 表（`UGCGameMode.lua` 里 `ListenMonsterKilled` 旧逻辑已注释注销），改由刷怪点表驱动。

**刷怪点掉落**
- `Stage_MonsterSpawner` 表挂在 `UGCmap.umap` 的刷怪点，每点按 `StageID + PointID`（`UGCGameState` 索引）取配置行。
- `Item_Type` 填物品 ID、`Item_Num` 填数量；`,` 分隔同组物品、`|` 分隔怪种组（normal / elite / boss 顺序），两列按位置配对。
- `MonsterSpawner.lua:80` 调 `ExpOrbDrop:ParseDropGroups(PointConfig.Item_Type, PointConfig.Item_Num)`。
- 坑：12-18 实查 6 个刷怪点全是 `StageID=1 PointID=1`，都读第一行；恢复或新增点时必须改 PointID（另见 [[careat-spawner-lost-in-map-overwrite]]）。改表要重开 PIE，派发必须服务端调。

**动力核对接到 V2 背包（统一 ID）**
- 官方规则：UGC 物品数字 ID 自动生成、不可手改；`1000` 是物品类型数不是 ID 区间。
- `UGCObjectMapping`（VirtualItem → ClassicItem 映射表）由官方维护；`CarLevelConfig.GetBackpackItemID` 懒读并缓存 `VirtualItemID` / `ClassicItemID` 作身份回退。旧硬编码 8312001 全错，对上 8310001（`AddItemV2` 拒 2001 的根因是 `Is not cell item type! ItemType:100`）。34/34 映射 PIE 验证。
- 动力核三档在 V2 背包对应 8310000 / 1 / 2；`CarLevelConfig` 读 UGCObjectMapping，不再写死 ID。

**掉落落地高度（12-19）**
- 掉落 mesh 贴地偏移 35 / 42；普通怪算地面要用 movement capsule（不是 damage hitbox），死亡时和每个散落点都做 ground trace。精英实测 drop Z -177.85 vs 102.15。
- 完整真实击杀流程验证未完成（热重载后 DS 刷怪错误）。

**原生 HUD**
- 左上角官方 HUD 闪动：`CustomSocketPanel_Consumable` 在 `ShootingUIPanel` 上；`MainUI:FindOfficialHiddenWidget` 找父容器设 opacity 0 并禁用。

**存档**
- 12-19 新增 `Script/Common/PlayerArchive.lua`（版本 VERSION=2），PROGRESS 存 `nCarLevel / nCarExp / tbCarCoreAttr / tbCarModelOwned / nCarEquippedModel / nForgeCount`。

相关 [[careat-exp-orb-drop-global-message]]、[[careat-spawner-dropitems]]、[[careat-core-official-mapping]]（rollout 记录见 `codex-rollout-2026-12-18T02-16-29-WObE-*`）。

---

## 附录：careat-drop-model-and-vfx

2026-12-10 把击杀掉落物从纯粒子升级成「静态网格 + 光束 + 拖尾」，全部在客户端本地表现，走原 `UGCPlayerController` 的抛物线/磁吸/吸收链路。

**资产**
- 动力核 `SM_PowerCore`（`/CarEat/Asset/PowerCore/`），抽奖券 `SM_TankIcon`（`/CarEat/Asset/TankIcon/`），都自带 MI 和 BaseColor/Normal。
- 特效在 `/CarEat/Asset/Particles/Main_Stage/`：`P_Drop_Light_Blue/Gold`（光束）、`P_Drop_Trail_Blue/Gold`（拖尾）。

**代码**
- `UGCPlayerController:CreateDropMesh / CreateDropFx / DestroyOrbVisuals`，配置在 `GlobalConfig` 的 `ExpOrb*/GachaMaterial*` 一段。
- 光束用 `SpawnEmitterAtLocation` 钉在掉落点；拖尾是 `DynamicCreateComponents` 建的 ParticleSystemComponent，挂到模型组件上跟着飞。

**关键坑**
1. **动态组件挂在 PlayerController 上不渲染**。同样的 `STExtraGameplayStatics.DynamicCreateComponents(PC, StaticMeshComponent)` 建出来组件 valid/visible/attached 都正常，但画面里什么都没有；换挂到本地 Pawn（CapsuleComponent）就出来了。掉落物模型/拖尾都必须挂 Pawn。
2. 模型按厘米导，尺寸很小：动力核约 13×13×22，券约 22×2×12。要放大（当前 8 倍），否则俯视角看不见。
3. 券是竖卡片（厚 Y 轴），俯视角要绕 X 轴 `Roll=90` 放平才能看到券面；只转 Yaw 会一直侧着。
4. 拖尾挂在放大过的模型下会被一起放大，挂上后要 `SetWorldScale3D(1,1,1)` 还原。
5. Lua 字符串引用的网格/粒子必须登记 `ReferenceAssetList.txt`，否则手机包丢资源。
6. **`K2_DestroyComponent` 必须把自己当参数传**：`Comp:K2_DestroyComponent(Comp)`。写成无参 `K2_DestroyComponent()` 不报错但不生效，动态创建的 StaticMeshComponent / ParticleSystemComponent 会一直留在场景里（`UE.IsValid` 和 `IsVisible` 都还是 true），表现就是掉落物吸到车上模型不消失。项目里 `BP_TransformCar.lua` / `UGCPlayerPawn.lua` 的销毁全是带参写法，可以对照。判断组件是否真销毁不能数 `ExpOrbs` 表（表空了自然为 0），要留组件引用单独查。
7. **吸收判定要用水平距离，不能用 3D 距离**。掉落物贴地（Z≈地面+60），Pawn 原点在车中心上方（实测 Z 差 200+），3D 判定下模型得飞到车体正上方才够 120 的阈值，中途整段是在车身里穿过去，玩家看着就是「吸到车了还不消失」。现在 `UpdateExpOrbs` 只算 X/Y 水平距离，磁吸也只推 X/Y 保持贴地飞，`ExpOrbPickupRange` 语义改成水平吸收半径（450，要覆盖车体半宽，皮卡半宽约 562）。

**验证**：PIE 用 `ue_pie doluastring` 直接调 `PC:ClientRPC_KillDropExpOrbs(x,y,z,"8310000:3,1001:3")` 造掉落；先把 `ExpOrbAbsorbEnabled=false` 让它们停在原地截图，验证完记得改回 true（否则不掉落吸收）。客户端组件不渲染这类问题用「造一个 `/Engine/BasicShapes/Cube` 组件」对照最快。

相关：[[careat-exp-orb-drop-global-message]]、[[ugc-pie-verification-pitfalls]]、[[ugc-drop-unified-pattern]]

---

## 附录：careat-spawner-dropitems

2026-12-10 按赤壁 `ParseFixedReward` 的路子，把 `Stage_MonsterSpawner` 的单物品掉落改成多物品。最初加过一列 `DropItems` 写 `ID,数量|ID,数量`，用户否掉，要求**直接用回原表两列**：

**表结构**：`Item_Type`（string，填物品ID，多个用 `|` 分隔）、`Item_Num`（string，填数量，同样 `|` 分隔，按位置和 Item_Type 一一对应）。例如 `Item_Type = 8310001|1001`、`Item_Num = 2|1`。原来的 int 和 int[] 类型已删除重建，`DropItems` 列已删。

**代码**：
- `ExpOrbDrop:ParseDropItems(szTypes, szNums)`：先按 `|` 拆两列（保留空段保证下标对齐），再按下标配对；数量没填按 1 算，同一物品写多次累加，ID 不是数字的段跳过。
- `MonsterSpawner.lua` 开局读 `PointConfig.Item_Type` / `PointConfig.Item_Num`，怪死时直接派发；旧的 `Item_Type × Item_Num[普通/精英/BOSS]` 兜底已删。

**坑**：
- `struct_add_variable` 的 `UGCStructVariableDescription` 里 `MetaDataKeyValues` 不能直接赋值（MCP 守卫拦截）；设好 `VarName` + `FriendlyName` 即可，`struct_add_variable` 会自动生成 DisplayName。
- **内部 VarName 必须带 `_序号_GUID` 后缀**（如 `Item_Type_30_1A2B...`）。只写 `Item_Type` 时 Lua 读表会截成 `Item`，`Item_Type` 和 `Item_Num` 撞成同一个 key、读出来是 nil。显示名走 `FriendlyName`，编辑器列头仍是 `Item_Type`/`Item_Num`。
- 字段名带下划线（`Item_Type`/`Item_Num`）在 Lua 里可以正常读，前提是内部名带 GUID 后缀。
- 改结构体/表后必须重开 PIE（DataTable 缓存）；表页签开着可能回写旧快照，改完确认 `data_table_as_json` 是新的再存。

**链路**：DS 上 `ExpOrbDrop:NotifyMonsterDie` → `ClientRPC_KillDropExpOrbs` → 客户端生成掉落。客户端直接调 `NotifyMonsterDie` 发不出 RPC（表现 orbs=0），验证要在 `ue_pie doluastring target=ds` 里触发。

相关：[[careat-drop-model-and-vfx]]、[[careat-exp-orb-drop-global-message]]、[[ugc-custom-datatable-creation]]
