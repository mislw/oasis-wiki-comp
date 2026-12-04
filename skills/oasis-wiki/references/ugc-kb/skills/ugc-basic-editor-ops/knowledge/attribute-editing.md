# 属性集编辑器操作

> 属性集（GA）初始化/增删改/推导/公式配置的 ue_py Python 脚本。

---

## API 速查（22 个，均在 `ue.ga_*`）

| 类别 | API |
|------|-----|
| 只读(11) | `ga_list_groups` / `ga_list_formulas` / `ga_get_attrs(group,scope)` / `ga_query_attr(attr[,group])` / `ga_list_derived(group)` / `ga_get_derived_lua_info(group)` / `ga_get_formula(kind)` / `ga_get_formula_mask_options(kind)` / `ga_get_settings` / `ga_get_visitor_data` / `ga_export_lua` |
| 属性写(5) | `ga_add_attr(group,json)` / `ga_remove_attr(group,attr)` / `ga_modify_attr(group,attr,json)` / `ga_reorder_attrs(group,json)` / `ga_validate_attr(json)` |
| 推导+公式(5) | `ga_enable_derived(group,attr)` / `ga_disable_derived(group,attr)` / `ga_set_formula_mask(kind,val)` / `ga_set_formula_mask_flags(kind,json,mode)` / `ga_prepare_formula_lua(kind)` |
| 初始化(1) | `ga_init_group(group_name)` |

---

## 属性集初始化（新项目必做第一步）

```python
import unreal_engine as ue
# 幂等：已存在则静默返回
ue.ga_init_group('Character')
ue.ga_init_group('Weapon')
ue.ga_init_group('Vehicle')
```

> `has_blueprint=false` 时所有 ga_* 操作报 `GROUP_NOT_INITIALIZED`。

---

## 添加自定义属性

```python
import json
attr = {
 "name": "Defense", "type": "float", "default_value": 0.0,
 "min_value": 0.0, "max_value": 50.0,
 "description": "防御值",
 "attr_category": "Character", "enable_replicate": True, "support_derived": True
}
v = json.loads(ue.ga_validate_attr(json.dumps(attr)))['data']
if v.get('valid'):
 ue.ga_add_attr('Character', json.dumps(attr))
```

### attr_dict 必填字段

| 字段 | 必填 | 说明 |
|------|------|------|
| `name` | ✅ | 全局唯一（跨 group + native） |
| `type` | ✅ | 仅 `'float'` / `'int32'`（不支持 bool） |
| `description` | ✅ | 非空（底层强制） |
| `support_derived` | 建议 True | 否则后续 enable_derived 失败 |

---

## 启用推导属性

```python
ue.ga_enable_derived('Character', 'MoveSpeed', True)
# 自动注入 stub: GetMoveSpeed_Override(OriginalValue, Owner)
```

---

## 公式 Mask 配置

```python
# 按枚举名设置（推荐）
ue.ga_set_formula_mask_flags("damage", json.dumps(["Impact", "Magic"]), mode="set")

# 准备公式 Lua 文件
ue.ga_prepare_formula_lua("damage", ensure_stub=True)
```

---

## 常见错误码

| 错误码 | 原因 | 解决 |
|--------|------|------|
| `GROUP_NOT_INITIALIZED` | BP 未初始化 | `ga_init_group(group)` |
| `ATTR_DUPLICATE` | 同名已存在 | `ga_modify_attr` 或换名 |
| `NATIVE_READ_ONLY` | 原生属性禁止改 | 只能 C++ 侧修改 |
| `NATIVE_NOT_DERIVABLE` | 不支持推导 | 该属性设计上拒绝推导 |
| `ATTR_VALIDATION_FAILED` | 定义校验失败 | 看 `ga_validate_attr` 返回 |

---

## 关键规则

- 所有 API 在 `ue` 模块下：`ue.ga_*`
- dict/list 参数必须 `json.dumps()` 序列化
- 输出始终 JSON 字符串，用 `json.loads()` 解析
- 所有写 API 支持 Ctrl+Z 撤销
- `ga_enable_derived` 幂等（第二次返回 `stub_existed:true`）
- `ga_add_attr` 位置参数1 是**组名**——传属性名会报 `GROUP_NOT_INITIALIZED`（误导性极强，别当"缺组"去建组蓝图）

## 全局公式落地坑速查（实测）

| 坑 | 处理 |
|----|------|
| `ensure_stub` 生成的 stub 带官方 SignalHP 示例 | 示例引用工程不存在的属性，**直接用会算错**——整函数重写（脚本已自动判定并防覆盖用户实现） |
| 内置 5 组够用 | `AttributeGroupConfigs` 自带 Basic/Character/Weapon/Vehicle/Vehicle_Internal——玩家属性走 `Character`，**勿自建组蓝图** |
| 公式蓝图路径 | `ga_prepare_formula_lua` 自动创建 `Asset/Blueprint/Attributes/UGCGlobalDamageCalculation` 蓝图并登记 `GlobalDamageClassPath`，无需手配 ini |
| Mask 默认 255 全开 | 内置修改逻辑（衰减/部位/同营）全启用，按需 `ga_set_formula_mask_flags(kind, json, mode)` 收敛 |
| 公式内取攻击者 | `UGCGameSystem.GetPlayerPawnByPlayerController(UGCAttributeSystem.GetInstigatorFromContext(Context))` |
