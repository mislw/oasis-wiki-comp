---
source_type: knowledge
module: ugc-resource/asset-catalog
title: UGC 通用资产选型目录（特效/音效/模型/图标/动画/功能件）
status: active
meta:
 依据 UGCEditor 资产注册表实探（UGC-askq ue_py，search_game_assets / find_assets_by_class 实测返回）
 dump_date: 
 editor_project: UI 工程（项目挂载点 /UI）
 verification: 所有路径均为资产注册表实测存在；行为级验证（如开合宝箱可动性）另行标注
---

# UGC 通用资产选型目录

> 用途：做宝箱/旗帜/新交互物等"没有一模一样模板"的玩法件时，先查本表拿现成路径；没有再按 §1 检索姿势运行时搜索；用完的新发现**回填本表**。
>
> 所有条目按「用途」组织，同用途多候选按优先级排列（替代关系显式化）。

## ⛔ 路径可用性警告（复测勘误，推翻同日早前"三目录全 nil"结论）

**勘误（aitest 复测，WBP 成品件 26/26 加载成功）**：早前"aitest 里 `/Game/UGC/UMGTemplate/`、
`/Game/Arts/UI/TableIcons/`、`/Game/UGC/UITemplate/` LoadObject 全 nil"是**用法错误**，非资产缺失。真因两条：
1. WBP 资产类名是 **`UGCWidgetBlueprint`**——`find_class('WidgetBlueprint')` 在 UGC 编辑器不存在
  （报 unable to find class123），用错类名 load WBP 全部失败；
2. load 必须用资产注册表 `hit['path']`（英文真实全路径），不能拼 display_path / 猜子目录
  （如 General_ShopItem_UIBP 实际在 `/Game/UGC/UITemplate/General_Shop/` 子目录下）。

正确姿势：`search_game_assets(中文关键词)` 拿 hit → `ue.find_class(hit['asset_class'])`（WBP 用 `'UGCWidgetBlueprint'`）
→ `ue.load_object(cls, hit['path'])`。

**跨工程引用规则（用户确认 + 实测）**：
- ✅ **官方共享池各工程都能读**：中文四分区（`美术资源/`、`资源/`、`角色资源/`、`表格/`）聚合的全部英文路径
 （`/Game/Arts_*`、`/Game/UGC/**`、`/Game/Arts_Timeliness/**`、`/Game/Mod/**` 等）各工程（UI 工程 / aitest 模板型工程）都在
- ❌ **UGC 工程自有资产跨工程不互通**：`/<工程>/Asset/**` 是工程私有——当前工程引用 PVE 模板等其他
 UGC 工程的项目资产**读不到**
- 中文 `display_path` 是**聚合视图**（一个中文目录聚合多个英文路径，如"美术资源/图标"聚合 /Game/UGC/Repository、
 /Game/Mod/PVE_Nian_Common、/Game/Arts/UI 等），**display_path 不可 load，必须用英文 path**
- 选型后仍先 LoadObject 探测再写进 Brush/DSL（防 C 档限时资产下架型失效）

---

## 0. 选型流水（四级）

```
L1 查本表 → 直接用路径
L2 表内同类替代 → 同用途候选降级取
L3 运行时搜索 → search_game_assets(中文关键词) / RAG query_asset（场景大件）/ xls/Back_Csv（配置 ID）
L4 生成/搬运 → trunk 搬运（ue-to-ugc-asset-converter）/ AI 文生 3D（FBX→UE 链路未验证 ⚠）
做完回填本表。
```

---

## 1. 资产检索姿势（速查）

| 已知条件 | API |
|---|---|
| 中文描述（宝箱/旗帜/爆炸） | `ue.search_game_assets('宝箱', class_filter='StaticMesh')` |
| 英文短名 | `ue.resolve_asset('P_UGC_DropLight_Red', 'ParticleSystem')` |
| 目录递归枚举 | `ue.search_game_assets('美术资源/模型/场景', 500)`（目录路径当关键词） |
| 按类+英文路径批量 | `ue.find_assets_by_class('ParticleSystem', '/Game/Arts_Effect')` |

> ⚠️ **反面案例（实事故，必读）**：找加速 Buff 时用 `search_game_assets('Buff')`/`('Speed')` 搜英文词 → 返空/前 20 条全是图标贴图（Texture2D）→ 误判"库内没有 Buff 资产，需新建"。**实际库内有 26 个**，其中 `Buff_Accelerate_EL_LavaDog`（+20% 移速）直接可用。
> 规则：① 英文命名资产**禁止**用 `search_game_assets` 碰运气，走 `resolve_asset`（知道短名）或 `find_assets_by_class(class, root)` + 名字过滤（批量找）；② 中文搜索默认只回 20 条，必须带 `class_filter`（如 `'Blueprint'`）过滤掉图标/贴图噪音，或显式加大上限；③ 判"库内没有 X"之前，英文中文两套姿势都要跑过（关联铁律：报"没有"前必须全域实证）。
> 存在性验证：`ue.load_object(ue.find_class('ParticleSystem'), path)`（**2 参数**）拿到真实 UObject 才算存在——`find_object` 对未加载资产抛异常，`try/except` 里 `is not None` 判存在是**假阳性**。

| class_filter | 类型 |
|---|---|
| `ParticleSystem` | 特效 |
| `AkAudioEvent` | 音效 |
| `StaticMesh` / `SkeletalMesh` | 模型 |
| `Texture2D` | 图标/贴图 |
| `AnimSequence` / `AnimMontage` | 动画 |
| `DataTable` / `Blueprint` | 数据表 / 蓝图 |

**坑（实测）**：
- `find_assets_by_class` / `list_assets` 传**中文路径**静默返空 → 中文路径一律走 `search_game_assets`
- `search_game_assets` 只匹配中文（display_path/display_name/tags），搜英文用 `resolve_asset`
- `search_game_assets` 不匹配**纯英文路径段**（搜 `Market_QualityBg` 返空）
- `resolve_asset(name, class_filter, max_results)` **只收位置参数**，keyword 调用直接报错
- 加载取 `hit['path']`（英文），`display_path` 不可 load；结果上限 500 条
- **关键词子串污染**（实测）：搜 `资源` 会命中所有 display_path 含"资源"的（含 `美术资源` 全量）→ 扫子目录用**长前缀**（`资源/UI资源` 而非 `资源`）
- **WBP 资产类名**（实测）：`find_class('WidgetBlueprint')` 不存在 → WBP 用 `find_class('UGCWidgetBlueprint')`；其余类型按 `hit['asset_class']` 取
- **注册表可见 ≠ 可 load**（实测）：必须 `load_object(cls, hit['path'])` 英文全路径；display_path / 手拼子目录路径必失败（unable to load object）

---

## 2. 特效（ParticleSystem）

### 2.1 UGC 专属库（首选，/Game/UGC 下，为 UGC 场景制作）

