# Imported UGC Knowledge Base (ugc-kb)

Imported from the WorkBuddy expert pack `oasis-ugc-dev-skills.zip` on 2026-12-04.
Source SHA256: `27b5337720d1b0c596055a30da824b6a6ae19bb9ee9c12163f72ce87abde2d92`
Original export: 2026-12-04 14:38, 326 files, 4.4 MB.

This directory is a self-contained, removable knowledge layer. It does not replace `references/wiki/`; it fills the gaps that the official wiki snapshot does not cover.

## What Is Included

| Path | Files | Content |
|------|-------|---------|
| `skills/ugc-workflow-combat-skill/knowledge/` | 18 | Skill design: field truth, task/event/condition/picker/effect catalogs, orchestration patterns, composition rules, skill scenes, presentation, Lua patterns, pitfalls §A-C |
| `skills/ugc-basic-editor-ops/knowledge/` | 9 | Editor asset configuration: attribute set, DataTable, projectile, property-write toolset (single source for scalar/struct/object-ref/TArray/Instanced writes), asset search, factory assets, pitfalls §C-F (E1-E20) |
| `knowledge/mechanisms/` | 77 | Cross-domain mechanism models, including `gamepart/` (GamePart registration and activation) |
| `knowledge/contracts/` | 9 | Entity contracts: buff, combat-skill, gamemode, item, monster, player, rank, weapon |
| `knowledge/gameplay-patterns/` | 4 | Whole-subsystem patterns: stamina, ectype-slot, pet-system |
| `knowledge/modules/lua-scripting/` | 13 | RAF/ScriptModule framework notes and event system |
| `knowledge/modules/asset/common-asset-catalog.md` | 1 | Asset directory map and `ReferenceAssetList.txt` release rules |
| `knowledge/mechanism-dimensions.md`, `knowledge/ugc-capability-base.md` | 2 | 26-dimension requirement checklist; 73 engine interface capability index |

## What Was Not Imported

- `knowledge/aiwiki/` (147 official AI guides, 2.7 MB) — same official source as `references/wiki/` in a different format. Add it later only if the wiki proves too shallow for a domain.
- `knowledge/snippets/` (UI Lua fragments) — covered by `references/game-ui/` and `references/snippets.md`.
- The pack's `SKILL.md` routers, `AGENT-PROMPT.md`, `README.md`, `MANIFEST.txt` — a second persona/routing layer would conflict with this skill's `task-router.md`.

## Local Corrections Applied

1. `skills/ugc-basic-editor-ops/knowledge/pitfalls.md` E17/E18 and `enum-factory-assets.md`: the pack told agents to build a Python Factory instance (`ue.new_object(ue.find_class('UGCEnumFactory'))`), which the same pack documents as crashing the editor. Corrected to use `UGCAskQAssetToolset.CreateAssetWithFactory` (verified against the live editor on 2026-12-04: `DescribeAssetFactory("UGCEnumFactory")` returns `UserDefinedEnum`).
2. `skills/ugc-workflow-combat-skill/knowledge/field-truth.md` §3: added a verification note for the `CampFilter` bitmask. The pack contained two contradictory tables (Enemy=4 vs Enemy=2); the imported copy keeps Enemy=4 and records why, plus the PIE check to confirm.
3. `references/pitfalls.md` (parent directory): added `Account-Ban Risk In Editor Python`. The pack had no such warning at all.

## Reference Conventions Inside Imported Files

- Bare filenames in backticks (e.g. `world-play.md`) are names to search for, not guaranteed relative paths.
- References to `*_AI_Guide.md`, `snippets/`, `ugc-workflow-ui`, `ugc-workflow-gamemode`, `ugc-workflow-pawn`, `ugc-workflow-entity`, or `designer` point at material that was not imported. Treat them as source annotations; do not invent the missing content.
- `{KNOWLEDGE_ROOT}` means `references/ugc-kb/knowledge/`.

## How To Read

- Start here, then open only the file the task needs. Do not read a catalog in full; locate entries with `rg` by tag, Task name, or symptom.
- Keep the same read budget as `references/wiki/`: one targeted read at a time, no whole-directory sweeps.
- Knowledge priority: field truth in this directory > aiwiki-style executable steps > wiki prose for official existence/version > mechanisms for why.

## Removal

Delete `references/ugc-kb/` and revert the two `ugc-kb` lines in `SKILL.md` (rule 6 branch and Reference Layout) and `AGENTS.md`. Nothing else in the skill depends on this directory.
