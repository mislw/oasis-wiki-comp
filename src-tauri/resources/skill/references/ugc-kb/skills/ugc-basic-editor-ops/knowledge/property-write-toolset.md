# 属性写入规范：ObjectToolset 优先（setattro 直赋 → Toolset 迁移）

> **定位（全域单源）**：ue_py 编辑器脚本里"给某个属性赋值"怎么写，一律以本文为准。
> 各域 `editor-scripts.md` / `*-config.md` / `apply_*.py` 出现直赋示例时，引用本文并按本文改写。
> 本编辑器构建 `from toolset_proxy import ToolsetProxy` **可 import**。
> **配套踩坑**：`pitfalls.md`（写入异常与通用写入范式）。

---

## 0. 铁律（一句话）

**所有属性赋值一律优先走 Toolset**——包括标量。守卫（MCPPropertyGuard）当前仍放行标量/内置 Struct 直赋（兼容），
但 Toolset 路径提供校验、原子提交、失败明细与 warnings 通道，是全域统一推荐风格。

### 0.1 为什么标量也推荐走 Toolset

- **统一心智**：不用记"哪些类型能直赋"，一律 `SetProperties`
- EditCondition / 容器 / 子类 / Tag 注册校验对所有类型生效
- 多字段一次调用**原子提交**；失败有 `Failed: [...]` 明细 + converter 级 warnings
- 回读/审计走同一通道（`GetProperties`），行为可预期

### 0.2 守卫级别

| 级别 | 拦截范围 |
|---|---|
| `2` Strict（默认） | Array / Set / Map / 非内置 Struct / **全部对象引用**（含 Class/SoftObject/WeakObject） |
| `1` Legacy | Array / 非内置 Struct / 普通对象引用（类引用放行，不拦 Map/Set） |
| `0` Off | 不拦截 |

切换：MCP Server Panel → "Property Guard" 下拉，或编辑器控制台 `ugc.MCPPropertyGuard`。
> `ue.console_exec` 在 4.18 不路由 CVar 系统，**脚本里切不了档**——只能用面板或编辑器控制台。

### 0.3 不受影响的路径（不用迁移）

- 纯 Lua 脚本 / PIE 运行时逻辑（守卫只管编辑器 ue_py）
- `pskill_set_task_property`、`pskill_passive_add_action` 等 PythonExt 原生 API（C++ 内部写入，底层即 Toolset 管道）
- 非 MCP 环境的引擎内部 Python

---

## 1. 统一调用骨架

> ⚠️ **ToolsetProxy 方法只接受 kwargs（关键字参数）**——位置参数报
> `takes 0 positional arguments but N was given`（实测）。
> 正确：`ts.SetProperties(InstancePath=path, ValuesJson=json.dumps(values))`、
> `ts.GetProperties(InstancePath=path, PropertyNames="A,B")`、
> `ts.ListProperties(ClassPath=path)`。
> ⚠️ **寻址前提**：对象必须可从磁盘加载（已保存）。objed 会话内未保存的资产被 GC 后，
> Set/GetProperties 均报 "Failed to load object from path"——**创建后先保存再写**。
> 实测行为：错误字段 → `success:false` + Failed 列表 + `[ToolsetWarning]`；
> 未注册 Tag → 拒绝 + 指引 `ue.gameplay_tag_list()`；EditConst 字段（如 Buff 的 CurrentStackNum）→ 拒绝写入（合理）。

```python
from toolset_proxy import ToolsetProxy
obj_ts = ToolsetProxy('UGCAskQ.UGCObjectToolset') # 全名优先，裸名 'ObjectToolset' 兜底

# 写（kwargs 自动转 JSON 参数）
result = obj_ts.SetProperties(InstancePath=obj.get_path_name(), ValuesJson='{...}')
# 成功: {'setProperties': ['PropA', ...]}；失败: {'success': False, 'error': '... Failed: [...]'}

# 读（回读验证；TSet 回读也必须走这里——Python 读侧不支持 TSet）
props = obj_ts.GetProperties(InstancePath=obj.get_path_name(), PropertyNames='PropA,PropB')
all_props = obj_ts.GetAllProperties(InstancePath=obj.get_path_name()) # 调试全量读
```