| 用途 | 资产 | 路径 |
|---|---|---|
| 拾取光柱（品质七色） | `P_UGC_DropLight_{Blue,Gold,Gray,Green,Orange,Purple,Red}` | `/Game/UGC/Repository/Arts_Effect/Skill_DropLight/Particle/` |
| Buff 通用特效九件套 | `P_Repository_Buff_{Bleeding流血, Bondage束缚, Burning燃烧, Frozen冰冻, GainBuff增益, HolyLight圣光, Shield护盾, TimeBomb定时爆, Treatment治疗}_01` | `/Game/UGC/Repository/Arts_Effect/Buff_01/Particle/` |
| 开火/命中 | `P_Repository_GunFire_{OpenFire开火, Hit_01/02命中, Bullet弹道, Trail拖尾, Bomb爆炸}_01` | `/Game/UGC/Repository/Arts_Effect/GunFire/Particle/` |
| 警示区 | `P_Repository_GunFire_WarningArea_{01,02,3}` | 同上 |
| 毒雾 | `P_Repository_GunFire_PosionFog_{01,02,03}` | 同上 |
| 刷怪/箱子出生 | `P_Repository_GunFire_{MonsterRefresh_01, BoxBorn_01}` | 同上 |
| 治疗增益 | `P_Repository_GunFire_{Treatment_01, GainBuff_01, DizzyBuff_01}` | 同上 |
| 范围指示器（圆/方/柱/扇/球/箱） | `P_Repository_{Circle_01/02, Square_01, Cylinder_01~03, Fan_01, Sphere_01, Box_01}` | `/Game/UGC/Repository/Arts_Effect/Indicator/Particle/` |
| 技能指示器（箭头/线光/法阵圆） | `P_CG035_Indicator_{Arrow_01, LineLight_01, Circle_01~03, Fan_01}` | 同上 |
| 被动技能 | `P_Repository_CG30_PassiveSkills_{Curing治疗, DamageFormation伤害阵, HealingBall治疗球}_01` | `/Game/UGC/Repository/Arts_Effect/PassiveSkills_01/Particle/` |
| 技能弹道/命中（Repository 通用） | `P_Repository_EFX_Bullet_{Skill07, Trail_Skill01, Bomb_Skill01}` | `/Game/UGC/Repository/Arts_Effect/Skill_01/Particle/` |
| **传送门（四色系）** | `P_MiniGames_Door_{01~10}`（红/黄/蓝/紫 门+特效对） | `/Game/UGC/Effect/particleSystems/MiniGames/Particle/` |
| 小游戏件 | `P_MiniGames_{Boom_01爆炸, Torch_01火炬, Wind_01风, Ball_01球, EnergyBreak_01}` | 同上 |
| 篝火 | `P_bonfire_01` | `/Game/UGC/Effect/particleSystems/model/particle/` |
| 通用件全家桶 | `P_{Fire_01火焰, laser_01/02激光, lightning_01闪电, tornado_01龙卷风, waterfall_01瀑布, Shield_01/02护盾, meteor_01陨石, burst_01爆发, BUFF_01, Circular_rays_01环形射线, Rotating_aperture_01旋转光圈, mark_01标记, convey_01传送, Smoke_01烟, Light_01聚光}` | 同上 |
| 怪物件 | `P_{baozha_01爆炸, mofadan_01/02魔法弹, xuanyun_01眩晕}` | `/Game/UGC/Effect/particleSystems/Monster/Particle/` |
| 棒球棍 | `P_Baseball_{huikan挥砍, jizhong击中, tuowei拖尾, weimingzhong未命中}_01` | `/Game/UGC/Effect/BaseballBat/Particle/` |

### 2.2 主线通用库（/Game/Arts_Effect/ParticleSystems）

| 用途 | 代表资产 | 子目录 |
|---|---|---|
| 烟花（庆祝/胜利） | `P_Fireworks_{01~09}`、`P_shouji_djf{01~03}` 小烟花 | `Share/` |
| 传送出现/消失 | `P_Montage_{01,02}`（Hero）、`P_Birthisland_fire_01` | `Hero/`、`Share/` |
| 治疗光环 | `P_MedicSoldier_djf01` | `Hero/` |
| 爆炸族 | `P_Explo_{Oil油桶, Explosion_car_01汽车, door_wood_01木门, Glass_01}` | `Share/` |
| 手雷族 | `P_Grenade_{Explode_01/02, Smoke_05, Flash_01闪光, Fire_01燃烧}`、`P_Flashbomb_001` | `Grenade/` |
| 枪口开火（全枪族） | `P_MF_{Rifle_01, Pistol_01/02, Sniper_01, ShotGun_01, MachineGun_01}` | `MuzzleFlash/` |
| 命中（按材质） | `P_impact_{Metal_01, Wood_01, Stone_01, Water_01, Glass_01, Snow_01, Sand_01}` | `Impacts/` |
| 拾取光/拖尾（品质五色） | `P_Drop_Light_{Blue,Gold,Green,Purple,Red}` + `P_Drop_Trail_*` | `Drop/` |
| 宝箱光柱（六色） | `P_ZombieBox_{blue,golden,green,purple,white,Int}` | `FX_PVE/` |
| 篝火/房屋火 | `P_Cottages_{Big,Middle,Low}Fire_01`、`P_Haystack_Fire_01`、`P_Shrines_Fire01` | `Borderland/` |
| 环境氛围 | `P_Environment_{Bird_01~05鸟, Butterfly_01蝶, Leaf_01落叶, Fire_01火, Dust_01尘, Ember_01火星, ice01/02雪}` | `Environment/` |
| BOSS 技能 | `P_Boss_{Summon召唤, PowerUp蓄力, Chain锁链, Fire}` | `Monster/` |
| 僵尸受击 | `P_impact_Zombie03_01~03`、`P_Monster_Headshot_01爆头` | `FX_PVE/` |
| 角色状态气泡 | `P_Bubble_{Angry,Happy}`、`P_Rabbit_{Angry,Happy,Sweat}` | `FX_PVE/` |

### 2.3 特效编辑器内置模板（资产编辑器"特效"页模板面板）

实体路径：`/Game/UGC/UGCGame/ParticleEditor/EditorTemplate/Arts_Effect/Particle/`
发射器基型：`SpriteEmitter`（面片）/ `BurstEmitter`(爆发) / `BeamEmitter`(射线) / `MeshEmitter`(网格) / `TrailEmitter`(拖尾)

模板面板中文名 → 适用场景对照：

| 模板 | 适用 |
|---|---|
| 开火/命中/子弹粒子模板 | 枪械三件套 |
| Buff 粒子模板 | 持续状态挂身 |
| 法阵/指示器粒子模板 | 地面范围指示 |
| 射线(Beam)/拖尾(Trail)/网格(Mesh) | 激光/弹道/模型碎片 |
| 龙卷风/烟雾/爆炸/聚集 | 环境与爆发 |
| 闪现/刀光/环绕/平面/能量体系 | 技能表现 |
| 空白粒子模板 | 从零搭 |

通用件库 `/Game/UGC/Effect/particleSystems/model`（§2.1 "通用件全家桶"所在目录）在模板面板中显示为"特效模板"入口。

---

## 3. 音效（AkAudioEvent）

### 3.1 UI/玩法通用（/Game/WwiseEvent/）

| 用途 | 资产 | 路径 |
|---|---|---|
| 按钮全套 | `Play_UI_Bnt_{Click, Confirm, Close, Select, LittleTab, Tab, Turn, MenuOpen, MenuClose, Set, StartGame, MatchSuccess}` | `/Game/WwiseEvent/UI_Button/` |
| **拾取物品** | `Play_UI_Item_PickUp` | `/Game/WwiseEvent/UI/` |
| **胜利音乐** | `Play_Music_Champion` | 同上 |
| 倒计时 | `Play_UI_hall_CountDown` | `/Game/WwiseEvent/UI_hall/` |
| 骰子 | `Play_UI_Dice` | `/Game/WwiseEvent/UI/` |
| 密码箱 | `Play_UI_Lockbox_{Beep, Right, Error}` | 同上 |
| 背包开合 | `Play_UI_Backpack{Open, Close}` | 同上 |
| 击杀反馈 | `Play_UI_KillEffect`、`Play_UI_Hit_{Head, Body, Kill}`（UI_Hit/） | 同上 |
| 奖牌/MVP | `Play_UI_Medal`、`Play_UI_MVP` | 同上 |
| 商店购买 | `Play_UI_Shopping_Get` | 同上 |
| 装备全套 | `Play_UI_Equip_{RifleAssault, Helmet, Armor, Backpack, Pan, ...}`、`Play_UI_Item_Equip_*`（手雷/药品/弹药） | 同上 |
| 蓝圈警报 | `Play_BlueZone_{In, Out}`、`Play_UI_BlueZone_Alarm` | 同上 |
| 技能玩法 UI | `Play_UGC_Mode_SkillPVP_UI_{Countdown, SelectConfirm}` | `/Game/WwiseEvent/UGC/Repository/` |

### 3.2 UGC 怪物/BOSS 音效全套（/Game/UGC/Repository，371 条）

