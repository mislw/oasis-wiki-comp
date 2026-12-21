---
name: stealitemv2-spirit-content
description: 刷新权重、模型材质映射与动画、异变物品行/离线收益缺口、离线倍率口径（nBrainCoinMultiple）、GM 指定刷新灵兽
metadata:
  node_type: memory
  type: project
  originSessionId: 98c3d254-81a1-4313-a80e-5a4faa72cf85
  modified: 2026-12-21T00:48:20.000Z
---

## 附录：stealitemv2-spirit-refresh-weights

2026-11-26 给灵俑池和品质 1 刷新池加「指定物品固定概率」，表一格没动，全在 Lua。

**配置（`GlobalConfig.lua`）**：
```lua
BrainRefreshItemFixedProbability = { [1001] = 0.12 }         -- 红冠鸡，品质1刷新池
SpiritDollItemFixedProbability = { [1006] = 0.30 }           -- 石纹鹿，凡兽灵俑池
SpiritDollItemFixedProbability_Buy = { [1006] = 0.60 }       -- 买幸运加成后
```
策划要调只改这三行。

**实现**：
- `BrainItemManager.lua` 的 `ApplyFixedPoolProbability`（约 :487）：池子建完后重算权重——配了的取绝对值，剩下 5 只按原比例分剩余份额。
- `Action_GameStart.lua` 的 `ExpandFixedProbabilityConfig`（约 :27）：装配刷新队列时，有独立概率的品质池按百分点展开成权重队列（品质 1 从 5 项变 100 项：12 个 1001 + 22×4），没配的品质保持原来的均匀抽。

**结果**：凡兽灵俑普通 30 / 31.5 / 17.5 / 10.5 / 7 / 3.5；买后 60 / 15.25 / 10.25 / 6.75 / 4.5 / 3.25。PIE 2 万次抽样偏差都在 0.5 个百分点内；对局日志 `FillRefreshArray 1` 队列正好 100 项。

**口径待确认**：红冠鸡 12% 是按「现状 20% 砍 40%」算的；如果策划说的是相对表里 0.45 砍 40%（落 27%），把配置改成 0.27 即可。

**副作用**：品质 1 一轮 100 次刷新才重填，同一只可能连刷甚至背靠背，原来 5 只绝不重样；其他品质、其他 7 阶灵俑不受影响。

相关 [[stealitemv2-project-context]]、[[qiling-coop-guard-tuning-2026-10]]。

---

## 附录：ugc-stealitemv2-spirit-model-audit

2026-10-23 按腾讯文档《灵兽数值》校正 StealItemV2 灵兽外观，提交 `b7c93952f`（9 个文件，已推送 origin/master）：

- 1018 绿昆虫：`ClassPath` → `BP_Spirit_GreenInsect`（网格 `SK_UGC_Green_Insect`，与 1009 共用）。
- 1023 异兽机器：`SK_Robot`，缩放 0.9，清熔岩犬动画。
- 1024 异兽鸡：`GZChicken_01_SK`，缩放 2.0，GZChicken idle。
- 1053 天命呆：`SK_Pet_Daidai`，缩放 2.5，清龙动画。
- 1035 鸡哥：`SK_Disuse_Jige`（“鸡哥模型3”，墨镜+皮具），替换 `GZChicken_03_SK`。
- 1047 小年兽：材质 → `M_YearBeast_body_E / head_E / hair_E`（蓝灰）。
- 1029 后排刺客：用户 2026-11-17 明确"1029 是对的，我们不管"，现用 `SK_UGC_CK` 就是对的，文档配图的金色犀牛不作数，此待定项关闭。
- 未解决：1051 玄武缺龟壳组件，用户决定暂不处理，BP/Lua 已还原 HEAD。完整方案是低模身体 `CH_Tortoise_SK_Low` + 龟壳 `CH_Tortoise_sk_shell_Low`（**是 StaticMesh 不是骨骼网格**，参考 `/Game/Arts_Timeliness/CG011_Version_MythicalCreatures/Arts_Blueprint/shrineblueprint/XuanWu/XuanWuBeast`，偏移约 (-0.836,1.125,-0.073)、Roll≈-1.819、Yaw=-90、缩放≈0.00079197、NoCollision）。1051 的 SpiritMesh 是骨骼网格组件，补壳要单独加 StaticMeshComponent，这大概率是上次"改了没效果"的原因。
- 1047/1054 内嵌缩略图曾互换；刷新缩略图用编辑器重存/右键刷新，不要用 MCP 重存（会清空内嵌缩略图）。