- `InstancePath` 用 `对象.get_path_name()` 取（CDO 形如 `/<Proj>/.../BP_X.Default__BP_X_C`）
- **MCP 直调等价式**（无 Python 上下文时）：
 `call_toolset(toolset="UGCAskQ.UGCObjectToolset", tool="SetProperties", params='{...}')`
 —— `params` 必须是 **JSON 字符串**，两层都是字符串（ops-dictionary §2.2）
- ⚠️ Toolset 返回的属性名列表 **≠ 写入成功**——必须回读（见 §6）
- **warnings 必须处理**：非致命诊断（协议写法提示、Tag 未注册等）打印为 `[ToolsetWarning]`

> ⛔ **禁编排层逐条手工 `call_toolset` 试错**（定标）：脚本内 `ToolsetProxy` 循环重放 + 回读；
> `toolset_calls` 只留审计记录。参考实现 `tools/set_asset_properties.py`、`agent-profiles/tools/editor/schema_writer.py`。

---

## 2. 形态迁移对照（旧直赋 → 新 Toolset）

### 2.1 标量 / 枚举 / 布尔 / 字符串（含嵌套 struct 字段）

```python
# ❌ 旧（守卫仍允许，但统一改）：
task.Interval = 0.2
cdo.BuffInfo.MaxStackNum = 3
cdo.BuffInfo.UIInfo.BuffName = '杀戮急速'

# ✅ 新：一次调用原子写多字段
obj_ts.SetProperties(InstancePath=cdo.get_path_name(),
 ValuesJson='{"BuffInfo": {"MaxStackNum": 3, "UIInfo": {"BuffName": "杀戮急速"}}}')
```

### 2.2 内置 Struct（FVector / FRotator / FTransform 等）

```python
# ❌ 旧（守卫允许）：
item.AttackBoxRelativeLoc = ue.Vector(0, 0, 35)

# ✅ 新：JSON 对象形态
obj_ts.SetProperties(InstancePath=task.get_path_name(),
 ValuesJson='{"AttackBoxRelativeLoc": {"X": 0.0, "Y": 0.0, "Z": 35.0}}')
# FRotator: {"Pitch": .., "Yaw": .., "Roll": ..}
```

### 2.3 普通 UObject 引用（HardTemplate / Sound / Mesh / Montage 等资产指针）

```python
# ❌ 旧（被拦）：
task.HardTemplate = ue.load_object(ue.find_class('ParticleSystem'), '/Game/.../P_Fire_01')

# ✅ 新：「包路径.对象名」全路径字符串
obj_ts.SetProperties(InstancePath=task.get_path_name(),
 ValuesJson='{"HardTemplate": "/Game/.../P_Fire_01.P_Fire_01"}')
```

### 2.4 类引用（BuffClass / SkillClass / MobClass 等 TSubclassOf / UClass\*）

```python
# ❌ 旧（Strict 下被拦）：
action.AddBuffInfo.BuffClass = buff_bp.get_property('GeneratedClass')

# ✅ 新：「.ClassName_C」生成类路径
obj_ts.SetProperties(InstancePath=action.get_path_name(),
 ValuesJson='{"AddBuffInfo": {"BuffClass": "/<Project>/Asset/Blueprint/Prefabs/Buffs/BF_X.BF_X_C"}}')
```

### 2.5 TArray（写入 / 清空 / 重排）

```python
# ❌ 旧（被拦；快照不写回还是 no-op）：
cdo.ActionContainer.Actions = []
acts = cdo.ActionContainer.Actions; acts.append(x); cdo.ActionContainer.Actions = acts

# ✅ 新：全量替换语义，原子提交（任一元素失败数组保持原状）
obj_ts.SetProperties(InstancePath=cdo.get_path_name(),
 ValuesJson='{"ActionContainer": {"Actions": []}}') # struct 内数组清空
obj_ts.SetProperties(InstancePath=cdo.get_path_name(),
 ValuesJson='{"TestArr": [7, 8, 9]}') # 顶层数组写值
# 重排：读出当前实例 → 按新顺序用 RefPath 全量写回
obj_ts.SetProperties(InstancePath=cdo.get_path_name(),
 ValuesJson='{"ActionContainer": {"Actions": [{"RefPath": "%s"}, {"RefPath": "%s"}]}}'
 % (acts[1].get_path_name(), acts[0].get_path_name()))
```