命名规律：`Play_UGC_<怪物名>_{Attack, Death, Fall, Hit_Heavy, Hit_Light, Skill_N, Skill_N_Start/End, Walk_<材质>, Run_<材质>, Turm90/180_L/R}`
覆盖：Chainsaw 锯斧 / Commander 指挥官 / DragonGod 龙神 / IceApeMan 冰猿 / FlowerFairy 花仙 / TynosaurusRex 霸王龙 / HalfbodyMachinery 半身机械 / GiantKing 巨人王 / NZ_X / Brain / TF 等。
采矿激光枪全套：`Play_Weapon_MiningLaser_{Charge, Fire, Loop, OnHit, Cooling, Stop}`。

### 3.3 音效目录分区

`资源/音效/{场景音效, 怪物音效, 技能音效, 特效音效, 角色音效, 载具音效, 道具音效, 音效库}`（中文目录，用 search_game_assets 搜）

---

## 4. 模型（StaticMesh · 场景小件）

### 4.1 宝箱族（含开合双状态 ⭐）

| 用途 | 名称 | 路径 | 备注 |
|---|---|---|---|
| **宝箱（闭合/开启）** | `CG027_SummerPark_Treasure` / `CG027_SummerPark_Treasure_Open` | `/Game/Actor_Timeliness/CG027/CG027_SummerShow/Art_Scenes/` | 双状态成对，首选 |
| **宝箱（闭合/开启）** | `CG027_SummerPark_Box_02` / `CG027_SummerPark_Box_02_open` | `/Game/Actor_Timeliness/CG027/CG027_Version_SummerPark/Art_Scenes/` | 双状态成对 |
| 四圣宝箱 | `CG011_4Elements_Chest` / `_open` | `/Game/Arts_Timeliness/CG011_Version_MythicalCreatures/Arts_Scene/` | 双状态 |
| 派对蛋糕箱 | `CG013_2th_CakeBox` | `/Game/Arts_Timeliness/CG013_2th/Arts_Scene/Mesh/` | |
| 锁链宝箱 | `CG017_Angling_Chest` | `/Game/Arts_Timeliness/CG017_Version_SpringFestival/Arts_Scene/` | |
| 福宝箱 | `CG017_Version_ChineseCity_Box` | `/Game/Arts_Timeliness/CG017_Version_SpringFestival/CG017_ChineseCity/Arts_Scene/Mesh/` | |
| 科技宝箱 | `CG014_Version_2050_PickupBox` | `/Game/Arts_Timeliness/CG014_Version_Future/CG014_Version_2050/Arts_Scene/` | |
| 问号宝箱 | `CG015_Version_City_TreasureBox_01` | `/Game/Arts_Timeliness/CG015_Version_Pure/CG015_Version_City/Arts_Scene/` | |
| 跳跳乐宝箱 | `SM_Jump_Baoxiang1` | `/Game/Actor_Timeliness/CG022_JumpHappy/Atr_Effect/Mesh/` | |
| 撤离补给箱（原版） | CG030 族 `EscapeBox_SupplyBox` / `SK_Prop_Generalbox_01` | trunk `/Game/Mod/Escape/BluePrints/SupplyBox/` | 需 ue-to-ugc-asset-converter 搬运；开箱动画 `SupplyBox_open` 引擎内可直接引用（§6） |

### 4.2 旗帜族

| 用途 | 名称 | 路径 |
|---|---|---|
| 旗杆 | `Bootcamp_FlagA` | `/Game/Arts_Scenes/_Savage/Objects/` |
| 小旗杆（竞速） | `BP_Desert_RaceFlagPole_01` / `Desert_RaceFlagPole_01` | `/Game/Arts_Scenes/Desert/Objects/` |
| 市集旗帜 | `City_Flags_01_Market_Flags_01` | `/Game/Arts_Scenes/Desert/Objects/` |
| 技能旗帜（5 款+元素） | `CG05_Skill_Banner01~05`（+`_element`） | `/Game/Arts_Timeliness/CG005_Hero/Arts_Sence/` |

⚠ 旗帜飘动无现成 AnimSequence → 兜底：静态摆放 / 材质摆动 / Tween。

### 4.3 通用道具

| 用途 | 名称 | 路径前缀 |
|---|---|---|
| 木箱 | `Mesh_woodencrate_01~05`、`WoodCrate_mdl`、`AF_Shipping_Crate_2`、`SM_WoodenCrate{Broken,Complete}` | `/Game/Arts_Scenes/Meshs/Objects/`、`/Game/Arts_Scenes/Desert/Objects/` |
| 弹药箱 | `Ammo_Box_001~005`、`AmmoBox01/02` | `/Game/Arts_Scenes/Meshs/Objects/` |
| 死亡掉落箱 | `Ammo_DropBox` / `Ammo_DropBox_011` | 同上 |
| 油桶 | `Outside_MetalBarrel_01~06`、`Barrel_01`、`Rusty_Barrel`、`DO_MetalBarrel_{orange,blue}` | 同上 |
| 路障 | `K_Rail`、`Concrete_Barrier_{01_Var2,02}`、`Barrier_05`、`ShootingPark_Barrier` | `/Game/Arts_Scenes/{_Savage,_DihorOtok,Shooting_Range_Park}/Objects/` |
| 灯 | `ST_Prop_WoodTorch`火炬、`Outside_Lamp01`/`Lighting_Pole`路灯、`Lighthouse07`灯塔、`SM_OldLantern`灯柱 | 同上 |
| 门 | `Outside_PrisonDoor_{001,002}`监狱门、`Door_Gate_a`大门、`Desert_{Ramp,Ring}Checkpoint_01`检查站大门 | 同上 |
| 桌椅 | `prp_table`方桌、`prp_chair`、`ASchool_Table_b`/`ASchool_Chair_a`、`Bar_Table_b`、`Couch_mdl`沙发、`AF_dormBench_2`长椅 | `/Game/Arts_Scenes/Meshs/Objects/` |
| 垃圾箱 | `AF_trash_box_2` / `_03_beige_2` | 同上 |

大库目录：`/Game/Arts_Scenes/Meshs/Objects/`（直接目录关键词递归搜索）。
场景大件（建筑/掩体/植被）走 RAG `query_asset`（type 实际枚举：building/cover/veg）。

---

## 5. UI 元件（拼面板/天赋 UI 用）

> ✅ ** 复测勘误**：aitest 里本节路径**可用**（同日早前"三目录全 nil"系用法错误，详见头部警告节勘误）。
> UITemplate 成品件（78 个 WBP，商店全家桶等）、UMGTemplate、TableIcons 图标均实测可 load
> （姿势 = `UGCWidgetBlueprint` + 注册表 `hit['path']`）。aitest 工程自有 `/aitest/Asset/UMGTemplate/` 另有
> 42 个成品件（Team_ScoreBoard 计分板/NoticeTopTips 播报/GameVictory|Failure 结算/Shop 全家桶），与共享池并存。

### 5.0 UI 资源目录地图（/Game/资源/UI资源/， 编辑器截图定基）

> 编辑器内容浏览器 `资源/UI资源/` 各子目录 → 用途 → 盘点状态。属 A 档中文分类视图分区，
> 跨工程使用前仍按头部警告 LoadObject 探测。检索一律走 `search_game_assets`（中文目录，§1 姿势）。

| 子目录 | 用途 | 盘点状态 |
|---|---|---|
| 3DUI | 3D 界面件（沙盘/模型展示类） | ⚠ 未盘点，首次用到时搜后回填本表 |
| TeamAssemblyUI | 组队/集合类 UI 件 | ⚠ 未盘点 |
| TemplateIcon | 模板图标 + Frames 帧框精灵 | §5.2 已引（UGC_Bg_ProgressBar_01~03） |
| UGCpack2 | 通用 UI 贴图包（含 Frames） | §5.2 已引 |
| UI图片 | UI 散图 | ⚠ 未细分盘点 |
| UI材质 | Mat_CDBar 进度条/血条材质、字体材质、序列帧材质 | §5.4 已引 |
| UI模板 | 成品 WBP 模板族（血条/商店/提示/战斗界面/地图界面/家园/加载UI/指引UI/玩法引导） | §5.5 已引 |
| UI特效 | UI 动效材质 | ⚠ 未盘点 |
| UI精灵 | PaperSprite 图集（功能/图形/符号/职业技能） | §5.6 已引 |
| 图片 | 散图（背景图片子目录） | §5.3 已引 |