**直刷池禁用已清理（2026-11-16）**：`GlobalConfig.lua` 的 `BrainRemovedFromRefreshArrayProbability` 里 `[1023]=100`、`[1024]=100` 是 2026-09-10 `a6a5c907a` 因旧模型（熔岩犬/战犬）在移动端触发 D3D 断言而临时加的，换模型后一直没删，等于这两只永远刷不出来。2026-11-16 删掉两行并提交 `ec243478e`；用 PIE（RemoteDS + 客户端配置 `WindowsNoEditor_ES31`）跑到两只自然刷新，客户端无 D3D 断言、无渲染报错（见 [[ugc-pie-es31-mobile-repro]]）。1024 通过道具 1121 的奖励入口本来就不受影响；`RedJade/Yi` 下旧蓝图没有表引用，不用管。

**动画补配（2026-11-17）**：换模型时 1023/1024/1053 的 Lua 动画路径被清空，导致商道移动没有动作。已补：1023 → `UGC_Robot_Idle` / `UGC_Robot_walk_Forward`；1024 移动 → `Pet_Kuizai_23CJ_Disuse_Run_F`（大厅动画只配待机）；1053 → `Pet_Daidai_InGame_BaseIdle` / `Pet_Daidai_InGame_Run`。所有光子鸡（盔仔/呆仔/鸡哥等）共用 `GZChicken_SK`，跨皮肤动画可直接复用。全量核对 55 个 `Spirit/*` 蓝图：Lua 动画路径与网格骨架全部一致；`Item/QingHua|RedJade` 下的 1023/1024 蓝图无表引用，不用管。动画由 Lua 每帧 `UpdateBrainAnimation` 驱动，蓝图本身不挂 AnimBP。

**1051 玄武→青龙（2026-11-17，未提交）**：用户决定整只换掉。网格 `CH_Tortoise_SK` → `CH_Dragon_SK`（缩放 `0.0006335759535431862`、Yaw -90 沿用），`Table_BrainItem` 的 `Name` 改「青龙」，Lua 待机 `Dragon_Activate_Territory`、移动 `Dragon_Activate_Temple`（两条已加进 `ReferenceAssetList.txt`）。图标新做 `ItemIcon_AzureDragon` / `ItemIcon_AzureDragon_Silhouette`（Agnes 参考图生图→抠白底→256×256、LODGroup 手动改 16(UI)），表里 `Icon`/`IconPath_Cut` 已指过去；旧的 `ItemIcon_BlackTortoise*` 现在无引用但没删。改表对象引用字段 `data_table_modify_row` 要传 Texture2D 对象，传路径字符串会报 `unable to set field`。