- ⚠️ 数组是**全量替换**语义：追加 = 读旧 + **规范化** + 拼新 + 整体写回
 ——⚠️ **但仅当既有元素可无损回灌时才成立**：元素内含 `FFloatGetter`/`FPEMagnitudeWrapper` 等 wrapper 结构时，
 追加会被歧义检查拒绝 → 改用**含目标动作的官方模板派生**（实测见 §10.2 ✅ / §10.3 ❌）
- ⚠️ 同尺寸 instanced 元素走 in-place 复用；尺寸变化走增删 diff。
 **一次调用里"既改元素又改尺寸"会被歧义检查拒绝，分两次写**

### 2.6 TMap / TSet

```python
# ❌ 旧（被拦）：
cdo.ModeMap = {'key': 1}

# ✅ 新：Map 用对象 JSON；Set 用数组 JSON（自动去重）
obj_ts.SetProperties(InstancePath=cdo.get_path_name(), ValuesJson='{"ModeMap": {"key": 1}}')
obj_ts.SetProperties(InstancePath=cdo.get_path_name(), ValuesJson='{"TagSet": ["a", "b"]}')
```

### 2.7 Instanced 子对象创建

```python
# ❌ 旧（被拦）：
picker = ue.new_object(ue.find_class('PESkillTargetPicker_Sphere'), task_cdo)
picker.Radius.Value = 400.0
task_cdo.Picker = picker

# ✅ 新：一步创建+配置（自动正确 Outer 链）
obj_ts.SetProperties(InstancePath=task_cdo.get_path_name(),
 ValuesJson='{"Picker": {"InstancedClass": "/Script/ShadowTrackerExtra.PESkillTargetPicker_Sphere",'
 ' "InstancedValues": {"Radius": {"Value": 400.0}, "CampFilter": 6}}}')
# 已有实例的嵌套修改（不传 InstancedClass，in-place 复用）：
obj_ts.SetProperties(InstancePath=task_cdo.get_path_name(),
 ValuesJson='{"Picker": {"InstancedValues": {"Radius": {"Value": 500.0}}}}')
```

- `InstancedClass` 建议 **`/Script/Module.ClassName` 全路径**（裸短名依赖类已加载，易解析失败）
- 替换实例类时校验子类关系（如 `SelectTargets.Picker` 只收 `PESkillTargetPickerBase` 子类）

### 2.8 GameplayTagContainer / Tag 数组

```python
# ❌ 旧（被拦）：
task.TagGroups.ActiveTag = ['PawnState.Buff.Invincible']

# ✅ 新：
obj_ts.SetProperties(InstancePath=task.get_path_name(),
 ValuesJson='{"TagGroups": {"ActiveTag": ["PawnState.Buff.Invincible"]}}')
# Tag 必须已注册，否则整个属性被拒并收到 ToolsetWarning（指引用 ue.gameplay_tag_list Python API 查 tag 树）
```

---

## 3. 嵌套 JSON 形态 cookbook

```jsonc
// 标量/字符串
{"MaxStackNum": 3}
// struct 内字段（可多字段一次写）
{"BuffInfo": {"MaxStackNum": 3, "UIInfo": {"BuffName": "杀戮急速"}}}
// 内置 struct
{"AttackBoxRelativeLoc": {"X": 0.0, "Y": 0.0, "Z": 35.0}}
// struct 内数组（含清空）
{"ActionContainer": {"Actions": []}}
// instanced 对象数组（新建元素）
{"BuffInfo": {"BuffEffects": [{"InstancedClass": "/Script/ShadowTrackerExtra.PEBuffAttributeModify", "InstancedValues": {"TriggerTypeMask": 1}}]}}
// 数组元素引用既有实例
{"CustomActivateConditions": {"Conditions": [{"RefPath": "/AITest/...Default__X_C:Foo.PESkillCondition_0"}]}}
// struct 数组元素
{"BoxConfigsWithSocket": [{"AttackBoxSocket": "WeaponSocket_1", "AttackBoxRelativeLoc": {"X": 0.0, "Y": 0.0, "Z": 35.0}}]}
// 类引用
{"AddBuffInfo": {"BuffClass": "/<Project>/.../BF_X.BF_X_C"}}
// Tag 容器
{"TagGroups": {"ActiveTag": ["PawnState.Buff.Invincible"]}}
// Map / Set
{"ModeMap": {"key": 1}}
{"TagSet": ["a", "b"]}
```

---

## 4. 协议字段速查（别和 runner 私有协议搞混）