> 用法（ugc-workflow-ui plan-design"参考 BP 先行"步）：需求来了先按界面类型挑参考件
> （§5.5 成品 WBP / 本地图 UI模板 子目录）→ widget_inspect dump 结构与引用资产 →
> HTML mock 用参考件真实贴图 → DSL 资产选型表优先取"参考件引用"。

### 5.1 图标

| 用途 | 路径 | 样本 |
|---|---|---|
| **UGC 技能图标库**（拼天赋/技能首选） | `/Game/UGC/Repository/Icon/Skill/` | `Icon_Skill_{1自动炮台, 2巡飞弹, 4核爆, 6烈焰斩, 14火球术, 17治疗药水, 20治疗场, 26金币生成, 29传送门, ...}` 编号制 1~N，中文 display_name 可 search |
| **天赋图标（撤离玩法）** | `/Game/Mod/EscapeLobby/Arts_UI/TableIcons/Talent/` | `Escape_Talent_icon_{LinQiao灵巧, DianJin点金, Run脱身, JinBu静步, JiPao疾跑, BeiNang背囊, QiangZhuang体魄, GuiKe磐石, HuoLi爆发, WenDing稳定, LiRen利刃, RenMai人脉...}` 16 个 |
| **天赋图标（感染团竞）** | `/Game/Mod/InfectionTDM3/Arts_UI/Texture/Table/Talent/` | `InfectionTDM3_Talent_{Human,Raider}_*`（一枪一个/重型坦克/立体机动...） |
| 武器物品图标 | `/Game/Arts/UI/TableIcons/ItemIcon/Weapon/` | `Icon_WEP_{M416, AK47, SCAR, AUG, QBZ95_Small, GROZA, DP12, M16A4}` |
| 武器横版图标 | `/Game/Arts/UI/TableIcons/WeaponIcons/Icon256x128*/` | `Icon_WEP_{M1_B, ARX200_B, AK47_W}` |
| 功能按钮图标 | `/Game/Arts/UI/TableIcons/Ingame_ActivityBtn_Icon/` | `Icon_Camera拍照`、`Icon_tuichu退出` |
| 绿洲启元 Logo | `/Game/UGC/Textures/Icon/OasisEra/` | `OasisEra_{1~7, Icon_32/64/128/256/512}` |
| 击杀信息图标 | `/Game/Arts/UI/NoAtlas/KillInfoTypeIcon` | — |
| 图标分区目录 | `美术资源/图标/{BUFF, 技能, 职业技能, 道具, 功能, 符号, 交互, 头像框, 表情, 超体技能, 商业化, 突变技能...}` | 中文路径，用 search_game_assets 搜 |
| 物品 icon 表 | `资源/物品/icon图/`；源表 `xls/Back_Csv`（RAG 道具信息表 ItemID→Icon） | — |
| **等级徽章** | `/Game/Arts/UI/TableIcons/TeamLevelIcon/SmallIcon/` | `TeamLevel_64_05`（多级系列，搜"等级徽章"） |
| **头像框** | `/Game/Arts/UI/TableIcons/AvatarFrames/` | `AvatarFrame_{Base, Advanced_Golden, Advanced_Purple, Monster, 101000}`；头像占位 `T_icon_touxiang_{man, girl}`（`/Game/UMG/Texture/Lobby_NoAtlas/`） |
| **对局活动小按钮图标族** | `/Game/Arts/UI/TableIcons/Ingame_ActivityBtn_Icon/` | `Icon_{Camera, tuichu, Fireworks, Preview, Wait, Swing, Picnic}`、`Asian_Icon_{Daba, Lingjiang, Toupiao, Yiqilingjiang}` 等 30+ |

### 5.2 品质框/边框（已验证全系列存在 ✅）

| 用途 | 资产 | 路径 |
|---|---|---|
| **品质底框 1~10**（白绿蓝紫…红金递增） | `Market_Image_ItemQuality{1~10}`（另有 101/102/103 变体） | `/Game/Arts/UI/TableIcons/Market_QualityBg/` |
| 四色插件边框 | `ZD_Icon_{Gold, Purple, Blue, Red}_00` | `/Game/Mod/PVE_Nian_Common/Arts_UI/Texture/NoAtlas/PlugIn/` |
| 帧框精灵 | `UGC_Bg_ProgressBar_{01,02,03}_png`（PaperSprite，进度条框） | `/Game/UGC/UMGTemplate/TemplateIcon/Frames/` |
| 帧框目录 | `资源/UI资源/TemplateIcon/Frames`、`资源/UI资源/UGCpack2/Frames` | search_game_assets 按名搜 |
| 选中框/普通框精灵 | `UGC_Icon_{xuanzhong, kuang}_png` | `/Game/UGC/UMGTemplate/`（PaperSprite） |
| 通用底框精灵 | `UGC_BG_dikuang_png`、`UGC_team_jifenBG_png`、`UGC_team_jifenpai{1,2}_png` | 同上 |

### 5.3 背景图

| 用途 | 资产 | 路径 |
|---|---|---|
| 房间/面板背景 | `UGC_Map_{1056x376, 544x376}` | `/Game/UGC/UMGTemplate/General_NoAtlas/NoAtlas/` |
| 商店背景 | `UGC_Bg_Shop` | 同上 |
| 提示弹窗背景 | `GeneralTips_{BigBG, BigBG_2}` | `/Game/UGC/UMGTemplate/General_NoAtlas/UGCMessageBoxTipsUI/` |
| 结算背景 | `TeamCompetiton_Result_TitleBg{,1}` | `/Game/UGC/UMGTemplate/General_NoAtlas/` |
| 半透明胜利底 | `VictoryUIBG` | `/Game/Arts/UI/NoAtlas/` |
| 半透明色条 | `ZY_img_BG{hongse,lanse}`、`MS_Bg_{jidong_1, tuji, tuji_1}` | `/Game/Arts/UI/TableIcons/ProfessionResult_Icon/` |
| 背景目录 | `资源/UI资源/图片/背景图片` | search_game_assets 搜 |
| 横条底/结算底 | `UGC_Map_{377x57, 26x26}`、`victorysettlement_BG`、`Results_bg{01~03}_TGA`、`MVP_png` | `/Game/UGC/UMGTemplate/`（PaperSprite） |

### 5.4 进度条/CD 条

| 用途 | 资产 | 路径 |
|---|---|---|
| CD 条/血条材质 | `Mat_CDBar` 目录（含 `InGame_TmodePlayerLowBloodAlarm` 低血警报） | `/Game/Arts/UI/UI_Mat/Mat_CDBar/`、`资源/UI资源/UI材质/Mat_CDBar` |
| 进度条精灵 | `UGC_Bg_ProgressBar_01~03`（见 5.2） | `/Game/UGC/UMGTemplate/TemplateIcon/Frames/` |
| 字体/序列帧材质 | `资源/UI资源/UI材质/{字体材质, 序列帧类材质}` | — |

### 5.5 成品 WBP 模板（可直接引用或抄结构，/Game/UGC/UITemplate/）

> ⭐ **实测定性（widget_inspect + 全模板工程 Lua 搜索）**：General_* 成品件 = **纯视觉静态件**——
> 无 Lua 绑定（lua_path=none）、无蓝图数据接口函数，只有布局/贴图/控件树。**引用本体"可看不可喂数"**：
> 引用后 Lua 拿不到内部控件（控件未标 bIsVariable，且模板工程资产只读不能补勾），没法刷分/改文本。
> **刷数据的三姿势**：①树重建副本（widget_inspect 拿结构 → 转 DSL 重建为本工程可编辑件 → 控件标 is_variable）；
> ②资产 Duplicate 后改（需编辑器 Duplicate 通道）；③运行时 `widget.WidgetTree.RootWidget` 递归硬抓控件（SGLua 可行性未验）。
> **选型优先级**：视觉/贴图/布局参数 优先抄它们（官方打磨）；纯展示件可直接引用；**要刷数据的件走 ①树重建**。

