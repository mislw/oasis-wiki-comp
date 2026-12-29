---
name: careat-bignumber-2026-12
description: CarEat 大数接入：BigNumberHelper 同源 StarFleet、Car_Level.NeedExp/Car_Forge.Atk 改 string、30 单位表、艺术字映射、只验证了 HUD 攻击显示
metadata:
  node_type: memory
  type: project
  modified: 2026-12-29T01:34:12.831Z
  originSessionId: da78616e-f46d-42cc-a4ce-15bbc707ee40
---

# CarEat 大数接入（2026-12-23~24，Codex）

**来源**：`BigNumberHelper` 同源 StarFleet（照搬其单位表与格式化）。Lua 数值超出精度后要转缩放数字（`Big.ToScaledNumber` 等，见下）。

**改动面**
- 表字段改字符串：`Car_Level.NeedExp`、`Car_Forge.Atk` 由 int 改 string，读表后走大数解析；DataTable 行按字符串存。
- 单位表 30 个（K/M/B/T…直到 30 档以后的中文单位），格式化统一走 `BigNumberHelper`。
- 艺术字组件只映射数字、逗号和点；「万/亿」之外的中文单位（如万亿）需要额外加文字层，目前缺。
- 12-29 升级回满血里 `HealthMax` 给 `SetHealth` 也走 `Big.ToScaledNumber` 与缩放指数（见 [[careat-progress-2026-12-29]]）。

**验证范围**：只 PIE 验证了 HUD 攻击力显示；伤害/血量/熔铸消耗全链路未逐一验证。

**注意**
- 填表给策划：`Car_Level`/`Car_Forge` 已是字符串列，直接写数字字符串，不要按 int 改表。
- 大数参与比较/加法前先统一格式，别拿格式化字符串当数值算。

相关：[[careat-attribute-library]]、[[careat-car-model-upgrade-2026-12]]、[[careat-forge-system-2026-12]]
