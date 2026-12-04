# 编辑器配置通用踩坑（精选条目化）

> 面向 workbuddy 纯推理模式：本文件收录对「编辑器配置步骤说明生成」有约束力的
> 通用规则与参数规范。全部为实测结论，非推断。

---

## C. 属性集（ga_*）通用规则

- 所有 API 在 `ue` 模块下（无独立 `game_attribute` 模块）
- dict/list 参数必须 `json.dumps()` 序列化；输出始终 JSON 字符串
- 属性名**全局唯一**（跨所有 group + native）
- `description` 必填（底层强制非空）
- 属性类型只有 `'float'` 和 `'int32'`（bool 用 int32 0/1 代替）

---

## D. 物编资产创建参数规范（objed_create_asset）

> 实测修正：① **Skill 编辑器的 asset_type 只有 `技能`/`抛体`/`Buff`/`区域` 四种——
> 没有 `法术场`**（法术场属"区域"，传 `法术场` 报 not found 并列出 Available）；② **返回值 = 完整资产路径**；
> ③ **落盘位置由物编系统管理**（如 DataTable→`Asset/Data/Table/`、自定义表→`.../Customized/`、Buff→`Asset/Blueprint/Prefabs/Buffs/`），
> 与文档早先假设的 `/Asset/DataTable/` 不同。

| 资产类型 | EditorType | AssetType | 示例 |
|---------|-----------|-----------|------|
| 主动/被动技能 | `'Skill'` | `'技能'` | `('Skill', '技能', '选取技能模板', 'SK_Fire')` |
| Buff | `'Skill'` | `'Buff'` | `('Skill', 'Buff', '空模板', 'BF_Speed')` |
| 抛体 | `'Skill'` | `'抛体'` | `('Skill', '抛体', '导弹', 'Proj_Fire')` |
| 法术场/区域 | `'Skill'` | `'区域'` | 实测 `'法术场'` 报 not found（Available: 技能/抛体/Buff/区域） |
| 数据表 | `'DataTable'` | `'功能表格'` | `('DataTable', '功能表格', '掉落表', 'DT_Drop')` |

> ⭐ **实测补充**：Skill 编辑器物编落盘位置——技能 `/Asset/Blueprint/Prefabs/Skills`（124 模板）、
> 抛体 `/Asset/Blueprint/Prefabs/Projectiles`（42 模板：导弹/RPG子弹抛体/燃烧瓶抛体/手雷抛体…）、
> Buff（26 模板）、区域（16 模板）。`asset_name` 必须英文、字母开头；批量创建 ≤ 3。
> **打开/回读**：`objed_open_asset(name, type)` 延迟一帧生效——与后续写操作拆成两次调用；
> 物编资产**不是 UObject**，`ue.load_object` 回读报 `argument is not a UObject`——用 `objed_query_assets`
> 或 `pskill_get_*` 回读（技能域见 combat-skill 的 `editor-config-guide.md`）。

> ⚠️ **objed 会话内资产的保存**：`save_package()` 会报 "no file mapped to UPackage" 且**不落盘**——
> 会话内创建的资产须走 objed 保存通道（`ue.objed_save_asset`）；未保存的会话资产在被 GC 回收后
> 连 Toolset 都无法按路径寻址（Get/SetProperties 报 Failed to load object）。

---

## E. 通用写入范式（生成配置步骤时的硬约束）

> ⭐ **总原则（运行时验证定稿）：所有属性赋值一律优先走 ObjectToolset
> `SetProperties`——包括标量**（统一心智 + EditCondition/容器/子类/Tag 校验全生效 + 原子提交 + 失败明细）。
> 下表 E1-E4 的直赋姿势是守卫放行的**兼容路径**；新写法一律 Toolset（完整形态规范见
> `property-write-toolset.md`，含 §3 嵌套 JSON cookbook / §7 FAQ / §9 实测矩阵）。
> 低层 `ref()` / `set_field()` 绕过全部校验，仅作批量内存直写等确有需要时的备用（§5.2）。