| 模板 | 资产 |
|---|---|
| 商店全家桶 | `General_Shop/{General_ShopMain_UIBP, General_ShopItem_UIBP, General_ShopPreviewItem_UIBP, General_Currency_UIBP}` |
| **卡片/格子结构参考** | `General_ShopItem_UIBP`（图标+框+数量+价格的标准格子） |
| 头像框 | `General_AvatarFrame_UIBP` |
| 复选按钮 | `General_CheckBoxButton` |
| 胜利/失败 | `General_Game{Victory, Failure}_UIBP` |
| 顶部飘字提示 | `General_GameTop{Blue, Red}Tips_UIBP` |
| 圆形/血量按钮 | `General_Ingame_{RingButton, BloodVolButton}` |
| 结算套件 | `Settlement/{General_BattleDataList_UIBP, General_TopBG_UIBP, Common_RankTitleInfo_UIBP, ...}` |
| 捉迷藏全套 | `Peekaboo/{Peekaboo_Main_UIBP, Peekaboo_Props_UIBP, Peekaboo_ItemSelect_UIBP, ...}` |
| UI 模板目录 | `资源/UI资源/UI模板/{血条, 商店, 提示, 战斗界面, 地图界面, 家园, 加载UI, 指引UI, 玩法引导}` |

### 5.6 图集精灵（PaperSprite，UMG 里比 Texture2D 更省 drawcall）

| 图集 | 精灵数 | 路径 |
|---|---|---|
| 主线 UI 图集 | 316+ | `/Game/Arts/UI/Atlas/` |
| UGC 模板图标集 | 52+ | `/Game/UGC/UMGTemplate/TemplateIcon/` |
| 大厅图集 | 36+ | `/Game/UMG/Texture/Atlas/` |
| UI 精灵目录 | — | `资源/UI资源/UI精灵/{功能, 图形, 符号, 职业技能}` |
| **UGC 按钮精灵族** | 52+ | `/Game/UGC/UMGTemplate/`：`ugc_btn_{huangse, huaniu}_png`、`UGC_Btn_Yellow_png`、`Team_btn_{LV2_huise, LV3_huangse}_png`（Tab/按钮底）、`UGC_Bg_Round_png`（圆底）、`UGC_gouxuan_{1, 2}`（勾选）、`UGC_Icon_{jinbi, jiaobiao_01~04}`（金币/角标） |

### 5.7 天赋 UI 拼装配方（最小组合）

| 部件 | 取自 |
|---|---|
| 天赋图标 | `Icon_Skill_N`（技能系）或 `Escape_Talent_icon_*`（成长系） |
| 品质框 | `Market_Image_ItemQuality{1~10}` 叠在图标下（Image 两个，框大图标小） |
| 格子底/卡片 | 抄 `General_ShopItem_UIBP` 结构（图标+框+文本三件套） |
| 面板背景 | `UGC_Map_1056x376` / `GeneralTips_BigBG` |
| 升级按钮 | `General_CheckBoxButton` 或引擎 `BP_ClickButton` |
| 升级进度 | `UGC_Bg_ProgressBar_*` 精灵或 `Mat_CDBar` 材质 |
| 连线（树状分支） | 无现成 ⚠ → 用细长 Image（9-slice 不支持斜线，斜线用旋转的 Image 或纯色 CanvasPanel 线） |

### 5.8 UI 坑

- `find_assets_by_class('Texture2D', '/Game/美术资源/图标')` 中文路径返空 → 用 `search_game_assets('图标', class_filter='Texture2D')`
- `resolve_asset` **只收位置参数** `(name, class_filter, max_results)`，keyword 调用报 takes no keyword arguments
- `search_game_assets` 不匹配纯英文路径段（搜 `Market_QualityBg` 返空），英文资产名用 `resolve_asset`
- WBP 引用铁律：**禁止跨模块引用别家 WBP 当子控件**（umg-to-lua 铁律 9），抄结构重搭，别直接引用 UITemplate 资产

### 5.9 UI 常用资产清单（已洗：resolve 探活 + 实测尺寸，SkillShop 案产出）

#### ⛔ 尺寸匹配铁律（配置资产前必看，差距太大的不行）

1. **配置前必对尺寸**：控件目标区域 W×H vs 资产实测尺寸——**长宽比差 >1.5× 或任一边差 >3× 不选**（拉伸失真/糊成一片）。选型表"备注"列必须写明目标区域尺寸与资产尺寸的对比结论。
2. **小尺寸占位贴图警惕**：品质框 Q1~Q3 实测 **4×4**（纯色占位，非真框）——选了就是色块。真框从 **Q4 起（256×256）**。
3. **竖图横用警惕**：`UGC_Bg_Shop` 实测 128×256（竖图），铺横向面板（如 1100×640）长宽比差 3.4× → 不合格，应换 `UGC_Map_1056x376`（1024×512，比例差 1.16×）。
4. **PaperSprite 尺寸语义**：记"源图尺寸"（SourceDimension），精灵通常带 trim/九宫格、设计上可拉伸——按钮/框类按显示比例微调即可；纹理（Texture2D）尺寸是硬约束，必对。
5. **尺寸实测姿势**（编辑器 ue_py，两行）：
  - Texture2D：`ue.load_object(tex_cls, path).ImportedSize.as_dict()` → `{'X': w, 'Y': h}`
  - PaperSprite：`SourceDimension.as_dict()`（BakedSourceDimension 桥上读数不稳，以源图+目测为准）

#### 品类速查（全部 探活 ✅，尺寸实测）

**① 面板/弹窗底（Texture2D）**

| 资产 | 实测尺寸 | 适用 | 备注 |
|---|---|---|---|
| UGC_Map_1056x376 | 1024×512 | 大面板底（横向 2:1） | `/Game/UGC/UMGTemplate/General_NoAtlas/NoAtlas/` |
| UGC_Map_544x376 | 512×512 | 中面板/子面板底 | 同上 |
| GeneralTips_BigBG | 256×256 | 提示弹窗底（方形，可拉伸） | `.../UGCMessageBoxTipsUI/` |
| GeneralTips_BigBG_2 | 256×64 | 横条弹窗/小确认框底 | 同上 |
| VictoryUIBG | 512×512 | 结算/胜利底 | `/Game/Arts/UI/NoAtlas/` |
| UGC_Bg_Shop | 128×256 ⚠竖图 | 商店列表页（竖向） | 铺横向面板比例差 3.4× 不合格 |

**② 横条/标题栏底（Texture2D，512×64 拉伸友好）**

| 资产 | 实测尺寸 | 备注 |
|---|---|---|
| ZY_img_BGlanse | 512×64 | 蓝横条（标题栏/页签栏底） |
| ZY_img_BGhongse | 512×64 | 红横条 |

**③ 品质底框（Texture2D，256×256，档位递增）**

| 资产 | 实测尺寸 | 备注 |
|---|---|---|
| Market_Image_ItemQuality1~3 | **4×4 ⚠** | 纯色占位，禁止当框用 |
| Market_Image_ItemQuality4~10 | 256×256 | 真框（白绿蓝紫…红金递增，具体色阶编辑器目测确认）；方块格，配方形格位 |

**④ 按钮精灵（PaperSprite，九宫格拉伸件）**

| 资产 | 源图尺寸 | 适用 |
|---|---|---|
| UGC_Btn_Yellow_png / ugc_btn_huangse_png | 1024² | 金色主按钮（确认/购买大按钮） |
| ugc_btn_huaniu_png | 1024² | 金钮扣样式 |
| Team_btn_LV3_huangse_png | 512² | 选中态 Tab/页码（金） |
| Team_btn_LV2_huise | 256² | 普通态 Tab/页码/次级按钮（灰） |

**⑤ 框/选中/勾选/圆底（PaperSprite）**：`UGC_Icon_kuang_png` / `UGC_Icon_xuanzhong_png` / `UGC_gouxuan_{1,2}` / `UGC_BG_dikuang_png` / `UGC_Bg_Round_png`（均 1024² 源图，九宫格用）