**1050 朱雀贴地修复（2026-11-17，未提交）**：朱雀模型本体压在原点高度上，商道上像贴地滑行。`BP_Spirit_1050` 的 `SpiritMesh` 相对 Z 0→100（后按用户要求降到 50）、缩放 `0.0005616324`→`0.0011232649`（用户要求 ×2），头顶 `CustomWidget` Z 200→300（随模型降为 250）保持原间距；PIE 实测已悬浮离地，尺寸翻倍。**同日待机/移动动画都换成 `Rosefinch_Idle_Relax`（朱雀休闲待机）**，原来是 `Rosefinch_Idle` + `Rosefinch_Fly1`；`ReferenceAssetList.txt` 已加该动画行。**注意**：商道上灵兽一直 `bCanMove=true`，`UpdateBrainAnimation` 只按 `bCanMove` 选 `szMoveAnimationPath`，所以只改待机路径是看不出变化的，必须连移动路径一起改。查引擎侧 /Game 资源用 `ue.search_game_assets("朱雀")`，返回 `path` 是真路径、`display_path` 是内容浏览器里的中文映射路径（`/Game/角色资源/四象/朱雀/...`），别拿 display_path 去 load。**经验**：`ue_py` 里 FVector 用 `from unreal_engine import FVector; FVector(x,y,z)` 构造，传 tuple/dict 给 `set_property` 会报 `unable to set property`；组件模板改完要 `ue.compile_blueprint(bp)` 再 `save_package`，远端 DS 用的是 PIE 启动时上传的副本，必须重启 PIE 才能看到蓝图改动。

**1021 蝙蝠抬高（2026-11-17，未提交）**：`BP_Spirit_1021`（蝙蝠，玄兽档）摆进房子金台子时半埋进台面。`SpiritMesh` 相对 Z 30→114、`CustomWidget` 200→284。数值不是拍的：客户端 `a:GetActorBounds(false)` 量到模型包围盒底部比 actor 原点低 83.8（sphere 碰撞盒底部 3070，比模型高，说明最低点确实是网格），按差值抬到贴合。**坑**：`GetActorBounds` 结果在组件移动后不会立即刷新（把 Z 设成 500 再量底部仍是旧值），要量只能用刚 spawn 的新 actor；`comp:K2_GetComponentBounds` / `GetLocalBounds` 在 Lua 里都不存在；`K2_GetRelativeLocation` 也没有，取世界位置用 `K2_GetComponentLocation`。

**PIE 刷测试灵兽（2026-11-17）**：在 DS 用 `SpawnActor` 刷灵兽时出生点给 `Vector.New(0,0,0)` 即可，首帧会被路线初始化挪到货架起点；**不要给 Y>30000 的出生点**（想走"路线2"），该图路线2 没有数据，物件会卡在 `(0,35000,0)` 不动、离客户端太远也不复制。同一条路线刷多只会完全重叠，想让它们分开就刷完把其中一只 `bCanMove=false` 冻住（冻结同时会切回待机动画）。

**Why:** 模型/材质映射是逐个资产比对出来的，重建成本高；两点未解决项容易被误认为已完成。

**How to apply:** 改灵兽外观前先核对本记忆与当前 `Table_BrainItem`；提到 1029/1051 时必须说明仍在待定/放弃状态。详细版见项目缓存 `features/20261026-004127-按数值文档校正灵兽模型与材质.md`（[[oasis-context-locations]]）。

---

## 附录：stealitemv2-mutation-offline-gaps

2026-11-02 审计确认的两处「文档要求 vs 代码现状」缺口，均未改动、待拍板：

- **异变（彩绘×2 / 青花×3 / 赤玉×4）**：在线数值文档定义 56 只灵兽均可异变（含 8 只共护限定），功能拆分也把它列为灰度版本「已完成」。但表里没有 1101–1356 三段异变物品行；三条产出链路中启灵 7% 概率会静默失败、直接刷新和共护协助退回原物品（异变被吞）；UI 的异变前缀与标识永远不触发。10-23 审计只比对了概率数值，漏了物品行缺失。两条落地路线：补 56×3 条异变行（改动小），或改 MutationType 倍率模型（涉及产出/存放/偷取/离线/UI/出售，工作量大），需先和黄哥/策划定口径。见 [[stealitemv2-project-context]]。
- **离线收益**：2026-11-28 起已重做为 `SettleExitCoins`（品质系数八档 + 8 小时上限 + 倍率商品），老 `GetExitCoins` 不再走。倍率口径见 [[stealitemv2-offline-income-multiplier]]。

