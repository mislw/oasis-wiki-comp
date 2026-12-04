---
source_type: methodology
module: ugc-gameplay/mechanism
title: 角色外观与预设变身（换装/全身骨骼体/Avatar 展示 + 角色预设三类型）
---

# 机制：character-appearance（角色外观与预设变身）
> 需求词：变身 / 换装 / 皮肤 / 形态切换 / 预设 / 显圣

> 引用方：角色扮演/养成/社交休闲（外观）+ 玩家/怪物变身（预设）。
> 解决「换装、切换全身骨骼体、展示玩家形象」与「玩法中角色变另一模型/换操作逻辑」的选型问题。
> 三个层面：**外观层**（时装换装，本节 §1-3）/ **预设层**（DataAsset 完整变身，本节 §4 起）/ **玩法编排层**（变身技能组合 → `ugc-workflow-combat-skill/knowledge/transform-skill.md`）。
>
> ⭐ 写入形态规范单源：agent-profiles/skills/ugc-basic-editor-ops/knowledge/property-write-toolset.md（ObjectToolset 优先，含标量）。

---

## 1. 换装 API 族（外观层）

| API | 签名 | 生效范围 | 用途 |
|-----|------|---------|------|
| ⭐ 切换骨骼体 | `UGCPlayerPawnSystem.ChangeAvatarMesh(PlayerPawn, SkeletalMesh, bIsUseBoneRetarget)` | 服务器 | 切换全身骨骼体（换装核心） |
| 展示 Avatar | `UGCCharAvatarShowcaseComp:ClientRefreshAvatarByPlayerUID(PlayerUID)` | 客户端 | 展示指定玩家形象（大厅/展示位） |
| 带皮肤图标 | `UGCItemSystemV2.GetItemIconWithPlayerSkinV2(ItemID, PC)` | 服务器&客户端 | 物品图标（带玩家皮肤） |

> 旧 API `UGCPawnSystem.ChangeAvatarMesh` 已废弃，迁移到 `UGCPlayerPawnSystem`。

## 2. 换装关键规则

- **换装 = 切换全身骨骼体**（`SkeletalMesh` 是全身骨骼体蓝图类或路径）。
- **外部导入的骨骼体**需 `bIsUseBoneRetarget = true`（骨骼重定向），否则骨骼不匹配。
- **时装是背包物品类型**（`AvataEquiment`），在经典背包体系，**不在 V2 背包**（`GetAllItemDefineIDsV2` 明确排除服装/皮肤/表情）。
- Avatar 展示走 `UGCCharAvatarShowcaseComp`（ObjectLibrary 组件），用于大厅/结算展示位。

```lua
-- 换装（切换全身骨骼体）
UGCPlayerPawnSystem.ChangeAvatarMesh(PlayerPawn,
  '/Game/Arts_Player/Characters/Mesh/Fullbody_Character/Male_Fullbody_01.Male_Fullbody_01', false)
-- 展示位刷新玩家形象
AvatarShowcaseComp:ClientRefreshAvatarByPlayerUID(PlayerUID)
```

---

## 3. 角色预设变身（预设层：DataAsset 完整替换）

> 区别于 Buff 变身模板 `PEBuff_Transform`（→ `buff.md`）：希望角色在玩法中变为另一模型/播对应动画，或不同职业有不同技能/初始属性/操作逻辑（俯视角/越肩/横版）→ 配**角色预设** `UCharacterPresetDataAsset`。

### 3.1 创建

```python
import unreal_engine as ue
root = ue.get_project_root()
preset = ue.create_asset('DA_CharPreset_Cat', root + '/Asset/Blueprint/CharPresets',
             ue.find_class('CharacterPresetDataAsset'), None)  # DataAsset 无需工厂
preset.save_package()
```

### 3.2 三种变身类型（TransformMeshAndAnimType 决策表）

| 类型 | 枚举 | 适用场景 | 必填字段 | 不要碰 |
|------|------|----------|----------|--------|
| **Pawn** | 0 | 人形换装/换皮（**同骨架**） | `TransformSkeletalMesh` / `TransformScale` / `PawnAnimList` | TransformStaticMesh / MeshRelativeTransform / PresetTransformAnim |
| **Static** | 1 | 变成道具/物体 | `TransformStaticMesh` / `MeshRelativeTransform` / `CollisionType`+碰撞尺寸 | TransformSkeletalMesh / PawnAnimList / PresetTransformAnim / TransformScale |
| **Preset** | 2 | 变成**另一种生物（不同骨骼）** | `TransformSkeletalMesh` / `MeshRelativeTransform` / `PresetTransformAnim`(独立ABP) / `CollisionType`+碰撞尺寸 | TransformStaticMesh / PawnAnimList / TransformScale |

> ⚠️ Static / Preset 模式引擎**自动叠加 -90° Yaw** 修正朝向。

### 3.3 额外挂接模型（组合外观）

`SocketAttachments: TArray<FCharacterPresetSocketAttachment>`——变身模型上按 Socket 部位挂接新模型（多组）：

```python
# ✅ 例外保留：独立 struct 值构造（`ue.UScriptStruct`，尚无宿主对象路径 → ObjectToolset 无法寻址，见规范单源 §5.1）
item = ue.UScriptStruct(ue.find_struct('CharacterPresetSocketAttachment'))
item.SocketName = 'hand_r'
item.MeshType = 0            # ECharacterPresetSocketMeshType: 0=静态网格
item.Mesh = ue.load_object(ue.find_class('StaticMesh'), '...')
# 或 MeshType=1 → SkeletalMesh 字段（对象引用在 Toolset 侧传 "包路径.对象名"）
# ✅ 新：挂到预设资产上时走 ObjectToolset（SocketAttachments 是数组 → 全量替换，既有元素须一并写回）
# obj_ts.SetProperties(InstancePath=preset.get_path_name(),
#   ValuesJson='{"SocketAttachments": [{"SocketName": "hand_r", "MeshType": 0, "Mesh": "/Game/.../SM_X.SM_X"}]}')
```