**⑥ 货币/角标（PaperSprite）**：`UGC_Icon_jinbi_png`（金币）1024²、`UGC_Icon_jiaobiao_02` 1024²（⚠ jiaobiao_01 不存在）

**⑦ 进度条框（PaperSprite）**：`UGC_Bg_ProgressBar_01~03` 1024² 源图

**⑧ 头像框（Texture2D）**：`AvatarFrame_Base` / `AvatarFrame_Advanced_Golden` 均 512×512，`/Game/Arts/UI/TableIcons/AvatarFrames/`

**⑨ 图标库**：技能 `Icon_Skill_N` **128×128** 编号制（§5.1）；天赋 `Escape_Talent_icon_*` 尺寸未实测，用前按姿势 5 测

**用法**：plan-design 资产选型时优先从本清单取（已探活+已知尺寸，选型表直接写"实测 W×H vs 控件 W×H，比例差 X"）；清单外资产照姿势 5 现测。

---

## 6. 动画（AnimSequence）

| 用途 | 资产 | 路径 | 备注 |
|---|---|---|---|
| **开箱动画** | `SupplyBox_open` | `/Game/Mod/Escape/Art_Player/Scenes/SupplyBox/Anim/` | 官方撤离开箱动画，注册表可直接引用 |
| 物品动画 | 目录 `美术资源/动画/物品动画` | — | search_game_assets 浏览 |
| 玩家动作 | 目录 `美术资源/动画/玩家动作` | — | 同上 |

缺口 ⚠：旗帜飘动、宝箱双 Mesh 切换动画（§4.1 双状态模型是"换 Mesh"方案，非骨骼动画）。

---

## 7. 功能物件蓝图（/Game/资源/功能物件/）

目录即选型（中文目录，search_game_assets 按名搜）：

`传送器` / `吊索` / `大屏幕` / `孔明灯` / `宝箱盒` / `拾取物蓝图` / `水体` / `水滑梯` / `电梯` / `秋千树` / `空投箱` / `竞速赛` / `过山车` / `道具桌` / `钓鱼区` / `防御塔` / `骰子` / `UGCavatar展示`

## 8. 引擎内置功能件（零美术成本）

| 件 | 值 | 状态 |
|---|---|---|
| 交互按钮 UI | `/Game/Arms_PlayerBluePrints/Other/BP_ClickButton.BP_ClickButton_C` | ✅ 实测 |
| 掉落组件 | `UGCPresetCommonDropItemComponent`（StartDrop 三参） | ✅ 实测 |
| 引擎物品 ID | 601006/601004/602004/101004/103004 ✅；601015 ❌ 无配置 | ✅ 发奖实测 |
| 天空盒枚举 | ESkyboxType：晴朗0/夏日1/夜晚黄昏2/雨天3/雪天4/沙尘暴5/极光6/流星雨7 | ✅ |
| 交互物标准模板 | BP_TreasureChest v2.1（四态/双模型/双粒子/读条/发奖），样本入库 official-samples | ✅ PIE 全链 |

## 9. 数据表（/Game/CSV · 源表在 xls/Back_Csv）

常用：`BattleItem`（战斗物品）/ `ItemDesc` / `ItemClient` / `ItemsBoxDataTable*`（宝箱掉落表族，含 KG/LostTomb/TWMY 变体）/ `TeleportPoints` / `Map` / `BuildingActorTable` / `WeaponBPTable` / `Tool` / `GrenadeSortPriority` / `DeadlistAndBox`。

## 10. 维护协议

1. 每次做完新交互物，把**实际用到**的资产回填对应表（含验证状态：注册表存在 ✅ / PIE 行为验证 ✅✅）
2. 未验证路径禁止入表——本表当前所有路径均为注册表实测存在（✅），仅宝箱开合可动性、旗帜动画等待 PIE 行为验证
3. 检索不到时的上报格式：用途 + 已搜过的关键词 + class_filter，不要静默放弃
4. 已知缺口清单：旗帜飘动动画 / 宝箱骨骼动画 / 文生 3D 导入链路

---

## 11. 示例玩法套装速配表（对照需求清单 v1，全项注册表验证 ）

### 宝箱套装 🎁

| 部件 | 资产 | 路径 |
|---|---|---|
| 常驻光效 | `P_BOX01_light_02`（宝箱光效1=常驻） | `/Game/Arts_Effect/ParticleSystems/Share/` |
| 开盖光效 | `P_BOX01_light_open_{01~03}`（宝箱光效2~4） | 同上 |
| 金光 | `P_box_glow_01`、`P_box_light_{01~04}`（宝箱金光1~5） | 同上 |
| 开启特效 | `P_Cg22_Baoxiang_{Nor常驻, Start开启, Dis消失}`（宝箱特效1~3） | `/Game/Actor_Timeliness/CG022_JumpHappy/Atr_Effect/Particles/` |
| 箱体 | 开合对 `CG027_SummerPark_{Treasure, Treasure_Open}`（§4.1）；掉落箱 `Ammo_DropBox{,_011}` | §4.1/§4.3 |
| 开箱动画 | `SupplyBox_open` | §6 |
| 金币 | Mesh `ShootingPark_Gold`；PaperSprite `LOBBY_icon_jinbi_64x64_png` | `/Game/Arts_Scenes/Shooting_Range_Park/Objects/`、`/Game/UGC/UMGTemplate/ResultsUI/Frames/` |
| 交互逻辑 | 拾取物蓝图（§7）+ BP_TreasureChest v2.1 模板（§8） | — |

### 空投套装 📦

| 部件 | 资产 | 路径 |
|---|---|---|
| **空投箱 BP** | `BP_UGCAirDropBox`（UGC 专用 ⭐）、`BP_AirDropBox`（主线） | `/Game/UGC/UGCGame/`、`/Game/BluePrints/Airborne/` |
| 空投飞机 | `BP_AirDropPlane` + 音效 `CarePackage_Aircraft` | `/Game/BluePrints/Airborne/`、`/Game/WwiseEvent/Directing/` |
| 空中烟雾 | `P_CarePackage_actor{,_02}`（空投烟雾1/2） | `/Game/Arts_Effect/ParticleSystems/Share/` |
| 落地反馈 | `P_CarePackage_djf01`落地烟、`P_CarePackage_Flare_orange_01`信号火焰、`P_CarePackage_RaiseUp_01`聚光灯、`P_CarePackage_Smoke_orange_01`信号烟雾 | 同上 |
| 箱体模型变体 | `SM_Airdrop_Box01~05` | `/Game/Actor_Timeliness/CG023_Airdrop_Festival/Arts_Scene/` |

### 传送门套装 🌀

全部齐：传送器目录（§7）+ `P_MiniGames_Door_01~10` 四色门（§2.1）+ 出现/消失 `P_Montage_{01,02}`（§2.2）+ BP_PortalNode 官方样本。

### 出生/复活套装 🚩

| 部件 | 资产 | 路径 |
|---|---|---|
| 出生点 BP | `BP_STPlayerStart`（主线）、**`BP_ClassicTCBornPoint`（经典团竞 UGC ⭐）** | `/Game/BluePrints/Player/PlayerStart/`、`/Game/UGC/UGCGame/GameMode/ClassicTeamCompetition/` |
| 复活标记 | `P_Cover_OpenIdle`信标光柱 + `P_UGC_DropLight_*` 七色（§2.1） | — |
| 阵营旗 | §4.2 | — |

### 训练靶场套装 🎯

| 部件 | 资产 | 路径 |
|---|---|---|
| 靶子 | `Outside_Target_{010, 02, 03, 08}`（靶子1~4）、`Dynamic_ShootingRange_Target05`、`shooting_range_Screen` | `/Game/Arts_Scenes/Meshs/Objects/`、`/Game/Arts_Scenes/Shooting_Range_Park/Objects/` |
| 枪靶 | `Savage_Wood_Target_01`、小鸡枪靶 `CG010_GZchickHitIcon01~04` | `/Game/Arts_Scenes/_Savage/Objects/`、CG010_NewYear |
| 靶场建筑 | `Dynamic_ShootingRange`（整建筑） | `/Game/Arts_Scenes/Shooting_Range_Park/Buildings/` |
| 命中反馈 | `P_Baseball_{jizhong击中, huikan挥砍}_01`（§2.1）+ 击球特效目录 `美术资源/特效/击球` | — |
| 补给桌 | `道具桌`（§7） | — |