| 字段 | 用途 |
|---|---|
| `InstancedClass` | instanced 子对象的类（创建/替换） |
| `InstancedValues` | instanced 子对象的嵌套属性 |
| `RefPath` | 引用一个**已存在且已持久化**的对象/资产 |

> ❌ `$class` / `$ref` 是 **skill_lua_runner 的 lua-def 私有协议**，传给 ObjectToolset 会被当普通键静默跳过（并收到 ToolsetWarning）。两套协议不要混用。

> ⚠️ **RefPath 持久性铁律（实测矩阵）**：
> - `ue.new_object(...)` 创建的对象 → `{"RefPath": ...}` 挂入 instanced 数组：**保存后重载变 None（静默丢数据，禁用！）**
> - 同样对象改用 `ref().set_field` 挂接：✅ 持久（低层备用路径）
> - instanced 数组新元素用 `{"InstancedClass": ..., "InstancedValues": {...}}` 内联创建：✅ 持久（**推荐**）
> - `RefPath` 引用**已持久化**的既有实例（如重排 C++ 侧创建的 action）：✅ 持久

---

## 5. 例外与低层备用（不写进新文档的默认流程）

### 5.1 例外：独立 UScriptStruct 值构造（保持 `set_field`）

```python
# ✅ 不用改：构造"独立 struct 值"（尚无宿主对象路径），ObjectToolset 无法寻址
row = ue.UScriptStruct(ue.find_struct('UGCDropItemData'))
row.set_field('DropItemInfo', [item])
```

### 5.2 低层备用：`ref()` / `set_field()`

`ref()` / `set_field()` 不被守卫拦截（不走 `__setattr__`），但它**绕过 Toolset 全部校验**，
仅作低层备用（如批量内存直写性能场景），不作为新文档的默认流程：

```python
cdo.ActionContainer.ref().set_field('Actions', [])
```

### 5.3 ⛔ 已实测无效的"假装成功"（迁移时顺带清理）

- **struct 整体赋值**（`obj.Struct = other_struct`）：静默 no-op
- **数组快照改了不写回**（`arr = obj.Arr; arr.append(x)` 无赋回）：静默 no-op

### 5.4 ⚠️ "Toolset 写不动 → 退直写"是**回读判定**，不是预判例外（实测修正）

**旧结论作废**：曾写"非 Edit 属性（schema 只有 `[BPVisible]`）Toolset 一律写不动，保留直写"——
该结论源自刷怪点 `bNeedSpawnerManager` **单个字段**的观察，**不能泛化**。

** 实测反例**（工程 `AITest`，临时蓝图 + StaticMeshComponent，写入后 compile+save+重新 load 回读）：

| 字段 | schema 标记 | Toolset 结果 |
|---|---|---|
| `bReplicates`（CDO，BoolProperty） | `editable: false` + `blueprintVisible: true` + 无 `editCondition` | ✅ **写入成功且落盘**（回读 `true`） |

**正确规则**：
1. **不要预判**哪些字段"写不动"——先按 Toolset 写；
2. 判据永远是 **`GetProperties` 回读**（`setProperties: [...]` 返回名列表 ≠ 成功）；
3. **只有回读发现"返回成功但值没变"时**，该字段才退回直写 `obj.X = v` + `ue.compile_blueprint(bp)` + 再回读，
 并在交付说明里登记为**个案例外**（带字段名 + 实测证据），不要写成通用规律。

> 这条同时解释了为什么"假绿"警告仍然成立：`setProperties` 的返回名列表**不构成成功证明**，回读才是唯一判据。

---

## 6. 迁移后验证清单

1. **逐条回读**：写入点后用 `GetProperties` / 链式读验证（数组查元素数）
2. **保存后重载回读**：`bp.save_package()` / `AssetToolset.SaveAllDirty` → 重新 load → 再读。
 终极校验（防"内存里对但没序列化"）
3. **检查 warnings**：`[ToolsetWarning]` 逐条处理
4. **别信回滚提示**：ue_py 报错里的 "Transaction was cancelled" 在无 `transaction_name` 参数时是误导
 （事务根本没开）——失败后资产可能已是半改状态，回读确认再重试

---

## 7. FAQ

**Q：报错说 `Property 'X.Y' not found`？**
A：ObjectToolset 顶层 key 必须是属性名，不支持点路径——写嵌套 JSON：`{"X": {"Y": ...}}`。

**Q：报 `success:false` 但没有失败明细？**
A：多半是 ValuesJson 语法错误（少括号）。非法 JSON 解析失败暂无提示——先自查括号配对。