**Why:** 这两块都容易被误认为「已对齐」（异变概率对过、离线收益没人报 bug），但实际未生效或公式不对，排期时应单独列项。
**How to apply:** 异变先找策划/黄定「补物品行」还是「MutationType」；离线收益先定用哪套系数（倾向文档「离线收益」页），再改 `GetExitCoins` 与 `PlayerMaxExitTime/PlayerClearExitTime/PlayerExitMulti`。相关移速/共护口径见 [[ugc-stealitemv2-move-speed]]。

---

## 附录：stealitemv2-offline-income-multiplier

启灵离线收益（`UGCPlayerController:SettleExitCoins`）的倍率口径 2026-11-30 由老板确认：用综合收益倍率 `nBrainCoinMultiple`，不是只算轮回那部分。包含六项：轮回（每档）、轮回秒产档位、双倍金币商品（1011）、声望解锁房屋、财富狂飙台（1015）、图鉴集齐。

这个字段本身就是"玩家看到的收益加成"（MainUI 的"收益加成:+X%"同源）：秒产档位在 `StartRebrith` 时按当时基地秒产算好加进去，其余各项在购买/解锁时直接累加，存档随 `nBrainCoinMultiple` 落盘。

2026-11-29 晚的提交 2c3acec2e 曾改成只按轮回重算（新增 `GetRebirthCoinBonus`，遍历 `nRebirthCount` 累加配置倍率+档位），11-30 已回滚为 `(1 + self.nBrainCoinMultiple)`。别再改成只吃轮回。

**Why:** 只算轮回会让老玩家的双倍/房屋/狂飙/图鉴加成在离线收益里丢失，和玩家在主界面看到的收益加成对不上。
**How to apply:** 改离线收益公式直接用 `nBrainCoinMultiple`；要拆分展示各加成来源时另做逐项计算。相关：[[stealitemv2-mutation-offline-gaps]]、[[stealitemv2-project-context]]。

---

## 附录：stealitemv2-gm-force-brain-item

StealItemV2 的 GM 面板在 `Script/utils/GM.lua` 的 `GM:Register()` 里配置，`自定义` 分页按 `["1.脑腐"]` 等分组，每项是 `{ItemTypeEnum, {{标题, 占位}, {说明}}, "服务端函数名"}`，函数写在同文件 `GM:S_xxx(param, PC)`，DS 弹提示必须走 `UnrealNetwork.CallUnrealRPC(PC, PC, "Client_ShowOperationRet", 文本)`。

2026-11-17 新增「下一只刷新指定光子鸡」（`S_ForceNextBrainItemID`）：
- GM 侧校验 ID 存在于 `BrainItemManager:GetItemConfig()`，把 ID 写进 `UGCGameSystem.GameState.GM_nForceNextBrainItemID`。
- `Script/gamemode/Action_GameStart.lua` 的 `RefreshBrain(nIndex)` 开头加了 GM 分支：有指定 ID 就直接 `self:SpawnItem(nIndex, nForceItemID)` 并清标记，跳过品质权重抽取、灵俑替换和彩绘/青花/赤玉异变。一次性生效，下 5 秒刷新即恢复随机。
- 现有同类钩子可参考 `GM_bForceNextBrainMutation`（下一只必定异变）。

**坑**：`Action_GameStart` 这类 Action 模块用 `ue_pie reloadlua` 热更会直接把正在跑的 Action 打断——日志报 `attempt to perform arithmetic on a userdata value (local 'self')`，商道刷新整局停摆。GameState 上的 GM 标记不受影响，但改 Action 逻辑必须重启 PIE。同类问题见 [[ugc-pie-verification-pitfalls]]。

**Why:** GM 扩展点分散在 GM.lua 和具体业务 Action 两个文件，且热更验证会把功能测挂，不知道就会误判"改动没生效"。

**How to apply:** 以后要给刷新增 GM 开关，照这个模式加即可；改完重启 PIE 验证，不要用 reloadlua。