注：靶子为静态 Mesh，"可击倒/计分"需 Lua 倒塌/计分逻辑配合。

### 营地/安全区套装 ⛺

| 部件 | 资产 | 路径 |
|---|---|---|
| 篝火 | `P_bonfire_01`（§2.1）+ 音效 `Play_Character_Supplies_{FireLoop燃烧, FireEnd熄灭}` | `/Game/WwiseEvent/ColdMode/` |
| **治疗地砖** | `Healing_FloorTiles`（UGC 专属 ⭐） | `/Game/UGC/Arts/Scene/` |
| 治疗光环 | `P_MedicSoldier_djf01`、`P_Repository_Buff_Treatment_01`（§2.1/2.2） | — |
| 灯/围挡 | §4.3（路灯/火炬/灯塔/路障/铁丝网围栏门） | — |

### 特征件核对

| 特征 | 结果 | 路径 |
|---|---|---|
| 拾取光柱 | ✅ | §2.1 七色 DropLight |
| 旗帜 | ✅ | §4.2 |
| 金币 | ✅ | 见宝箱套装 |
| 检查点 | ✅ `ShootingPark_CheckPoint_2` | `/Game/Arts_Scenes/Shooting_Range_Park/Objects/` |
| 加速带 | ✅ `PopKart{AccelerateArea, JumpArea, JumpArea2}`（BP）+ 模型 `CG010_IP_CRK_{Diving, Speedup}` | `/Game/Arts_Timeliness/CG010_IP_CRK/` |
| 传送带 | ✅ **`UGC_Proc_ConveyorSpline`（UGC 专用样条传送带 ⭐）**、雪地 `BP_DO_CF_Conveyorbelt_{01,02}` | `/Game/UGC/ConveyorBelt/`、`/Game/Arts_Scenes/_DihorOtok/Buildings_BP/` |
| 爆炸物 | ✅ 燃气罐 `PropaneTank`；储油罐1~4 `Fuel_{Storage_02, Storage_03, Container_01}` + `Metall_Barrel` | `/Game/Arts_Scenes/{Meshs/Objects, Desert/Objects}/` |
| 掉落箱 | ✅ `Ammo_DropBox` + 游荡者掉落箱 `ST_Zombie_DropBox` | `/Game/Arts_Scenes/Meshs/Objects/` |
| 雾/烟/火/暴风雪 | ✅ 火焰/烟雾（§2.2）；暴风雪 `P_Blizzard_{01,02}` + 天气曲线 `Common_SnowStorm01_Curve` | `/Game/Arts_Effect/ParticleSystems/Rain/`、WeatherV2 |
| 风车 | ✅ 大型 `Borderland_HS_windmill`、山谷 `DO_HS_Unique_WindMill_01`、雪地 BP `BP_DO_HS_Unique_WindMill_01`、UGC 扇叶 `Windmill_Blade01` | `/Game/Arts_Scenes/_Borderland/Borderland_Buildings/`、`/Game/Mod/FourMaps/Arts_Scenes/Building/`、`/Game/UGC/Mesh/` |
| 防御塔 | ✅ | §7 |

### 命名勘误（对照需求清单原文）

- "宝箱光效1~4"：1 是常驻光，2~4 是**开启后**光——别全挂常驻
- "空投烟雾1/2"+落地/信号/聚光灯：全在 `Share/` 的 `P_CarePackage_*` 族，一套齐
- "靶子1~4"= `Outside_Target_{010,02,03,08}`（编号不连续，注意 010）
- "游荡者"族整条撤离僵尸生产线都在 `/Game/Arts_PlayerBluePrints_PVE/escape/`（BP/动作列表/AI/模型全套），做怪物可直接参考

---

## 12. 主线 /Game/ 资产可用性分级（实证）

> 问题：主线资产 UGC 工程能不能直接引用？要不要配置映射表？
> 结论：**能直接引用，玩家侧无需配置任何映射表**；但资产按"官方开放程度"分三档，稳定性不同。

### 机制（实证链路）

1. **引用即打包**：UGC 工程蓝图/配置引用的主线资产，发布导出时自动写入工程根 `ReferenceAssetList.txt`，平台 cook 按清单打包（反证：清单为空→发布物缺资源 EXP-002；清单配 ObjectPath→cook 崩 EXP-005——说明这就是主线资产进包的正道）
2. **活证据 A**：MONSTER 工程的 `ReferenceAssetList.txt` 实测含 2 条主线资产（`/Game/Actor_Timeliness/CG023_NPC/.../SK_FullbodyNPC_*`），该工程 PIE 全链验证通过
3. **活证据 B**：官方模板四件套本身就引用主线资产——UI 工程 `UGCPlayerController.DefaultHUDClassPath → /Game/BluePrints/Core/BP_BattleRoyaleHUD_C`、`UGCPlayerPawn.RealDeathSound → /Game/WwiseEvent/...`、`UGCGameMode.VehicleClassPath → /Game/BluePrints/Generator/...`、`UGCGameState.DamageTypeTablePath → /Game/CSV/DamageTagConfig`。**官方模板如果不让引主线资产，UGC 工程根本跑不起来**
4. **DefaultUGCAssetRemapping.ini 的真实作用**（trunk P4 管理，`UGCProjectManager::ValidateProjectAssets` 校验）：是**官方→UGC 的预开放资产池**（路径重映射到编辑器的中文分类视图：美术资源/资源/角色资源/表格），**不是**"玩家工程引用主线资产的许可表"。玩家侧不需要配任何表；记忆中"要配映射表才能用"方向反了
5. 磁盘上未挂载的 uasset（如部分 CG030 模型）确实不能直接用 → 走 UAsset Browser 文件级导入或 ue-to-ugc-asset-converter 搬运变自有资产

### 三档稳定性分级

| 档 | 范围 | 稳定性 | 本目录资产归属 |
|---|---|---|---|
| **A 档 · 官方开放池** | 中文分类视图四分区（`美术资源/`、`资源/`、`角色资源/`、`表格/`）+ `/Game/UGC/**`（Repository/Effect/UGCGame/UMGTemplate/UITemplate/UGCGame） | 高：映射表策展 + 官方模板大量引用 + 官方维护 | 特效 §2 全部、音效 §3、图标 §5、WBP 模板 §5.5、功能件 §8、空投/出生点/治疗地砖/传送带/靶场 |
| **B 档 · 主线常驻内容** | `/Game/Arts_Scenes/`、`/Game/Arts_Effect/`、`/Game/Arts/UI/`、`/Game/BluePrints/`、`/Game/WwiseEvent/`、`/Game/CSV/`、`/Game/Mod/Escape*/` | 中高：常驻玩法内容，主线随版本迭代可能变动，无官方 UGC 承诺 | 宝箱模型 §4.1、旗帜 §4.2、木箱油桶路障 §4.3、篝火音效、天赋图标（/Game/Mod/）、开箱动画 |
| **C 档 · 限时活动资产** | `/Game/Arts_Timeliness/`、`/Game/Actor_Timeliness/` 各 CG 系列深处（CG011 宝箱、CG022 特效、CG027 开合宝箱、CG010 加速带、CG023 空投模型等） | 低：活动资产可能随版本下架/改名/换依赖 | 宝箱主题变体、靶子1~4、风车、暴风雪（部分在 A/B 档有替代） |

### 使用建议

1. 玩法核心件（每次发布都要在的）优先 A 档；B 档可用；C 档仅用于一次性活动玩法，且发布前必须 PIE + 发布验收双验证
2. 引用了 C 档资产后，主线版本更新可能导致引用失效（表现：发布物资源缺失/加载告警）——把 C 档引用集中在少数 Prefab 蓝图里，方便整体替换
3. 关键资产可用 UAsset Browser 文件级导入（Direct Copy + 依赖修复）变成本项目资产，彻底解除主线迭代风险；代价是失去官方更新 + 增大工程包体
4. 发布验收必做：导出后检查工程根 `ReferenceAssetList.txt` 是否包含所引主线资产路径（防 EXP-002 型静默缺失）