**Q：老脚本急着跑，来不及迁移？**
A：面板把 Property Guard 临时切 `Legacy`/`Off`，跑完切回 Strict。
Legacy 放行类引用/Map/Set，仍拦数组和普通对象引用。

**Q：`pskill_set_task_property` 还能用吗？**
A：能，它走 C++ 内部 Toolset 管道。注意它传 `'()'` 清空数组会变成 1 个空占位元素——清空请用 ObjectToolset 空数组 JSON。

**Q：标量直赋还会报错吗？**
A：不会（守卫放行标量/内置 struct）。但新文档一律教 Toolset 写法——统一风格、享受校验。

**Q：`from toolset_proxy import ToolsetProxy` 报 ModuleNotFoundError？**
A：本仓库最新实测该模块**可用**；若在旧构建上失败，退 MCP 通道
`call_toolset('UGCAskQ.UGCObjectToolset', 'SetProperties', {...})`（`params` 为 JSON 字符串）。
历史上 -10 的"真机无此模块"记录只对当时构建有效，已过期。

---

## 8. 快速自检（改文档/脚本前跑）

在文档/脚本目录跑这些正则，命中即需迁移：

| 正则 | 命中含义 |
|---|---|
| `\.\w+(\.\w+)*\s*=\s*\[` | 数组直赋/清空 |
| `\.\w+\s*=\s*\{[^}]*\}` | Map 直赋 |
| `\.\w+(\.\w+)*\s*=\s*ue\.load_object` | 对象引用直赋 |
| `\.\w+(\.\w+)*\s*=\s*\w+\.get_property\('GeneratedClass'\)` / `\.GeneratedClass` | 类引用直赋 |
| `\.\w+(\.\w+)*\s*=\s*ue\.new_object` | Instanced 子对象创建赋入 |
| `\.\w+(\.\w+)*\s*=\s*ue\.UScriptStruct` | Struct 整体赋值（原本就是静默 no-op） |
| `cdo\.\w+(\.\w+)*\s*=` | **任意 CDO 标量直赋**——守卫允许，但建议统一改 Toolset 风格 |

> 不报错的旧写法不代表有效：struct 整体赋值、数组快照改了不写回，在旧体系里是**静默 no-op**——
> 迁移时顺带检查这些"假装成功"的代码。

---

## 9. 运行时实测基线（工程 `AITest`，UE4.18.1）

> **环境**：`ue_read status:` → ready；`ctx:` → ugc_project `AITest` / engine `ShadowTrackerExtra`。
> **方法**：建临时蓝图 `BP_TSMigrateProbe`（Actor 派生 + StaticMeshComponent SCS 节点）→ 逐形态写入 →
> `compile_blueprint` + `save_package` → **重新 `load_object`** → `GetProperties` 回读；测完删除临时资产。

### 9.1 ✅ 已证实（写入 → 保存 → 重载回读一致）

| 形态 | 字段（实测真名） | 结果 |
|---|---|---|
| 对象引用 | `StaticMesh` = `/Engine/BasicShapes/Sphere.Sphere` | ✅ 回读形态 `{"RefPath": "/Engine/BasicShapes/Sphere.Sphere"}` |
| 数组 | `ComponentTags` = `["TSProbeA","TSProbeB"]` | ✅ |
| 嵌套 struct | `RelativeScale3D` = `{"X":2,"Y":2,"Z":2}` | ✅ |
| 标量 | `StreamingDistanceMultiplier` = `3.5` | ✅ |
| **Map** | `DynamicInstancingParameters` = `{"KeyA":{"X":1,"Y":2,"Z":3,"W":1}}` | ✅ **值必须按目标 struct 值型给**；给裸 `1.5` 报 `Failed: [DynamicInstancingParameters]` |
| **清空对象引用** | `StaticMesh` = `null` | ✅ 回读 `null`；再写回路径亦 ✅ |
| CDO 数组 | `Tags` = `["TS_CDO_Tag_1"]` | ✅ |
| CDO 标量（`editable:false`） | `bReplicates` = `true` | ✅（见 §5.4，旧"非 Edit 属性写不动"结论作废） |

### 9.2 ✅ 已证实：守卫前提（整个迁移的立论基础）

