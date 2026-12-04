# 资产浏览与搜索

> 按需读取：配置方案涉及挑选/引用动画/特效/模型/音效等表现资产时加载。
>
> **先查通用资产目录**（若运行环境附有 `common-asset-catalog.md` 表可先查表，本 skill 未随附时跳过此步）。常用特效、音效、模型、图标、动画和功能件一般已有验证过的路径，查不到再按本文搜索。

---

## 目录

- [startup-preflight 的搜索范围](#startup-preflight-的搜索范围)
- [API 选型](#api-选型)
- [API 签名](#api-签名)
- [关键规则](#关键规则)
- [class_filter 常用值](#class_filter-常用值)
- [引擎资产目录](#引擎资产目录)
- [常见错误](#常见错误)
- [扩大搜索范围](#扩大搜索范围)

## 搜索范围纪律

探查现状时只查看目标目录一层，禁止全盘递归列举：

```python
dirs = ue.list_asset_dirs(target_path)
assets = ue.list_assets(target_path, recursive=False)
```

递归 `search_game_assets` 仅用于：用户明确要求搜索动画、特效、模型、音效等表现资产时再调用。

---

## API 选型

| 已知条件 | 推荐 API |
|----------|----------|
| 英文短名/部分短名 | `resolve_asset(name, class_filter)` |
| 中文描述，无命名线索 | `search_game_assets(中文关键词)` |
| 多关键词 AND/OR | `search_game_assets(keyword_list, match_mode='all'/'any')` |
| 中文描述 + 限定类型 | `search_game_assets(关键词, class_filter='类型名')` |
| 按分类浏览 /Game/ 结构 | `list_remapped_dirs(path)` |
| 用户明确要求取目录下全部表现资产 | `search_game_assets(目录路径, max_results)`，递归包含子目录 |
| 项目内具体目录 | `list_assets(path, recursive)` |
| 按类名批量找（项目内） | `find_assets_by_class(class_name, path)` |

---

## API 签名

### 项目资产浏览

```python
root = ue.get_project_root()    # 项目根路径
dirs = ue.list_asset_dirs(path)     # 列子目录（非递归）
assets = ue.list_assets(path, recursive=False)  # 列资产 → [{name, asset_class, load_path, ...}]
```

### 按类名查找

```python
ue.find_assets_by_class(class_name, path='') → list[dict]
# path 必传，否则全局扫描命中量暴增
```

### 按英文短名查找

```python
ue.resolve_asset(name, class_filter='', max_results=20) → list[dict]
# 全 AssetRegistry 模糊匹配，精确匹配优先排序
# 用途：load_object 失败时的 recovery、已知英文名找 load_path
```

### /Game/ 引擎资产搜索（中文）

```python
ue.search_game_assets(keyword, max_results=50, match_mode='any', class_filter=None) → list[dict]
# keyword: str 或 list[str]
# match_mode: 'any'(OR) / 'all'(AND)
# class_filter: str 或 list[str]（精确匹配 asset_class）
# 返回字段: {path, display_path, display_name, tags, asset_class}
```

```python
ue.list_remapped_dirs(path='') → list[str]# 列 /Game/ 中文分类子目录
ue.list_remap_tags(prefix='', max_results=200) → list[dict]  # 列可用 Tag
```

要点：

| 规则 | 说明 |
|------|------|
| `class_filter` 截断前过滤 | C++ 侧在 `max_results` 截断**之前**过滤，不会漏掉被截断的同类资产 |
| `search_game_assets` 返回无 `load_path` | 该字段恒 null 勿用；加载一律取 `hit['path']` |
| `match_mode` 校验 | 仅 `'any'`/`'all'`（大小写不敏感），其他值抛 ValueError；列表元素必须全 str |
| 目录路径当 keyword | 在用户明确要求搜索表现资产时，`search_game_assets('美术资源/模型/场景', 500)` 可递归取出该目录及全部子目录资产 |
| 精确 Equals | class_filter 按类名精确匹配（非包含），拼错静默返空不报错 |

---

## 关键规则

| 规则 | 说明 |
|------|------|
| `path` 才能 load | `load_object` 必须用 `hit['path']`（英文），禁用 `display_path`（中文） |
| 项目路径规则 | 项目资产在 `/<ProjectName>/`，不在 `/Game/`；用 `get_project_root()` |
| 简写展开 | `'Asset/'` 简写仅在 list_asset_dirs/list_assets/find_assets_by_class 中自动展开 |
| 结果上限 | 所有 API 最多 500 条；截断标记：`r.get('name') == '__TRUNCATED__'` |
| 中文搜索 | `search_game_assets` 只匹配中文（display_path/display_name/tags），关键词必须中文 |
| 英文搜索 | 已知英文名 → `resolve_asset`；不要用 `search_game_assets` 搜英文 |

---

## class_filter 常用值

| 素材类型 | class_filter 值 |
|---------|----------------|
| 特效 | `'ParticleSystem'` |
| 图标/贴图 | `'Texture2D'` |
| 动画 | `['AnimSequence', 'AnimMontage']` |
| 模型 | `['StaticMesh', 'SkeletalMesh']` |
| 音效 | `'AkAudioEvent'` |
| 蓝图/预制体 | `'Blueprint'` |

---

## 引擎资产目录

| 顶层目录 | 组织维度 | 检索策略 |
|----------|----------|---------|
| `美术资源/` | 按素材类型 | 裸关键词噪音小，可不加 class_filter |
| `资源/` | 按玩法功能 | 混杂多种类型，**必须叠加 class_filter** |
| `角色资源/` | 按角色个体 | 适合取某角色全套资源 |

---

## 常见错误

| 错误写法 | 正确写法 |
|----------|----------|
| `load_object(cls, hit['display_path'])` | `load_object(cls, hit['path'])` |
| 凭命名猜路径（如 DesertRock→Desert_Rocks） | `resolve_asset('DesertRock')` |
| `search_game_assets('fire')` 搜英文 | `search_game_assets('火焰')` 搜中文 |
| `find_assets_by_class('Blueprint')` 无 path | 加 path 缩小范围 |
| 依赖 `tags` 字段二次过滤 | 用 `display_path`/`display_name` 判断相关性 |

---

## 扩大搜索范围

```
Level 1: 精确词搜索 → 有结果则用
Level 2: 拆词/换近义词/扩大 max_results → 有结果则用
Level 3: list_remapped_dirs 逐级浏览 → 人工选择
```