### 12.5 当前工程资产分区实测地图（aitest， search_game_assets + load_object 实测）

> 中文分区 = 聚合视图（display_path），英文 = 真实可 load 路径。检索关键词用中文长前缀防子串污染。
> 量数：total 为注册表全量（truncation message 的 Total），类型分布为 500 采样统计。

| 中文分区 | 资产量 | 主要英文真实路径 | 类型分布（top，采样内） |
|---|---|---|---|
| 美术资源/模型 | 4675 | `/Game/Arts_Scenes/{Meshs, _Baltic, Meshs_BP}` | Blueprint 283 + StaticMesh |
| 美术资源/特效 | 1050 | `/Game/Arts_Effect/ParticleSystems`(488)、`/Game/Actor_Timeliness/CG022_JumpHappy` | ParticleSystem |
| 美术资源/动画 | 995 | `/Game/Arts_Player/Characters` | AnimSequence 312 + AnimMontage 186 |
| 美术资源/图标 | 690 | `/Game/UGC/Repository`(160)、`/Game/Arts_Timeliness/GameMode`(138)、`/Game/Mod/PVE_Nian_Common`(84)、`/Game/Arts/UI`(73) | Texture2D |
| 美术资源/材质 | 225 | `/Game/UGC/Materials`(126)、`/Game/Arts_Effect/Materials` | MaterialInstanceConstant 161 + Material 43 |
| 美术资源/地形贴图 | 169 | `/Game/UGC/Repository` | Texture2D |
| 美术资源/绿洲世界钓鱼 | 181 | `/Game/Actor_Timeliness/CG022_Fishing` | SkeletalMesh 59 + AnimSequence 44 |
| 美术资源/技能 | 21 | `/Game/UGC/UGCGame` | ParticleSystem |
| 美术资源/字体 | 4 | `/Game/UMG/Fonts` | Font |
| 表格 | 6 | 物品表/道具箱生成表格/道具生成表格1/2/载具生成表格/UGCTips表 | DataTable |
| 角色资源/人形怪物 | 3606 | `/Game/Arts_Player_PVE/Monster`(327)、`/Game/Arts_PlayerBluePrints_PVE/escape`(29) | AnimSequence 214 + AkAudioEvent 70 + Blueprint 43 |
| 角色资源/主角 | 29 | `/Game/Arts_Player/Characters`、`/Game/BluePrints/Core` | Blueprint 15 + SkeletalMesh 6 |
| 资源/UI资源 | 870 | `/Game/Arts/UI`(155)、`/Game/UGC/UMGTemplate`(148)、`/Game/UGC/UITemplate`(78)、`/Game/BluePrints/ControlInput`(54)、`/Game/UGC/Materials`(24) | PaperSprite 211 + WBP 159 + Texture2D 67 + MIC 47 |
| 资源/物品 | 8183 | display 前缀 `/Game/资源/物品`（icon 图/贴图族） | — |
| 资源/音效 | 615 | `/Game/WwiseEvent/{Vehicle(105), Ambient(80), Build, Character_Occupation}` | AkAudioEvent 490 |
| 资源/功能物件 | 653 | `/Game/UGC/UGCMobile`(425)、`/Game/UGC/Arts`(45) | AnimSequence 218 + ParticleSystem 128 |
| 资源/地图 | 307 | display 前缀 `/Game/资源/地图` | — |

> WBP 成品件加载实测 **26/26 OK**（UITemplate 商店套件 / ControlInput 控制面板 / UGC BluePrint 3DUI 家园件 /
> UMG UI_BP 排行列表等，姿势 = `UGCWidgetBlueprint` + `hit['path']`）。

---

## 13. 英雄选择/卡片网格类 UI 配方（LoL 选人风格， 全件对照）

### 结构骨架（根布局铁律版）

```
CanvasPanel (Root, stretch-full)
├── Image 全屏暗底 (ZOrder=-1)
├── 左侧分路栏 (left-stretch ~180px)
│  └── VBox: 标题项 + 4×分路卡片 [Button + 图标(Image) + 名称(Text) + 副标题(Text 灰)]
├── 中央区
│  ├── Text 标题「选择你的英雄！」+ Text 数量
│  ├── HBox Tab 行 ×6 [Button + Text，选中态换黄底精灵]
│  ├── UniformGridPanel 英雄网格 5×4（动态 N → 空容器 + 运行时 CreateWidget 子 WBP，铁律 8）
│  │  每格 = 子 WBP HeroCard: 头像(Image) + 品质框(Image) + 等级徽章(Overlay: 圆底+Text) + 名字(Text)
│  └── Button 锁定（底部居中大按钮：黄底精灵拉伸 + Text）
├── 右侧详情栏 (~250px)
│  └── 名字(金字 Text) / 标签 HBox×2 行 / 技能网格(圆底+图标) 3+2 / 技能描述(Text 块)
├── 左下 HBox 小按钮族（Ingame_ActivityBtn_Icon）
└── 右下 HBox 筛选标签 [中][单]
```

### 资产对照（全 A 档）

| 部件 | 资产 | 目录章节 |
|---|---|---|
| 全屏暗底 | `UGC_Map_1056x376`（加半透明 tint）/ `UGC_Mapl_Transparent` | §5.3 |
| 英雄头像（占位） | `T_icon_touxiang_{man, girl}`；正式换 `Icon_Skill_N` | §5.1 |
| 格子框（普通/选中金） | `Market_Image_ItemQuality5` / `Market_Image_ItemQuality8`，或精灵 `UGC_Icon_{kuang, xuanzhong}_png` | §5.2 |
| 等级徽章 | `TeamLevel_64_05` 系列，或 `UGC_Icon_jiaobiao_01~04` + Overlay(Text 数字) | §5.1 / §5.6 |
| 圆形底（技能图标/徽章） | `UGC_Bg_Round_png` | §5.6 |
| 锁定大按钮 | `ugc_btn_huangse_png` / `UGC_Btn_Yellow_png` 拉伸 + Text「锁定」 | §5.6 |
| Tab 底（普通/选中） | `Team_btn_LV2_huise_png` / `Team_btn_LV3_huangse_png` | §5.6 |
| 头像框（左栏卡片圆头像） | `AvatarFrame_{Base, Advanced_Golden}` | §5.1 |
| 标签/横条底 | `ZY_img_BG{hongse, lanse}`、`UGC_Map_377x57` | §5.3 |
| 左下小按钮族 | `Ingame_ActivityBtn_Icon`（Icon_Camera/Icon_tuichu/Asian_Icon_Toupiao 等 30+） | §5.1 |
| 人气/金币 | `UGC_Icon_jinbi_png` / `Icon_Skill_26` | §5.6 / §5.1 |
| 格子结构参考 | `General_ShopItem_UIBP`（图标+框+文本标准格子） | §5.5 |

### 真缺口（目录内无，兜底方案）

| 缺口 | 兜底 |
|---|---|
| 分路小图标（单人/打野/中路类 MOBA 分路） | `Icon_Skill_N` 顶位或自绘上传；主线和平精英体系无分路图标 |
| 英雄半身像/皮肤立绘 | LoL 素材版权不可用；占位 `T_icon_touxiang_*` 或项目自制 |
| 菱形异形大按钮 | 黄底精灵拉伸 + 文字；或图集 `/Game/Arts/UI/Atlas/`（316+ 精灵）搜"按钮"再筛 |

### 拼装要点

1. 英雄网格数量动态 → 空容器 + 运行时 CreateWidget，HeroCard 拆子 WBP（重复 UI 决策铁律 8）
2. Tab/卡片/锁定点击层必须是 Button，图标与文字 `HitTestInvisible`（可交互层铁律）
3. 选中态 = 换品质框 Image 的 brush 或叠加 `UGC_Icon_xuanzhong` 精灵，不要做两套控件
4. 右侧详情联动：点格子 → 填右侧字段（名字/标签/技能/描述），数据源走 DataTable 或 Lua 配置表