```python
tmpl.ComponentTags = ['X'] # ❌ BLOCKED: Complex property 'ComponentTags' cannot be assigned directly.
 # In ue_py scripts use ToolsetProxy('ObjectToolset').SetProperties(...)
cdo.Tags = ['Y'] # ❌ BLOCKED（CDO 同样拦）
tmpl.StreamingDistanceMultiplier = 9.0 # ✅ NOT BLOCKED（标量放行——与迁移指引一致）
```

> ⚠️ **报错文案里的 `ToolsetProxy` 是裸名，必须显式 `from toolset_proxy import ToolsetProxy`**——
> `unreal_engine` 模块**没有** `ToolsetProxy` 属性。照抄成 `ue.ToolsetProxy('ObjectToolset')` 会得到
> `module 'unreal_engine' has no attribute 'ToolsetProxy'`（上报的真实误用案例）。
> 同理，报错里的 `call_toolset('ObjectToolset.SetProperties', ...)` 也不是真签名——MCP 侧是
> `call_toolset(toolset="UGCAskQ.UGCObjectToolset", tool="SetProperties", params='<JSON字符串>')`。

### 9.3 通道事实（写脚本时按这些来）

- **`ToolsetProxy(...)` 返回值是 `dict`**（不是 JSON 字符串）；MCP `call_toolset` 返回**字符串**。别对 ToolsetProxy 的返回值做 `json.loads`。
- `ToolsetProxy('ObjectToolset')` **裸名可用**（实测全名/裸名都可调用）；
 但 ⛔ **`describe_toolset` / `call_toolset` 必须用全名 `UGCAskQ.UGCObjectToolset`**——传裸名报 `Toolset 'ObjectToolset' not found`。
- ⚠️ **工具集自带的说明文本有误**：`list_toolsets` 描述里写 `{"instance": ..., "values": ...}`，
 但 `describe_toolset` 的 **JSON Schema 要求 `InstancePath` / `ValuesJson`（且 required）**——**以 schema 为准**。
- `SetProperties` 部分失败会 **`success:false` + 明细**：
 `{"success": false, "error": "... Failed: [X]. Successfully set: [A,B,C,D]"}`（失败明细可用 ✅）
- 回读数值会被**规范化**（写 `2.0` 读回 `2`；`3.5` 保持）——比对用容差，别用字符串等值。
- `GetProperties` 遇到**不存在/不可读**的字段名会**响亮报错**（不是静默空值）：
 `the following properties could not be read: Intensity`。
- CDO 写入时 PRV 会警告 `Writing to CDO without has_metadata('EditCondition') check`——
 EditCondition 门控字段仍须按 §5 走**两阶段**（先 gate 后值）。

### 9.4 选形态第一入口：`ListProperties` 的内建分类

`ToolsetProxy('UGCAskQ.UGCObjectToolset').ListProperties(ClassPath=...)` 每项含
`{name, type, classification, editable, blueprintVisible, editConst, editCondition, category}`；
`classification` 实测取值：`scalar:numeric` / `scalar:bool` / `complex:array` / `complex:struct` / `complex:object_ref` / `complex:map`。

> ⭐ **按 `classification` 选通道，比看 `type` 更贴近工具行为**——例：`TightBoundsOrigin` 的 `type=StructProperty`
> 但 `classification=scalar:numeric`（内置 struct 走标量通道）。
> 同时它是**"禁止猜属性名"的落地工具**：先 `ListProperties` / `GetClassSchema` 拿真名再写。

---

## 10. ⭐ InstancedClass / 数组操作实测基线（抛体载体）

> **载体**：`ue.objed_create_asset` 从官方模板派生（抛体`毒液`/Buff`空模板`/技能`选取技能模板`，`TmpProbe` 子目录）→ 测完**全部删除**。
> 结论按"**能做 / 不能做 / 替代路径**"三分，凡标 ✅ 的均为 **compile + save_package + 重新 load_object 回读** 通过。

### 10.1 ✅ 单值 Instanced 属性：换类 / 建实例 —— 完全可用

```python
ts.SetProperties(InstancePath=cdo.get_path_name(), ValuesJson=json.dumps({
 'MovementPathTemplate': {
 'InstancedClass': '/Script/ShadowTrackerExtra.ProjectileMovementPath_Penetrate',
 'InstancedValues': {'bRotationFollowsVelocity': False}}}))
```
实测：返回 `setProperties: ['MovementPathTemplate']`；**重载后**回读 `InstancedClass` 已是 `ProjectileMovementPath_Penetrate`，
**新类的专属字段 `MaxPenetrateCount` 自动出现**（默认值正确），写入的 `bRotationFollowsVelocity: false` 保留 → **持久化成立** ✅