| # | 规则 | 正确做法 | 错误表现 |
|---|------|---------|---------|
| E1 | 嵌套 Struct **链式直写** | `task.X.Y = v` | read-modify-writeback 静默失败，值未变 |
| E2 | FVector **整体赋值** | `box.BoxExtent = FVector(55,100,20)` | 分量写 `box.BoxExtent.x = 55` 静默失败 |
| E3 | FFloatGetter/FIntGetter 走 `.Value` | `path.InitialSpeed.Value = 1000` | 直接赋标量 `path.InitialSpeed = 1000` 无效 |
| E4 | FGameMagnitudeWrapper 走 `.Value` | `wrapper_ref.Value = 0.3` | 写 `.ValueA.Value` 不适用 Constant 类型 |
| E5 | TArray/Map/Set 走 Toolset **全量替换**语义 | `{"Effects": [...]}` 原子提交（改元素 = 读旧 + 规范化 + 拼新回写）。**边界（实测修正）**：标量数组增删 ✅ 正常；仅「instanced 元素含 ReadOnly struct 字段」时 ❌ → 改走**同尺寸 reassign**（见 `property-write-toolset.md`）。旧"取快照 → append → 赋回"受守卫拦，且快照不写回是 no-op |
| E6 | Instanced 子对象不能字符串直赋 | 编辑器内经 Instanced 子对象创建流程（如 Picker） | 直接赋字符串/类引用 → 不生效 |
| E7 | EditCondition 门控属性**两阶段写入** | 先开全部 gate → 再写全部值 → save → reload 读回 | gate+值交错写 → save 时静默回滚 |
| E8 | 操作后必须保存 | 单资产 `bp.save_package()`（对象方法，非 `ue.save_package`）；关卡用 `ue.helpers.save_current_level()`（`world.save_package()` 会跳过 dirty）；引擎 `/Game/` 下表/资产用 `ue.editor_save_all()` | 不保存/保存方式错 → 关闭编辑器后丢失 |
| E9 | 项目路径动态获取 | `ue.get_project_root()` | 硬编码项目名 → 换项目失败 |
| E10 | 新挂组件 RelativeScale3D 默认 (0,0,0) | 添加组件后显式设 `(1,1,1)` | 模型隐形 + 碰撞盒失效 |
| E11 | `add_component_to_blueprint` 后需编译 | 添加组件后立即 `ue.compile_blueprint(bp)`；⚠️ `add_*` 族 = 只创建不获取，二次调用产生重复组件 | 重复组件导致运行时异常 |
| E12 | FRotator 参数顺序 | `FRotator(roll, pitch, yaw)`，不是 (pitch, yaw, roll) | 旋转方向错误 |
| E13 | 一阶 Struct 修改：**Toolset 嵌套 JSON 优先** | `SetProperties(..., '{"BuffInfo": {"UIInfo": {"BuffName": "X"}}}')`；低层备用 = `cdo.BuffInfo.UIInfo.ref(); ref.BuffName='X'`（绕过校验，§5.2） | 不 ref() 直接写 → By-Value 副本被吞 |
| E14 | TArray\<Struct\> 低层通道悬空特例 | 快照里的**既有元素是活动内存活视图**，赋回时数组重分配使其悬空清零——赋回时既有元素必须按字段值**全新构造**（逐字段重填），不能复用迭代包装器；`TArray<UObject*>` 指针数组无此问题。⭐ **走 Toolset 不存在此坑**（同尺寸 in-place 复用、尺寸变化走增删 diff） | 字段变 None，下游消费即崩 |
| E15 | 蓝图 SCS 节点配资产引用必须写 ComponentTemplate | SCS 节点名带 `_GEN_VARIABLE` 后缀，找节点**本体**拿不到资产面——必须写 `node.ComponentTemplate.Template = ...`；写节点本体=假成功（不报错但不生效） | PIE 才暴露的隐形失效 |
| E16 | **RefPath 持久性铁律**（实测矩阵，四行完整版见 `property-write-toolset.md` §4） | ① `ue.new_object(...)` 创建的对象用 `{"RefPath": ...}` 挂 instanced 数组 → **保存后重载变 None，禁用**；② 同对象改用 `ref().set_field` 挂接 → ✅ 持久（低层备用）；③ instanced 数组新元素用 `{"InstancedClass": ..., "InstancedValues": {...}}` 内联创建 → ✅ 持久（**推荐**）；④ `RefPath` 引用**已持久化**的既有实例（如重排 C++ 侧创建的 action）→ ✅ 持久 | 违反 ① → 保存重载后静默丢数据 |
| E16b | **Toolset 顶层数组的歧义检查** | 一次调用里**"既改元素又改尺寸"会被歧义检查拒绝——分两次写**；追加 = 读旧 + 拼新 + 整体写回；同尺寸 instanced 元素走 in-place 复用，尺寸变化走增删 diff。**追加被歧义检查拒绝时改用含目标动作的官方模板派生**（实测 ✅/❌ 见 `property-write-toolset.md` §10.2/§10.3） | 一次调用混合操作 → 拒绝提交 |
| E16c | **`pskill_set_task_property` 传 `'()'` 清空数组 = 假清空** | 该通道传 `'()'` 会变成 **1 个空占位元素**——清空一律用 ObjectToolset 空数组 JSON：`{"Actions": []}`（struct 内数组：`{"ActionContainer": {"Actions": []}}`） | 数组残留空占位元素 |
| E16d | **Toolset 顶层 key 不支持点路径** | ObjectToolset 顶层 key 必须是属性名，嵌套字段写嵌套 JSON：`{"X": {"Y": ...}}`；报 `Property 'X.Y' not found` 即此因 | 想当然写点路径 → 失败 |
| E16e | **`success:false` 但无失败明细 = ValuesJson 语法错误** | 非法 JSON 解析失败暂无提示——先自查括号配对 | 排查方向跑偏 |
| E16f | **"Transaction was cancelled" 回滚提示是误导** | 无 `transaction_name` 参数时事务根本没开——ue_py 失败后资产可能已是**半改状态**，回读确认实际状态再决定重试（迁移后验证四步：①GetProperties 回读 ②保存后重载回读 ③逐条处理 `[ToolsetWarning]` ④不信回滚提示） | 误信"已回滚" → 带着半改状态继续跑 |
| E16g | **守卫级别与切档** | `MCPPropertyGuard`：2=Strict（默认，拦 Array/Set/Map/非内置 Struct/全部对象引用）/ 1=Legacy（放行类引用与 Map/Set，仍拦数组和普通对象引用）/ 0=Off。切换只在 **MCP Server Panel 下拉或编辑器控制台 `ugc.MCPPropertyGuard`**——`ue.console_exec` 在 4.18 不路由 CVar，**脚本里切不了档**。旧脚本应急可临时切 Legacy/Off，跑完切回 | 脚本里切档无效 → 误以为守卫关闭 |
| E17 | ⛔ **Python 构造 UGC Factory 实例必崩**（崩溃实证 ×4，含单参形式；崩溃日志确认） | `ue.new_object(ue.find_class('UGCEnumFactory'))` 与 `ue.new_object(fcls, None, name)` **均触发**引擎断言 `GIsEditor \|\| bCreatingCDO \|\| !CLASS_Abstract`（UObjectGlobals.cpp:3456）→ **UGCEditor 直接崩溃**。⚠️ Assert 弹窗确认 = `appError` 退出进程（无"继续运行"，Ignore All 无效）；⚠️ 崩溃栈含 python311.dll 帧 = 来自 ue_py 脚本。⇒ **不要在 ue_py 中构造任何 Factory/抽象类实例**；工厂类资产（Enum/Curve 等）改走 MCP AssetToolset（见 E18） | 编辑器崩溃，会话全丢 |
| E18 | ⛔ **Python `create_asset` 工厂资产路线不可用，创建改走 MCP AssetToolset**（2026-12-04 实测修正） | Python 第 4 参传 `None` 报 "Auto-supplying a factory is disabled in explicit mode"；显式传 Factory 实例 → 构造即断言崩溃（E17）。⇒ 非物编工厂资产（Enum/Curve/DataAsset/Material 等）用 `call_toolset` 走 `UGCAskQ.UGCAskQAssetToolset.CreateAssetWithFactory {FolderPath, AssetName, FactoryName, FactoryPropsJson}`；标准流：`ListCreatableAssetTypes` → `DescribeAssetFactory` → `CreateAssetWithFactory`（失败自动清理空包，可同名重试）。Python 侧仍只做查询（find_assets_by_class）/删除（delete_object(obj,True)，实测可用） | 前者报错无副作用；后者崩编辑器 |
| E19 | **PRV 计划守卫**（实测新增机制，文档此前未记载） | 任何 mutation 类 ue_py（setattr/save_package/create/delete/Toolset 写）**必须先 `ue_plan_submit` 拿 plan_id**，再 `ue_py {code/file, plan_id}` 执行；纯查询不需要。Plan YAML：intent + asset_path（禁 /Game/）+ mutations[]；plan_id 可复用（TTL 默认 15min，可传 ttl_seconds 到 3600）。违反 = warn（Observe 档）或拒绝（Enforce 档） | Observe 档输出 PRV VIOLATION 警告 |
| E20 | 编辑器**重启后 MCP 会话全部失效** | 客户端需在 MCP 面板重连 `UGC-AskQ`（旧会话 `Invalid or expired session`、资源通道 not found、崩溃后 `fetch failed`）。连接断开的三种表现层级：超时卡死 → 会话失效 → fetch failed（进程不在） | 反复调用只会继续失败，先重连 |

---

## F. 保存三分速查

| 场景 | 方式 | 说明 |
|------|-----|------|
| 单资产（蓝图/BT/DataTable） | `asset_obj.save_package()` | 对象方法 |
| 关卡（批量 spawn / 摆放后） | `ue.helpers.save_current_level()` | ⚠️ `world.save_package()` 会跳过部分子 actor dirty |
| 引擎 `/Game/` 下的表/资产 | `ue.editor_save_all()` | `save_package()` 失败——缺 `PKG_UGCProjectCreated` 标记 |
| 关卡+资产都改了 | 先 `save_package()` 再 `save_current_level()` | 顺序：先资产后关卡 |
| 物编会话内资产（改 CDO 后保存） | `objed_save_asset('资产名', editor_type)`——**传资产名，不传路径**（传完整路径报 `not found in any object editor`）；`bp.save_package()` 触发 HandleItemTable 同步真实 CDO 值 | 只对 objed 编辑器会话内资产有效 |
