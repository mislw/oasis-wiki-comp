---
source_type: methodology
module: ugc-gameplay/mechanism
title: 贴花系统（SpawnDecal 族：用法 / 坑 / 与主干管理器差距表）
meta:
 source_repo: RAG(ugc-rag-engine) + 内部机制知识库（内容已内置于本包 knowledge/）
 source_path: UGCAPI/UGCGameSystem.lua; knowledge/AIdeaDecalManager/full_depth.md
 generated_at: 
 evidence_mode: rag-high-quality-sample + local-readonly-mainline
---

# 机制：decal-paint（贴花/涂鸦/印记）

> 在地面/墙面留下持续痕迹（涂鸦、喷漆、血迹、箭矢插地）的 UGC 能力面。 经 RAG `find_api_by_intent` 实证（官方测试样例 code_quality=high）。

## API（两个，`UGCGameSystem` 下）

```lua
-- 世界空间：在指定位置/朝向贴花（依据 UGCAPI/UGCGameSystem.lua + AutoRobotAPITest 样例）
UGCGameSystem.SpawnDecalAtLocation(WorldContext, DecalMaterial, DecalSize, Location, Rotation, LifeSpan)
  -> UDecalComponent

-- 附着式：贴到组件上跟随（挂在墙/车上随动）
UGCGameSystem.SpawnDecalAtAttached(DecalMaterial, DecalSize, AttachComponent, AttachPointName,
                  Location, Rotation, LocationType, LifeSpan)
  -> UDecalComponent
```

参数要点：

| 参数 | 说明 |
|---|---|
| `DecalMaterial` | **UMaterialInterface 资产**——需自带贴花材质（Decal Material Domain），UGC 无内置涂鸦材质管理 |
| `DecalSize` | FVector 投影盒尺寸 |
| `LifeSpan` | 自动消失秒数；**0 = 永久存在**（贴花残留风险：涂鸦玩法要自己设上限或定期清理） |
| `LocationType`（Attached 版） | Attach 位置规则（快照/保持相对等） |

## 🔴 三条坑

1. **不进行网络复制**——贴花是纯本地表现。多端一致（A 涂的 B 能看到）必须自己 RPC/消息同步贴花参数（材质路径/位置/尺寸）再各端本地 Spawn。
2. **LifeSpan=0 永久**——不做上限管理，玩家会把你场景贴满。建议：服务端计数 + 达到上限移除最旧（记录 DecalComponent 引用列表）。
3. **无自动贴面**——位置/法线要自己算（LineTrace 打墙面拿 ImpactPoint/ImpactNormal，再用法线构造 Rotation）。

## 与主干管理器的差距表（能力边界）

主干有成熟贴花管理器 `AIdeaDecalManager`（涂鸦/脚印/弹孔印记体系），UGC 侧**只有上述两个生成函数**：

| 能力 | 主干 AIdeaDecalManager | UGC SpawnDecal 族 |
|---|---|---|
| 自动贴面（LineTrace + 三角裁剪投影） | ✅ | ❌ 自己算位置与法线 |
| DC 合并 / 顶点上限（16383）/ 队列（512）管理 | ✅ | ❌ 无管理，贴多了自己炸（自管数量） |
| 附着静态网格/骨骼网格/HISM/可破坏物 | ✅ 全系 | 仅 Attach 到单个组件 |
| 服务端分配 ID / 印记生命周期 | ✅ | ❌ 自管引用与 LifeSpan |

**结论**：涂鸦/印记玩法在 UGC **可行但简化**——少量、固定位置、自管生命周期的贴花没问题；"玩家自由喷漆 + 海量贴花 + 自动贴面"要自己补管理器（数量上限 + RPC 同步 + 定期清扫），且没有主干级渲染优化。

## 替代/关联

- 屏幕空间特效（受击红屏/闪白）：UGC **无屏幕空间贴花/特效 API**，用全屏 UMG Widget（`ugc-workflow-ui/knowledge/widget-runtime.md`）或 Buff 表现（PEScreenParticle 系，→ `buff.md`）。
- 地面印记随时间淡出：LifeSpan + 材质 Dissolve 参数自控。
- 音效网络触发姿势（同为"不复制、客户端本地播"）→ `audio.md` 端与网络边界。