> 这是"`InstancedClass` 内联创建"的**标准可用形态**：作用于**单个 InstancedObjectProperty**（不是数组元素）。

### 10.2 ✅ 数组「同尺寸改元素」—— 可用，但**必须先规范化回灌 JSON**

```python
el = ts.GetProperties(InstancePath=cp, PropertyNames='EffectList')['EffectList']
el = normalize(el) # ⭐ 关键步骤（见下）
el[1]['Effects'][0]['InstancedValues']['DamageValueWrapper']['Value'] = 88
ts.SetProperties(InstancePath=cp, ValuesJson=json.dumps({'EffectList': el}))
```
实测：返回 `setProperties: ['EffectList']`；save + 重载后 `Value == 88` ✅（数组尺寸不变）

**⭐ 规范化器（回灌前必跑；不跑则 wrapper 字段写不进去）**：

```python
ENUM_MAP = {
 'EPESkillValueCalculatorType_Constant': 0, 'EPEGetterType_Property': 0,
 'EProjectileMatchType_Any': 1, 'ApplyOnImpact': 0, 'ApplyOnHitPawn': 4,
 # …按 `ue_read queries=["enum:<EnumName>"]` 的真值补全
}

def normalize(v):
 """枚举字符串→int；删空 struct；删 'None' 字符串。⭐ 判空必须在递归之后。"""
 if isinstance(v, dict):
 o = {}
 for k, val in v.items():
 if isinstance(val, str) and val == 'None':
 continue
 nv = normalize(val)
 if isinstance(nv, dict) and not nv: # 空 struct 必须删（如 GameAttributeX:{}）
 continue
 o[k] = nv
 return o
 if isinstance(v, list):
 return [normalize(x) for x in v]
 if isinstance(v, str) and v in ENUM_MAP:
 return ENUM_MAP[v]
 return v
```

> **不做规范化的原样回灌会报**：
> `InstancedObjectConverter: InstancedValues field 'ActionDelayTime' failed to write ... (type mismatch or nested error)`
> **根因**：读出的 `FFloatGetter` / `FPEMagnitudeWrapper` 等 getter/wrapper 结构里含
> **空 struct（`GameAttributeX: {}`、`GameAttribute: {}`）与枚举字符串**，回灌不被 converter 接受。
> （实测：枚举→int 单独不够，**必须同时删空 struct**；`TriggerFunction: {"FunctionName": "None"}` 会因"先判空后递归"的顺序写错而残留 `{}`，故判空必须在递归之后。）

### 10.3 ✅ 数组「同尺寸重赋值（reassign）」—— **可用的替代姿势**（验证）

**尺寸不变**时，任意元素可**换类 + 设值**，且**保存重载后持久**：

```python
el = normalize(ts.GetProperties(InstancePath=cp, PropertyNames='EffectList')['EffectList'])
el[0]['Effects'][0] = { # 把元素 0 从 Audio 换成 Damage（数组长度不变）
 'InstancedClass': '/Script/ShadowTrackerExtra.ProjectileActionEffect_Damage',
 'InstancedValues': {'DamageValueWrapper': {'CalculatorType': 0, 'Value': 99}}}
ts.SetProperties(InstancePath=cp, ValuesJson=json.dumps({'EffectList': el}))
```
实测：`setProperties: ['EffectList']`；save + 重载后 `elem0_class = ProjectileActionEffect_Damage`、`Value = 99` ✅

> ⭐ **同尺寸是"改元素"的安全区**——不需要通过 "unchanged" 校验（那只在尺寸变化时生效）。
> **域内实践一致**：把"增删动作"改写成"**尺寸固定 + reassign 换类 + `bIsEnable=False` 禁用多余元素**"（母弹 EffectList 案的真实落地姿势）。

### 10.4 ⚠️ 数组「增删元素」的**准确边界**（对照实验）

**⛔ 先说结论，避免误伤**：数组增删**本身完全没问题**。实测对照（同一构建、同一工具）：