### 3.4 运行时：Mount/Unmount 优先级栈（仅服务端）

一份 DataAsset = 一套 **网格+动画+碰撞+相机+技能+属性修改+输入控制器**；**多份可同时挂载，按 Priority 栈自动决定生效**（Mount 进栈 / Unmount 出栈，框架自动 Apply/Unapply）。

| 场景 | 用法 |
|------|------|
| 初始角色 | GameMode 启动给每人 Mount 基础预设（Priority=0） |
| 道具临时变身 | Mount 变身预设（Priority=10），到期 Unmount 自动还原 |
| Debuff 抢占形态（变小/定身） | Mount 高优先级预设（Priority=100）抢占，结束 Unmount |

```lua
-- 仅服务器（客户端调用被 IsAuthority 拦截返回失败）
local Handle = UGCPlayerControllerSystem.MountCharacterPreset(PC, DataAsset)  -- 推荐封装接口
-- 或 local Manager = PC:FindComponentByClass(UE.Class.Load("/Script/UGCGame.UGCCharacterManager"))
--  local Handle = Manager:MountCharacterPreset(DataAsset)
UGCPlayerControllerSystem.UnmountCharacterPreset(PC, Handle)
```

**自定义控制逻辑**：建 `UGCCharacterControl` 派生蓝图（`BP_CharControl_<角色名>`），DataAsset 的 `CharacterControl` 字段指向——实现不同角色的操作逻辑（与"角色操作预设"关联：俯视角/越肩/横版）。

### 3.5 碰撞字段坑

| 字段 | 状态 |
|------|------|
| `CapsuleRadius`(60) / `CapsuleHeight`(200) | **历史保留，建议不动** |
| `PresetCapsuleRadius`(40) / `PresetCapsuleHeight`(88) | **实际生效**的胶囊尺寸 |
| `PresetBoxExtend` | Box 模式 XYZ 半长（盒体模式会额外把胶囊高度压到 1） |

### 3.6 运行时换模与预设 ABP（配套）

```lua
-- ChangeAvatarMesh（服务器侧，换全身骨骼体）
-- bIsUseBoneRetarget：官方/资源库骨架模型 false（或不传）；自己导入选主角骨骼生成的模型 true（动画重定向）
UGCPlayerPawnSystem.ChangeAvatarMesh(PlayerPawn,
  UGCGameSystem.GetUGCResourcesFullPath('MeshPath'), true)
```

**变身预设 ABP（Preset 类型必需）**：父类 `/Game/UGC/UGCGame/Buff/BuffTemplate/Transform/ABP_TransformPreset.ABP_TransformPreset`：

```python
abp_bp = ue.create_blueprint(parent_cls, '/<Proj>/Asset/Blueprint/Character/ABP_MyTransformPreset') # 项目路径下，禁 /Game/
ue.compile_blueprint(abp_bp)
abp_bp.save_package()
# CDO 上只改"动画列表相关参数"（移动 BlendSpace/跳跃/落地/受击/死亡 Montage 的替换映射），其余配置项勿动
```

### 3.7 选型边界与避坑

> **只想换角色皮肤** → 本框架合适；**复杂玩家状态机**（多段 Buff 叠加属性面板）→ 用技能/Buff 套角色预设。

| | 角色预设（CharacterPreset） | Buff 变身（PEBuff_Transform / MonsterTransform） |
|---|---|---|
| 触发 | 玩法主动切换（职业/形态系统） | Buff 挂载/卸载自动 |
| 额外能力 | 关联**角色操作预设**（俯视角/越肩/横版操作逻辑）+ 职业技能/属性差异 | 变身期技能组 ApplySkills / 行为树替换（怪物）/ 变身血量 |
| 选型 | 持久形态切换、要换操作方式 | 技能/Buff 驱动的临时变身 |

| ❌ | ✅ |
|----|----|
| Preset 类型不配 PresetTransformAnim | 不同骨骼必须独立 ABP，否则动画全崩 |
| Pawn 类型顺手改 MeshRelativeTransform | 各类型"不要碰"字段不写（见决策表） |
| 变身后朝向歪了自己转 90° | 引擎自动 -90° Yaw，模型导出朝向按规范来 |
| 用 `/Game/` 创建资产 | `ue.get_project_root()` 前缀 |

---

## 关联机制

- 运行时外观 API（换网格/隐藏骨骼/整体显隐/部位插槽）见 `pawn-lifecycle.md` §5（UGCPlayerPawnSystem 族）
- `item-avatar-equipment`（item 域）：穿戴装备（头盔/防弹衣/背包）的物品资产配置侧（258 字段/15 模板）——本机制是外观系统视角，物品侧归 item 域
- `mechanisms/buff.md`：PEBuff_Transform（Buff 变身 26 属性）——临时变身载体
- `mechanisms/movement.md`：变身期移动模式替换的物理承载
- `mechanisms/archive.md`：已拥有时装/皮肤存档
- `ugc-workflow-combat-skill/knowledge/transform-skill.md`：变身技能组合范式（能量→变身→移动替换→蓄力→还原的端到端编排）