| 操作 | 元素类型 | 结果 |
|---|---|---|
| `Tags` **0→3 扩容** | `TArray<FName>` 标量 | ✅ `setProperties:['Tags']`，重载后 `["T1","T2","T3"]` |
| `ComponentTags` **0→2 扩容** | `TArray<FName>` 标量 | ✅ 重载后 `["C1","C2"]` |
| `Tags` **3→1 缩容** | `TArray<FName>` 标量 | ✅ 重载后 `["T1"]` |

**⇒ "增删不可行"的准确范围 = 数组元素是 **instanced 子对象**，且这些子对象含 **ReadOnly struct 字段**（如
`ProjectileActionEffectBase.ActionDelayTime` → `FFloatGetter.GameAttributeX` → `FGameAttributeContainer[ReadOnly]`）。
纯标量元素、或元素不含 ReadOnly 字段的数组，**增删正常**。

**为什么偏偏这一类堵死（机制）**：

1. 尺寸变化时 converter 走 **diff 路径**，要求既有元素"逐字原样"才能唯一确定插入/删除位置（否则报 `ambiguous`）；
2. 但元素是 instanced 子对象，converter 会把传入的 `InstancedValues` **整体回写**到该子对象；
3. 而读出来的 `InstancedValues` 里含 ReadOnly 字段（`GameAttributeX: {}`）→ **回写失败**；
4. 把该字段删掉/改写 → **判 "changed"** → 回到第 1 步的歧义拒绝；
5. ⇒ **"逐字原样"与"可回写"不可兼得** = 死锁。

标量数组不触发第 2~4 步（元素就是值本身，没有 ReadOnly 字段要回写），所以畅通。

---

**实测证据链**（逐步排除，非猜测）：

| # | 写法 | 结果 |
|---|---|---|
| 1 | **逐字原样回灌**（`GetProperties` 输出直接 echo）+ 末尾追加新元素 | ✅ **通过 "unchanged" 校验**（无歧义告警），但 ❌ 写失败：`InstancedValues field 'ActionDelayTime' failed to write on …Audio (type mismatch or nested error)` |
| 2 | 规范化回灌（枚举→int、**删**空 struct `GameAttributeX`）+ 追加 | ❌ `ArrayAdd: elements changed alongside the size change; insertion points are ambiguous` |
| 3 | 保留 key、空 struct 填默认值（含额外键 `NameCache`） | ❌ 同上（多余键 → 判 changed） |
| 4 | 只填**真实字段**（`AttributeName`/`DefinitionText`，等值空串） | ❌ 同上 |
| 5 | `{"RefPath": ...}` / `{"InstancedClass"+"RefPath"}` 身份引用既有元素 | ❌ 同样判 "changed" |
| 6 | 既有元素逐字原样 + 新元素**不带** `InstancedValues` | ✅ 过 unchanged，❌ 仍败于 `ActionDelayTime` 回写 |
| 7 | 缩容（`Effects` 3→1） | ❌ `ArrayRemove: elements changed alongside the size change; removed elements are ambiguous. To remove: pass ALL existing elements unchanged … with elements dropped` |

**⭐ 根因（关键）**：`ActionDelayTime` 是 `FFloatGetter`，其 `GameAttributeX` 是 `FGameAttributeContainer`，
而该 struct 的字段（`AttributeName`/`DefinitionText`）在 schema 里标 **`[Edit, ReadOnly, BPVisible, BPReadOnly]`**。
→ 读出时它是 `{}`；**回灌 `{}` 写不动（ReadOnly 字段不能写）**；而**删掉或改写它又会让元素被判 "changed"**。

**⇒ 尺寸变化（增/删）要求"所有既有元素逐字原样且可回写"，这两条在含 ReadOnly struct 的元素上不可兼得。**
这是**工具侧的边界/缺陷**，不是设计意图（提示文案本身明确描述了期望行为）——**建议反馈工具链侧**。

**⭐ 替代路径（按优先级）**：

1. **同尺寸 reassign**（§10.3 ✅ 已验证）——尺寸固定 + 换类 + 禁用多余元素
2. **模板派生**——用**已含目标动作**的官方模板 `objed_create_asset` 建资产
3. 编辑器 UI 手工增删动作

✅ **失败是原子的**：`success:false` + `Successfully set: []`，数组保持原样，**不产生半改脏数据**。
✅ **建实例前有字段名校验**（好消息）：`InstancedValues field 'X' not found on <Class> (pre-create check). Instance was NOT created.`
——字段名拼错会被**提前拒绝且不留垃圾实例**，可放心用 `InstancedClass` 试字段名。
