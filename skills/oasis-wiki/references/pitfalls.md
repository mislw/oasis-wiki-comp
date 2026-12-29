# UGC Pitfalls

Use this checklist before finalizing advice or code snippets.

## Account-Ban Risk In Editor Python

Symptoms:

- A helper script wants to write a log file, read a local file, load a C++ module, or open a URL.
- A snippet suggests `os.`, `io.`, `package.`, `debug.` or raw file APIs inside `ue_py`.

Check:

- Never `import os` / `io` / `package` / `debug` in editor Python (`ue_py`), never use C++ file interfaces, and never call `LaunchURL`. These are banned by the platform and can get the account banned on first use.
- Use `ue.log` / `print` for logging and MCP asset tools for asset work; ask the user before any editor Python that touches the filesystem, processes, or network.
- The same rule applies to shipped Lua: no filesystem or external URL calls at runtime.

## Server And Client Confusion

Symptoms:

- UI button prints but gameplay does not change.
- Code works in standalone but not multiplayer.
- Client sees a local value, server ignores it.

Check:

- Gameplay state, inventory, damage, team, score, spawning, and skill activation should be server-authoritative.
- UI should call a server RPC on PlayerController.
- Client RPCs should only update local UI/feedback.

## Server RPC Not Registered

Symptoms:

- `UnrealNetwork.CallUnrealRPC` appears to do nothing.
- Client-to-server call never reaches the function.

Check:

- Add the server function name to `UGCPlayerController:GetAvailableServerRPCs()`.
- Match the string exactly.
- Keep server RPC functions on the correct PlayerController class.

## Replicated Field Missing

Symptoms:

- Server value changes but client UI never updates.
- Reconnect loses expected display state.

Check:

- Add the field to `GetReplicatedProperties()`.
- For tables, use `UnrealNetwork.RepLazyProperty` if the project uses lazy replication.
- Call `ForceNetUpdate()` for template-style table updates when similar code does so.
- Avoid mutating nested tables without replication notification.

## Blueprint Path `_C` Mistakes

Symptoms:

- `UE.LoadClass` returns nil.
- Widget or actor class cannot be created.

Check:

- `UE.LoadClass` for Blueprint classes usually needs `Foo.Foo_C`.
- `UE.LoadObject` for non-class assets usually uses `Foo.Foo`.
- Root-relative UGC paths often need `UGCMapInfoLib.GetRootLongPackagePath()` or `UGCGameSystem.GetUGCResourcesFullPath(...)`.

## UGC Resource Path Missing Leading Slash

Symptoms:

- PIE shows the generic dialog `在 Lua 文件中发现了一些错误，请检查输出日志。` after a table row or UI config starts exercising new code.
- The feature works again when the triggering row is removed, which can make the row data or activity time look responsible.
- Client or PIE logs contain `Path starts with 'Asset', which is no longer supported` and `OriginalPath=Asset/...`.

Check:

- Arguments passed to `UGCGameSystem.GetUGCResourcesFullPath(...)` must start with `/Asset/`, not `Asset/`.
- Use `UGCGameSystem.GetUGCResourcesFullPath('/Asset/Data/Table/Foo.Foo')` for tables and `UGCGameSystem.GetUGCResourcesFullPath('/Asset/UI/Foo.Foo_C')` for WidgetBlueprint classes.
- Search every path reached by the new row; table, widget class, shop, object, texture, and other dependent lookups can fail separately.
- Treat the generic Lua dialog as a summary only. Confirm the cause from fresh `Clientlog`, `LuaLog`, or PIE output, then restart PIE and verify that no new path error is emitted.

## Missing Nil Checks

Symptoms:

- Runtime errors after login, reconnect, respawn, or phase transition.

Check:

- Nil-check PlayerController, PlayerPawn, PlayerState, GameState, widget class, widget object, and actor arrays.
- Player pawn can be nil during login/reconnect/respawn.
- UI can be nil after reconnect or if creation failed.

## Tick Does Too Much

Symptoms:

- Lag, repeated logs, inconsistent countdowns.

Check:

- Avoid scanning all actors or all players every frame unless necessary.
- Update countdown UI once per second.
- Cache actor lists when safe.
- Disable `bEnableActionTick` when an Action finishes.

## UI Direct Coupling

Symptoms:

- PlayerController reaches into UI fields and breaks when UI is recreated.
- Reconnect or settlement screen creates duplicate/invalid widgets.

Check:

- Prefer `ClientRPC -> UGCEventSystem:SendEvent -> UI listener`.
- UI widgets should register/unregister listeners.
- UIManager should own widget creation and viewport ordering.

## Listener Leaks

Symptoms:

- UI callback fires multiple times.
- Old widget still receives events.

Check:

- Pair `UGCEventSystem:AddListener` with `RemoveListener`.
- Remove listeners in `Destruct`, close, or end-play paths.
- Avoid creating the same singleton UI repeatedly without checking existing instance.

## Button Hidden In WBP Reappears At Runtime

Symptoms:

- A button or entry set to hidden in the Widget Designer still shows in PIE, or shows again after any UI refresh.
- Editing the Lua hide logic is undesirable because the refresh path is shared or in code you should not touch.

Check:

- Search Lua for the refresh path that enumerates controls and calls `SetVisibility(...Visible)`; a page or state updater can re-apply visibility every refresh and override a Designer-only hide.
- Collapse the smallest dedicated parent container that wraps only the target control (a `SizeBox` or slot with no other children) instead of hiding the control itself. Refresh code usually walks named controls, not wrapper slots, so the hide survives with no Lua edit and cannot be overwritten.
- A running PIE keeps the old widget tree and an open Designer tab keeps the old property view; verify after restarting PIE, and close/reopen the asset tab to see the change in the Designer.

## Removing A Dead Button

Symptoms:

- A top-level button opens nothing, prints an open-UI error, or points to a feature that no longer exists.

Check:

- Confirm it is actually dead before touching it: the target WidgetBlueprint or resource does not exist in the project and the UI is not registered in UIManager, so a click can only error.
- Remove the whole Designer subtree that exists only for the button (its wrapper slot included), compile, and save. Then verify the generated class no longer exposes the button and its child widgets.
- Clean the Lua side in one pass: the `Construct` binding, the `Destruct` clear, the click callback, and any generated class-field comments for the removed controls.
- Restart PIE for runtime and reopen the asset tab for Designer preview; either one alone is not evidence the widget is gone.

## World-Following UI Animation Drifts Or Jitters

Symptoms:

- A full-screen intro animation meant to appear near a world actor (boss arrival, elite spawn) jitters, lags behind the camera, or lands off-screen.
- The UI recomputes its viewport position every tick from an actor world location (`FindBossActor`, `SetPositionInViewport`, `SetAlignmentInViewport`).

Check:

- Prefer a fixed viewport presentation: anchor the animation at viewport alignment `(0.5, 0.5)` plus a small fixed offset, and play a pre-sampled frame sequence at a fixed frame rate from one timer. Presentation then ignores camera and actor movement.
- Keep the play trigger contract (who plays it, which id it logs) separate from the positioning code, so the positioning can be deleted later without touching callers.
- Verify after restarting PIE, not in an open Designer tab; viewport-position behavior only exists at runtime.

## Reconnect State Missing

Symptoms:

- Player reconnects without weapons, wrong UI, wrong team, or stale skill cooldown.

Check:

- Register respawn/reconnect/recovered delegates on server.
- Re-send phase, team, loadout, skill choice, score, and UI visibility.
- Make repeated ClientRPC events safe.

## Config Hidden In Logic

Symptoms:

- Hard to balance or change mode rules.
- Same item IDs/timings repeated in several files.

Check:

- Move item IDs, durations, skill cooldowns, text, and icon paths into `GlobalConfig.lua` or focused config files.
- Keep Actions focused on flow, not giant data tables.

## Duplicate Config Source After Merge

Symptoms:

- Two tables or fields can configure the same unlock level, cost, or rule; one was added locally while the other already existed on the latest origin branch.
- A merge conflict exposes parallel implementations, or one field becomes silently unused.

Check:

- Before adding a per-level list or mapping, search the entity's own table and the latest origin branch for a per-entity field that already controls it (for example an unlock level on the entity row).
- Prefer the per-entity field as the single source; keep level/aggregate tables for conditions, descriptions, and display-only text.
- If a duplicate must stay temporarily, mark it deprecated in its tooltip and do not leave it editable without a warning; remove it once the editor/MCP can rewrite the struct.
- After resolving a merge, grep for the losing field name. If no consumer remains, it is dead config, not a fallback.

## One Attribute Key, Two Numeric Semantics

Symptoms:

- A shared attribute dictionary stores one `ValueType` (absolute vs percent) per key, but the same key is delivered as absolute in one table and as percent in another.
- Nobody can say which source wins, and the dictionary values contradict the delivery rows.

Check:

- Numeric semantics belong to the delivery row (a gem row's own `ValueType`, equipment breakthrough fixed percent), not to a single dictionary flag; never consume the dictionary copy in logic.
- Before "fixing" one side to match the other, grep every consumer of both fields. If the dictionary field has no real reader, remove or downgrade it rather than inventing a truth it cannot express.
- Removing the duplicate follows the normal struct-field removal flow: edit the struct, resave the table data, and keep `ue_struct_custom.lua` in sync with the struct change.

## Table Or Struct Change Not Visible At Runtime

Symptoms:

- A planner updated a config table and the editor asset reads the new value, but the running game/PIE still shows the old value.
- A DataTable or `UserDefinedStruct` was reloaded or re-imported, yet an already-running PIE session behaves as before.
- Unlock counts, costs, drop rules, or table-driven UI text stay stale.

Check:

- Editor asset reload and PIE runtime are different caches. Saving or reloading the `.uasset` updates the editor, but a PIE session that started earlier keeps the DataTable values it loaded at startup; PIE does not hot-reload table content.
- Start a new PIE session after the table or struct change, then read the runtime value directly in client/DS Lua before judging the data.
- Confirm the disk asset is the committed version and the editor is not holding an unsaved override.
- An open DataTable tab can also hold an in-memory copy that diverged from disk (for example the disk was restored or merged externally while the editor stayed open). The tab shows old values although the `.uasset` file is correct; closing/reloading the tab alone is not enough. Reconcile only the intended columns in the editor, save, read back with `data_table_as_json()`, reopen the tab, then start a fresh PIE.
- `reloadlua` swaps script modules; it does not replace method bindings on already-created Blueprints/instances or captured locals. After changing a controller/Pawn/Blueprint class or `UGCLuaBindFiles.txt`, restart PIE instead of relying on hot reload.
- Separate "not synchronized" from "bad data": after a fresh PIE confirms the new values, inspect the row content itself (for example a delimiter-separated count list with one missing value) before blaming the loading pipeline.

## Table-Driven Probability Change Unverified

Symptoms:

- A break/success/drop rate was moved into a table (often keyed by player count or level), but only the config was checked.
- Runtime cadence is unproven: how often the roll runs, when the first roll happens, and how many rolls fit in the designed window.

Check:

- Verify in PIE logs with the effective values printed from the runtime code: the rate actually read for the current row, the judgment interval, the first-judgment delay, and the judgment index that triggered the event.
- Start with the zero/smallest row as a baseline, then sample at least one populated row; a single-tier pass does not prove the table lookup.
- When the design defines a safe window or an expected judgment count, compute it from interval and first-roll delay and compare with the log, not just the final success/failure.

## Transform Buff Stuck Or Model Misplaced

Symptoms:

- After `UGCPersistEffectSystem.AddBuffByClass` applies a copied official transform Buff (`PEBuff_Transform_*`), the player can no longer move, turn, or act.
- DS or client log shows `PEBuff_Transforming.lua:15: attempt to index a nil value (global 'PersistEffectSkillStaticFunction')`.
- The transformed model is sunk into the ground (wheels or feet missing), faces backwards, or still carries leftovers from the source template (extra weapon, extra health, auto-ending after a fixed time).

Check:

- In editor 1.39 the global `PersistEffectSkillStaticFunction` used by the official `PEBuff_Transforming` template may be undefined while `UAEClosure_PersistEffectSkillStaticFunction` exists. The transition sub-buff then fails in `OnApply_BP` and leaves the pawn in the non-operable transforming state. Define the alias in a module that loads on both DS and client before the Buff is applied: `PersistEffectSkillStaticFunction = PersistEffectSkillStaticFunction or UAEClosure_PersistEffectSkillStaticFunction`. Re-check the log after each editor update; drop the alias once the official template no longer needs it.
- `变身-静态模型` needs a `StaticMesh`. A vehicle resource that only ships a `SkeletalMesh` must use the Preset (怪物骨骼) type. A Preset with `PresetTransformAnim = None` renders the reference pose; never keep another skeleton's ABP from the copied template.
- For the Preset type, `MeshRelativeTransform` is relative to the character `Mesh` component (offset below the capsule center and rotated by the character mesh yaw), not to the capsule. Measure at runtime: compare the transformed mesh component world Z with `CharacterMovement.CurrentFloor.HitResult.ImpactPoint.Z`, then fix Z and yaw in the Buff defaults.
- When copying a template such as `PEBuff_Transform_Chicken`, reset `WeaponID`, `EnableExtraHealth`/`ExtraHealth`, `ApplyTime` (`< 0` means permanent), the camera additive fields, and the collision box size for the new model.
- `CharacterMovement.MaxWalkSpeed` set in `ReceiveBeginPlay` can be overwritten by the game's own speed logic; read the runtime value before relying on it.

## Editor-Rewritten Tracked Files Before Commit

Symptoms:

- `git status` shows tracked Lua or asset files you never edited.
- The diff is only line-ending, whitespace, timestamp, or whole-file re-save churn from the UGC editor.
- A large group of assets was re-saved by one editor batch operation at an unrelated time.

Check:

- Inspect the diff before staging: `git diff --stat`, `git diff --ignore-cr-at-eol`, and a normal diff of the suspicious file. If only line endings or formatting changed, restore it and keep it out of feature commits.
- Restore only files that are clearly editor-generated noise. Never restore a teammate's or the user's real edits to make the worktree look clean.
- When many unrelated editor-resaved files exist, group commits by feature and keep editor churn in a separate commit or stash only after the owner confirms; do not mix them into a feature commit silently.
- After an editor version upgrade, a large batch of tracked assets can change automatically and cannot be byte-restored. Commit that churn as its own clearly labeled commit (for example "editor upgrade auto-changes") instead of mixing it into feature work; never hand-restore binary assets you cannot reconstruct.
- After push, compare the remote tree for the changed paths so a concurrent merge by another author is not mistaken for a lost change.

## Config Source Owned Outside The Repository

Symptoms:

- A table row is wrong in the `.uasset`, but its authoritative source is a planner CSV/Excel kept on another machine.
- Fixing the `.uasset` locally works until the next import silently overwrites it.

Check:

- Before a permanent table fix, determine the import source. If the source lives outside this checkout, report the exact table, row name, field, current value, expected value, and why it is wrong, and ask the owner to fix and re-import.
- A local hot-fix is acceptable only as a temporary PIE-verification aid: label it as temporary, keep it uncommitted or revert it afterward, and state clearly that the source still needs the fix.
- Do not claim the issue is resolved when only the local `.uasset` was patched.

## Wrong Player Lookup

Symptoms:

- Change affects the wrong player or nil target.

Check:

- Use `PlayerKey` for stable player-specific lookup.
- Prefer `UGCGameSystem.GetPlayerControllerByPlayerKey`, `GetPlayerPawnByPlayerKey`, and `GetPlayerStateByPlayerKey`.
- Be careful with local player controller helpers in server-side code.

## Unreliable RPC Used For Critical State

Symptoms:

- Occasional missing state, button stuck, wrong settlement result.

Check:

- Use unreliable RPC only for high-frequency visual/progress refresh where the next update can correct it.
- Use reliable RPC or replicated state for critical choices, phase changes, inventory grants, team assignments, and settlement.

## Damage Or Team Logic Runs Too Broadly

Symptoms:

- Friendly fire behaves wrong.
- Damage blocked for everyone.

Check:

- In `LuaModifyDamage`, nil-check instigator/victim PlayerState.
- Compare TeamID carefully.
- Return original `Damage` unless intentionally blocking or scaling it.

## Action Flow Dead End

Symptoms:

- Game gets stuck in prepare or round end.

Check:

- Every Action that starts a timer must eventually call `LuaQuickFireEvent` or intentionally end the flow.
- `Update` only runs when `bEnableActionTick` is true.
- Reset timer counters when re-entering the same Action.

## Unexpected Editor-Incompatible Or Generated Files

Trigger this check whenever `git status`, a pre-commit/pre-push review, release validation, project scan, or editor import check finds files that the UGC editor does not consume or that appear to be accidental tooling output. Examples include:

- `__pycache__/` and `*.pyc`: Python bytecode caches generated when Python modules run. They are not source files and the UGC editor does not use them.
- Temporary Python, shell, log, prompt, manifest, contact-sheet, render, or extraction files created by automation.
- Unexpected `.md` files inside the UGC project. Markdown is a text documentation format and may be legitimate; do not classify `README.md`, approved design documents, or maintained project documentation as garbage without inspecting their path and content.

Before proposing any action:

1. Report the exact path, extension, size, and whether it is a file or directory.
2. Inspect enough content or metadata to explain what it is and what this exact artifact appears to do. Do not execute an unknown file merely to identify it.
3. Run `git status --short` and focused `git log --diff-filter=A -- <path>` / `git show` checks to classify it as untracked, staged, committed but not pushed, or already present on a remote branch.
4. Check whether the file was intentionally referenced by project scripts, docs, tests, build steps, or editor assets before calling it removable.
5. Explain the finding in plain language and ask the user what to do. Do not delete, unstage, amend, revert, push, or add ignore rules before approval.

Offer actions according to state:

- Untracked: offer to delete it and, when appropriate, add a narrow `.gitignore` rule such as `__pycache__/` and `*.pyc`.
- Staged: offer to unstage and delete it, but require explicit approval for both actions.
- Committed but not pushed: report the commit and offer either a new cleanup commit or an explicitly authorized amend. Do not reset automatically.
- Already pushed: report the branch and commit, then ask whether to create and push a normal cleanup commit that deletes the artifact. This is the safe default.
- Published-history withdrawal: distinguish deleting the file in a new commit from removing the original commit from remote history. Never force-push or rewrite published history without a second, explicit authorization that names the exact branch and commits and acknowledges the collaboration risk.

Suggested prompt:

```text
I found <path>. It is <file type and purpose>. Git currently shows it as <untracked/staged/committed/pushed in commit>. The UGC editor does not use this file / its project purpose is not confirmed. Do you want me to (A) leave it, (B) delete it and add a narrow ignore rule, or (C) if already pushed, create a cleanup commit and push the deletion? Rewriting the remote history is a separate high-risk action and will not be performed without another explicit confirmation.
```

## PIE Starts A Different Map Than The One You Edited

Symptoms:

- The player spawns at `0,0,0` and falls through the world, or PIE loads a different scene than the one open in the editor.
- The map you edited clearly has a `PlayerStart`, but the server logs `GetDynamicPlayerStart There are 0 SelectablePlayerStarts` and `RestartPlayerAtPlayerStart adjustedLocation=0,0,0`.

Check:

- PIE loads the project config's `StartMapName` from `<Project>.ugcproj`, not the map currently open in the editor. Read that line first when spawn coordinates are wrong.
- Confirm the target map actually contains `PlayerStart` actors. A terrain sublevel usually has none; the persistent level owns spawn points.
- The editor process caches the old start map in memory. After editing the file on disk, restart the editor before using "save project config", or it can write the old value back.
- Verify from the server log's `UEngine::LoadMap begin, Map=...` and `RestartPlayerAtPlayerStart adjustedLocation=...` lines, not from the editor viewport.

## Audio Event Fires But Is Silent

Symptoms:

- `[WWise] PostEvent2 ... playingID=` is non-zero, the bank and `.wem` load, but the player hears nothing.
- The same event plays when called manually from another path, or only in one code path.

Check:

- `PlaySound2D` can be silent for a BGM event even when the event fires; `UGCSoundManagerSystem.PlaySoundWithLoop(AKEvent, localPlayerController)` plays the same event. Use the loop form for BGM and stop with `StopSoundByActor(localPlayerController)`.
- Do not attach a global BGM loop to the Pawn: combat state (`UStatePC_Fight::DelayStopSound`) can `StopAll` its `AkComponent`. Attach to the local PlayerController.
- Keep a hard reference to the AKEvent on a long-lived object (for example `GameState.GlobalBGMEvent`); otherwise garbage collection unloads the bank and the music stops.
- Check the asset import category. A BGM imported as a 3D template (`UGC_Ambience_3D_Template`) attenuates by distance; its `AkComponent` at the origin is inaudible when the player is far away. Working one-shot SFX in the same project are usually 2D templates. Reimport as 2D/BGM with loop enabled; the asset name must equal the Wwise event name.
- There is no runtime "loop + volume" API. `PlaySoundWithLoop` has no volume parameter; `PlaySoundWithVolumePitch` is one-shot. Adjust the asset's volume property or use a 2D/BGM import.
- Verify with three log facts together: event `playingID`, `AkComponent` world location, and `CreateReadFileCustomParam ...wem` media load. A nonzero `playingID` alone does not prove audibility.

## ViewTarget Falls Back To Pawn After Possess Or Respawn

Symptoms:

- The designed MOBA/overhead camera suddenly becomes the pawn's own third-person SpringArm view.
- The player can rotate the camera freely and the character fills the screen.

Check:

- Inspect the PlayerController CDO: `bNeedResetCameraOnPossess=True` resets `ViewTarget` to the Pawn on any re-Possess. `bAutoManageActiveCameraTarget=False` alone does not prevent it.
- Find every path that spawns or re-possesses a pawn: respawn, level return, room exit, character switch. Each must call the project's camera init (`InitCamera` or equivalent) again; an init only on first login is not enough.
- Confirm the active `ViewTarget` and the project camera actor at runtime before changing camera code.

## Move-Speed Scale Set Accumulates Equipment Modifiers

Symptoms:

- Escort/carry speed grows every round (for example +3 each time) after equipping a movement-speed item.
- The HUD speed value climbs 241 → 964 → 1687 across repeated escorts.

Check:

- Writing `UGCGeneralMoveSpeedScale` with `SetGameAttributeValue` changes the base value. Equipment buffs add dynamic modifiers on top; restoring "the saved total" writes base+equipment back as the new base, and the next round adds the equipment again.
- Read the standard speed as `CharacterMovement.MaxWalkSpeed / UGCGeneralMoveSpeedScale`, then use `UGCPawnAttrSystem.SetWalkSpeedScale` for the temporary multiplier and restore the previous scale when the state ends.
- If the design says a state ignores equipment bonuses, divide the equipment multiplier out; verify with the item equipped and check the attribute modifier log.
- Sprint can bypass a walk-speed scale. Disable the Sprint pawn state (`UGCPawnSystem.DisabledPawnState(Pawn, EPawnState.Sprint, true)`) as well as joystick sprint when the state must cap speed.

## Particle Color Comes From The Material Texture

Symptoms:

- Changing the particle system's color parameter does nothing; the effect stays magenta/purple or keeps its original color.
- A black tire-mark or smoke effect cannot be tinted by particle color alone.

Check:

- Inspect the particle material. If color comes from its own `Color_Tex` texture, particle color is ignored. Create a material instance and set `Desaturation` / `Color_Desaturation` to 1 for a black look, or change the texture parameter if one is exposed.
- Verify on a restarted client: an existing PIE session can keep the old material in memory even after the asset is saved.

## Custom Damage Calculation Silently Returns 1x

Symptoms:

- A custom `UGCGlobalDamageCalculation` reads attributes such as `SignalHP` / `MaxSignalHP` and applies tiered multipliers, but damage never changes.
- The log shows repeated attribute reads on every hit.

Check:

- Confirm the attribute exists in the attribute manager and is exported. A missing attribute returns nil/0, so `Current / Max` becomes `0/0 = nan`; every `nan > x` comparison is false and execution falls through to the 1.0 branch.
- Check whether the damage calculation asset is actually assigned in project settings before blaming the formula.

## Imported Model Renders Black Or Dark

Symptoms:

- An FBX/OBJ/GLB model imports fine but looks black or very dark in the editor while the source tool (Blender, the generator's preview) shows it normally.
- Changing the material instance's `Metallic` / `Roughness` scalars does nothing.
- An A/B test was run and the numbers were all the same.

Check:

- Read `references/external-model-import.md` first; it has the full import workflow.
- The static-mesh editor preview does not rebuild after parameter or texture changes. Close and reopen the asset editor before judging anything; `post_edit_change`, `texture_update_resource`, and `redraw_all_viewports` are not enough.
- Confirm the window state is identical between captures: maximize after reopening, verify the crop region actually contains the model, and check the two screenshots are not byte-identical before comparing numbers.
- On the observed parent material only `RMATexture` drove the look; the instance scalars had no effect. A self-baked packed ORM texture rendered dark while the parent default `T_LinearColor_RMA` rendered correctly. The cause is unverified — do not state one.
- After any probe or test, restore the known-good material configuration before handing the editor back.

## UI Icon Thumbnail Shows Colored Stripes Or Noise

Symptoms:

- A 256/512 PNG icon (cut out from an AI image or screenshot) imports fine and renders correctly in game UI, but the Content Browser thumbnail shows large green/gray/red horizontal stripes or color blocks in the transparent area.
- Exporting the same texture to TGA and compositing it over a dark background with alpha looks completely clean, which makes the asset look "inconsistent" between editor and runtime.
- All newly imported icons in a batch show it; older project icons such as `Asset/UIresources/MainHUD/HUD_*` show a checkerboard instead.

Root cause:

- Default import settings are `CompressionSettings=0 (TC_Default)`, `LODGroup=0 (TEXTUREGROUP_World)`, mipmaps generated, `NeverStream=False`.
- Mip generation runs a color-dilate pass that copies neighboring pixel colors into every `alpha=0` texel. The Content Browser thumbnail draws RGB without alpha blending, so that dilated color shows up as stripes; in UMG the Image blends by alpha, which is why the game itself still looks clean.
- Project UI icons are imported with `CompressionSettings=7 (TC_EditorIcon)`, `MipGenSettings=13 (NoMipmaps)`, `LODGroup=16 (TEXTUREGROUP_UI)`, `NeverStream=True`, so no mip dilate happens and the thumbnail falls back to the checkerboard.

Check:

- Open the texture asset and read the four properties above. Any icon still on `TC_Default` / World group will show the artifact.
- Verify with `tex.render_thumbnail().get_uncompressed_image_data()`: a correct UI texture's transparent area is a 8px `(128,128,128)/(64,64,64)` checkerboard; a broken one is flooded with a couple of solid colors.

Fix:

```python
o = ue.find_asset('/Project/Asset/UIresources/Item/Icon_X.Icon_X')
o.CompressionSettings = 7   # TC_EditorIcon
o.MipGenSettings = 13       # NoMipmaps
o.LODGroup = 16             # TEXTUREGROUP_UI
o.NeverStream = True
o.modify()
o.save_package()
```

- Apply these four settings to every UI icon right after import; the thumbnail refreshes immediately, no editor restart needed.
- Note the pixel byte order before doing any manual cleanup: `texture_get_source_data()` returns BGRA, not RGBA.
- Re-importing over an existing asset pops two MessageDialogs (replace asset / replace settings). In MCP `alert_resolve` is unavailable and `PostMessage` does not reach Slate; use `SendInput` (SetForegroundWindow + SetCursorPos + mouse_event) or, when `GetReferencers` is empty, `Delete` first and then import to skip the dialogs.

## Widget Dump Script Kills The Editor

Symptoms:

- A read-only `ue_py` dump of a WidgetBlueprint makes the whole editor disappear; the log ends right after `[ue_py] Executing: py.exec ...askq_py_<pid>.py` with no Python traceback and `CrashContext.runtime-xml` has `CrashType=Crash`, `IsAssert=false`, empty `CallStack`.
- It happened twice in the same session on 2026-12-14 (CarEat `TurretPanel`) while the game itself was fine; nothing was written by the script.

Cause and safe pattern:

- Reading a normal template widget (`ue.find_object(wbp.get_path_name() + ':WidgetTree.<Name>')` then PascalCase properties like `w.Text`, `w.bIsVariable`, `w.Visibility`) is safe.
- Do not call `GetWidgetFromName(...)` on a custom-WBP child instance that lives inside another template tree, and do not run long `get_property('Brush').ref()` / `get_property('Slot')...` chains in one script. Those calls crash the UE4 UGC build in C++ before Python can raise.
- To learn a child component's internals, load the child WidgetBlueprint asset itself (`/Project/Asset/UI/X/X_Item.X_Item`) and dump its own tree.
- Keep each MCP dump small and single-purpose. A crash loses every result of that script, and the editor takes a minute or two to come back with `ECONNREFUSED` on port 12463 in between.

## New Lua File Exists On The Client But Not On The DS

Symptoms:

- A new `Script/Common/*.lua` works in PIE client-side but server-side logic stops: monsters ignore the car, damage never applies, `ReceiveTick` throws on the same Pawn every frame.
- The symptom appears immediately after adding a module; `reloadlua` does not fix it and sometimes makes it worse.

Check:

- Search `UGCLuaBindFiles.txt` for the new file name. Client and DS do not load scripts the same way: the client can read the file from disk while the DS only loads files registered in the bind list.
- DS log shows `LuaLoadError: file not found .../Script/Common/<Name>.lua`; the client log does not. In the same session `UGCPlayerPawn:ReceiveTick` may throw `attempt to perform arithmetic on a userdata value (local 'self')` thousands of times.
- Do not trust `reloadlua` after a bind-list change: hot reload can break method dispatch on existing instances. Restart the whole PIE session.

Fix:

- Add `Script/Common/<Name>.lua` to `UGCLuaBindFiles.txt` (keep the project's ordering), save, stop PIE, and start a fresh session.
- When "server behavior is weird but the client looks fine", grep the DS log for `LuaLoadError` before changing gameplay code.

## Capsule Radii Sum Exceeds The Attack Distance

Symptoms:

- A melee monster keeps pushing into the vehicle and shivers back and forth instead of stopping and attacking.
- Its attack skill loops, but damage never lands; logs show `PESkillTask_TakeDamage::Trigger - GetSelectTargetActor Num=0` / `No target actors found`.
- The monster has no walk animation because its speed keeps dropping to 0 against the car capsule.

Check:

- Read the monster's blackboard/BT `AttackDistance`, then both capsule radii. Contact distance is `vehicleRadius + monsterRadius`; the monster physically cannot get closer than that.
- Measured example: attack distance 400, vehicle capsule 500, wolf capsule 140 → closest possible 635, so the 400 threshold is unreachable. Raising the threshold to 700 made the monster stop cleanly at 635, proving the stop logic was fine.
- Do not assume the attack skill uses the same distance. In the same test the skill still selected no target at 635, so its own target range/aggro chain is a second, separate limit.

Fix:

- Raise `AttackDistance` above the capsule sum, or shrink the vehicle/monster capsule.
- If the skill still finds no target after the monster can reach its stop distance, hand the target-selection/aggro part to the monster-side owner; the vehicle side can only change capsule size and hit criteria.
- Changing several collision behaviours at once (pass-through, push-out, deceleration) makes the result unreadable. Change one, PIE-test, then decide; expect to revert.

## Mounted Part Rotates With A Suspension Bone Or Shares A Turret Socket

Symptoms:

- A cosmetic part attached "to the car" rotates with a wheel or moves when the suspension compresses.
- Tuning its offset never converges; every visual guess lands in the wrong place.
- A part overlaps a turret after the turret is installed.

Check:

- Find the attachment bone name and ask what that bone belongs to. Suspension/wheel bones (`hang1`, `hang5` in the observed rig) animate every frame; body mounts do not.
- Check whether the bone is already a turret mount. In the observed CarModelConfig, `hang2/3/4` are turret sockets and `R_hang4` doubles as the rear-left turret slot.
- Open the art blueprint and read the transform the artist already placed the model at, instead of estimating from a sibling bone. A model whose pivot is not at the panel centre cannot be aligned by eye.

Fix:

- Mount decorative parts on a body/root bone and copy the artist's exact bone transform (position + zero rotation) into the mount config.
- Keep a semantic mount name (`Side_FL` that actually sits at the rear is a future bug); rename together with the level/table reference.
- If a part must share a turret socket, add an explicit offset or move it to the mirrored socket, and note the conflict in the config comment.

## UMG Component Shows A Placeholder Block, A Distorted Circle, Or Tofu Text

Symptoms:

- The Designer shows empty orange/beige boxes where a skill button should be, but PIE looks correct (runtime Lua overwrites the brush).
- A circular button is squeezed into a vertical oval.
- Chinese labels render as square boxes while numbers look fine.

Check:

- Empty template brush: read each `Image`'s `Brush.ResourceObject`. If it is nil and `ColorAndOpacity` has alpha, Slate draws a solid tinted rectangle at the default 32×32 size. A `Button` with default `WidgetStyle` also draws its own background; set `Normal/Hovered/Pressed/Disabled.DrawAs = 0`.
- Fill-anchor offsets: when a child fills its parent, slot `Bottom`/`Right` are **insets**, not additions. Writing `Bottom = -24` to leave a 24px name strip extends the image 24px past the parent; on a 100×124 button the 100×100 circle becomes 100×148 and reads as an oval. Use `+24`.
- Font: `TextBlock.Font.FontObject == None` means the engine has no font; Chinese falls back to box glyphs. Project Chinese text uses `/Game/UMG/Fonts/ZZGF` (typeface `Font`); numbers use the project's Latin font. Clone the Font struct from an existing Chinese TextBlock rather than assigning only `Size`.
- Designer caching: a parent WBP designer can keep the old child appearance even after `close_all_asset_editors`; only restarting the editor refreshes it. Runtime is unaffected. Changing a WBP template needs a fresh PIE client to observe.

Fix:

- Give the reusable component safe defaults (a real background brush, decorative images alpha 0/collapsed, button DrawAs 0) so the Designer preview never shows a placeholder.
- Verify three levels separately: property readback, reopened Designer, then PIE. A correct property readback does not prove the Designer or PIE looks right.

## Parabolic Projectile Only Damages At The Landing Point

Symptoms:

- A cannon shell visibly flies through monsters but they take no damage; only the ground explosion damages them.
- Direct-hit logs exist but are rare, while the explosion hits reliably.

Check:

- Look for `OnImpact ... ImpactedActor : <Monster>` followed by damage settlement. If direct hits do settle damage, the logic is fine and the collision volume is too small.
- Compare the projectile collision sphere radius with the monster capsule and with the explosion radius. A small ball plus a large landing explosion biases all damage to the landing point.
- Confirm the projectile is not in a pure ballistic mode that disables targeting: `ApplyBallistic()` style code that sets gravity and stops steering explains misses against moving targets, not missing hit detection.

Fix:

- Enlarge the projectile collision sphere (or add a sweep/overlap check along the path) when fly-through hits are required.
- If the design only wants landing damage, stop describing it as a hit projectile; otherwise both the flight hit and the explosion must be tuned together.

## Imported Audio Is Not The Source File

Symptoms:

- The user says the in-game sound "is not the one I gave you"; it is not just quieter or shorter.
- Re-importing appears to work, then the next PIE session has no sound or the old sound again.

Check:

- Compare duration and byte size: `wave.open(path).getnframes() / getframerate()`. A 2.6s / 499KB source vs a 1.475s / 283KB asset means a different file was imported, not a trimmed version.
- Compare PCM samples rather than trusting the file name: a correlation near 0 over the shorter length proves the audio is unrelated.
- After importing and before commit, verify the tracked version with `git show <commit>:<path>` (size) — an editor reload or a pull can put the old wav back. The observed commit recorded 283,270 bytes although the session had verified 499,240 bytes.
- Check where the event is bound: a `PESkillTask_PlaySound` on the skill asset is not the same place as the projectile blueprint; binding both plays twice.

Fix:

- Copy the source outside the project, remove underscores from the name, import again, and overwrite the existing event asset. The Wwise event ID can stay the same, so existing references keep working.
- Verify bytes, duration, and a PIE playback before telling the user it is fixed. A bank reload during an old PIE session does not affect that session.

## Editor Python Property Writes Fail, Apply Partially, Or Check The Wrong Package

Symptoms:

- `asset.package_is_dirty()` raises `uobject is not an UPackage` for a Blueprint, widget, or texture asset.
- Assigning a complex property (`WidgetStyle`, struct-variable `MetaDataKeyValues`, a factory's `Struct`) raises `Complex property '...' cannot be assigned directly`.
- A multi-property script fails midway, yet rerunning it from the start duplicates or corrupts edits.

Check:

- Call `asset.get_outer().package_is_dirty()` on asset objects instead of `asset.package_is_dirty()`.
- Use `ObjectToolset` `GetProperties` / `SetProperties` for complex properties, or set only the simple fields the struct variable needs (`VarName` + `FriendlyName`). A few flags that `ObjectToolset.SetProperties` rejects are plain assignments instead (for example `bHiddenInDesigner`).
- A failed write can leave earlier properties changed in memory. Re-read the tree/properties before retrying instead of replaying the whole script. Save only dirty packages via `SaveAssets` / `save_package()`.
- `FVector2D` and `FLinearColor` expose lowercase fields in Python (`x`, `y`, `r`, `g`, `b`, `a`).
- Do not call `ue.compile_blueprint(bp)` on a `UGCWidgetBlueprint` in this build (documented crash risk); save the package and check the result in a fresh PIE or reopened Designer.
- `widget_add` needs the full Blueprint path for a custom widget class (for example `/Game/UMG/UI_BP/Rank/ReuseList2.ReuseList2_C`), not the short class name `ReuseList2_C`.

Fix:

- Split editor Python work into small read-modify-verify steps; after a failed property write, inspect what already changed before applying the remaining edits.
- Treat a clean `package_is_dirty() == False` after save as proof of the editor asset only, not of runtime behavior; verify runtime with a fresh PIE session.

## Runtime-Created Components: Rendering, Per-Frame Motion, And Cleanup

Symptoms:

- A mesh/particle component created at runtime is valid, visible, and attached yet never appears on screen; attaching it to the PlayerController shows nothing while attaching to the Pawn renders.
- A drop/orb/effect attached to a moving vehicle or Pawn jitters or lags around its anchor; a 20 ms timer snapping its world location makes it worse.
- A mesh/particle "destroyed" by Lua stays visible, and `IsValid`/`IsVisible` are still true.

Check:

- A runtime-created `StaticMeshComponent` / `ParticleSystemComponent` may need the local Pawn as owner/attach parent to render. Keep that attachment for rendering.
- If a timer writes world location while the component is attached with KeepWorld to a moving parent, the parent drags it between timer ticks. Set `Comp:SetAbsolute(true,true,true)` and update world transform every tick in `ReceiveTick` (`K2_SetWorldLocation` / `SetWorldLocationAndRotation`), then measure frame-to-frame world displacement in PIE.
- For dynamic cleanup in Lua, pass the component to itself: `Comp:K2_DestroyComponent(Comp)`. A no-argument `K2_DestroyComponent()` does not error but leaves the component in the scene; checking whether `ExpOrbs`-style bookkeeping tables are empty does not prove destruction.
- Changing the formal controller/Pawn class implementation requires a fresh PIE; `reloadlua` may keep old method bindings on existing instances.

Fix:

- Attach runtime visuals to the local Pawn, use absolute world transforms updated per tick for anything that must stay on a moving anchor, and verify with a fresh PIE session plus world-space sampling or a screenshot.

## Zero Gain Or Bypassed Computation Hides The Real Bug

Symptoms:

- The user reports a missing feedback (animation, number, sound, message) while the UI script for it looks correct.
- A manual replay that directly sets the final attribute, HP, or item count shows the effect, but real play shows nothing.

Check:

- Reproduce through the real calculation path and print the delta that gates the effect before blaming UI code. A `Gain` that returns 0 because of a cap/level cap makes the animation early-return with no error; raising the real value changes both state and feedback.
- Direct property writes and hand-set attribute values bypass clamps, caps, validation, and early returns. Use them only to isolate one layer, never as proof the real flow works.
- When a repro is needed for a "broken" or "missing" behavior, exercise both the normal path and the capped/blocked path (for example at cap and below cap); a single hand-made value can agree with the wrong hypothesis.

Fix:

- Fix or report the upstream cause (cap, threshold, config value), then re-verify the feedback with the real flow and also confirm the special path still behaves as designed.

## Every Configured Point Reads The Same Table Row

Symptoms:

- Several spawners, portals, or triggers all drop the same reward or use the same attributes; editing another row has no effect.
- Only one placed instance's config seems to apply everywhere.

Check:

- Read the composite key the runtime uses and compare it for every placed instance. If all points share the same key values (for example every point has `StageID=1, PointID=1`), the table lookup returns the first matching row for all of them, silently shadowing the other rows.
- When two tables or fields hold delimiter-separated lists with different roles (for example item separator vs monster-kind separator), verify the parser and runtime readback, not only the editor grid.
- Spawner/trigger logic that dispatches gameplay events must run on the server; calling the same function from a client produces no RPC and looks like missing data.

Fix:

- Give each placed instance a unique key consistent with the table rows; verify values per point in runtime Lua after a fresh PIE.

## Published Resource Paths Break When Written As Project-Root Literals

Symptoms:

- Everything loads in editor PIE, but in a published/mobile build UI icons, models, particles, or skill assets silently fail to load.
- Lua contains literals like `"/CarEat/Asset/..."` or `"/<Project>/Asset/..."`, sometimes inside config defaults or UI paths.

Check:

- Grep Lua for project-root literals (`"/<Project>/`) rather than assuming asset paths resolve the same way in editor and published builds.
- Every runtime-resolved content path should be built through the official full-path helper (`GetUGCResourcesFullPath('/Asset/...')` in current projects) at the point of use.
- Any resource referenced only by a Lua string still needs an entry in `ReferenceAssetList.txt`; missing registrations can pass editor PIE and fail in a packaged build.
- Scene-object names matched with `string.find` are not asset paths: keep their exact text, including trailing spaces such as `":PersistentLevel.SM_Wall9 "`. Do not trim them while normalizing paths.

Fix:

- Convert Lua literals to the full-path helper, add the missing registrations, and re-check load in a fresh PIE plus a packaged/real-device run when path behavior is the question.

## Looping Sound Keeps Playing After The Effect Ends

Symptoms:

- A noise (wind, engine, hum) starts on an impact or skill and never stops, even when ambient and weapon audio are muted.
- Searching ambient/weapon config finds nothing; setting the event volume to zero "fixes" it, proving the source is a configured sound event.

Check:

- Trace every `PlaySoundAtLocation` / `PlaySound2D` call that uses a looping event (cloth-flap, wind, loop-tagged events). The return value is a playing sound ID that must be stopped explicitly with `StopSoundByID(id)`; there is no automatic stop tied to the hit animation length.
- Store the ID and stop it on a timer slightly shorter than the perceived effect, plus a cooldown interval before allowing a new instance, so rapid repeated triggers do not stack.

Fix:

- Stop the returned ID, add a cooldown, and verify by triggering the hit several times and confirming the sound ends with no tail.

## Particle Color Or Curve Edits Have No Effect

Symptoms:

- A particle parameter (color over life, scale, speed) was edited and read back correctly in the asset, but the effect still renders with the old color (for example red dust instead of sand).
- Only some components of the same particle look wrong.

Check:

- Inspect `DistributionLookupTable` (the baked LUT) of every changed distribution. Editing `Table`/curves does not rebuild the LUT; the renderer samples the stale baked table.
- Count how many distributions the effect has (multi-component particles can carry dozens) and rebuild each changed one.

Fix:

- Rebuild the lookup table for all edited distributions, save, and confirm visually in PIE; re-check after any batch edit.

## Mobile Combat Buttons Steal Joystick Focus And Merges Erase The Fix

Symptoms:

- On mobile, pressing fire/absorb or another combat button makes the joystick stop steering or the button stays stuck.
- A fix was made once, then a merge conflict on the WidgetBlueprint binary "resolved" it and the bug returned.

Check:

- For action buttons that should not take keyboard/gamepad/UI focus, read back `IsFocusable` on the actual widget and set it to `false` for the combat buttons only; keep normal clickable menu buttons focusable.
- Verify the write with property readback and a save check (see `Editor Python Property Writes Fail, Apply Partially, Or Check The Wrong Package` and the `SaveAssets` entry below). A merged `.uasset` taken from the remote side silently drops local editor-made flags.
- After any binary `.uasset` conflict, re-list the small editor-side changes made since the merge base and re-apply them by hand; do not assume the kept side contains them.

Fix:

- Re-apply `IsFocusable=false` in the editor, save, verify readback, and commit that asset separately so the change is easy to audit after future merges.
- Joystick center drift after resolution/viewport change is a related problem: listen to viewport size/DPI changes on the player controller, call `SetJoyStickCenter(GetJoyStickCenter())` to re-center, and unbind in `EndPlay`.

## Agent Or Crowd Caps Silently Stop Monsters

Symptoms:

- Monsters spawn and play idle animations, but past a certain count they never move or attack.
- Individual AI logic checks out; only the count of active monsters matters.

Check:

- Check `CrowdManager` (or equivalent crowd/agent cap) `MaxAgents`; the default CDO can be 150, so the 151st agent gets no movement slot.
- Distance-based activation/recycling must also account for per-spawner instance keys: streaming levels reuse the same `StageID`/`PointID` across instances, so key bookkeeping by placed instance, not by table row.
- Recycled/despawned monsters are not kills: they must not trigger kill rewards, drops, or kill counters. If they do, or if you need them to, treat that as a separate design decision.

Fix:

- Keep active monster count under the cap, use per-slot cooldowns, and verify with a count sweep in PIE logs.

## SaveAssets And Editor Python Writes Can Report Success Without Persisting

Symptoms:

- An editor Python script prints success after `SaveAssets` (or `save_package()`), but reopening or another tool sees the old value.
- `load_object` with a single short name returns `None`; a property "set" call returns without error yet the widget behaves as before.

Check:

- In this editor Python environment the module is imported as `import unreal_engine as ue`; load objects with a full object path (`/Project/Asset/Folder/Asset.Asset`), not a bare asset name.
- After saving, check `package_is_dirty()` / `IsDirty`, the `.uasset` file size and modification time, and read back the property through a fresh load or the property toolset. A zero exit status is not evidence of a write.
- For widget/parent changes the real proof is a fresh PIE or reopened Designer, not the script log.

Fix:

- Save, verify dirty state, file mtime/size, and readback; restart PIE for anything that changes blueprint class defaults or bindings.

## Reset Or Clear Only Clears One Layer

Symptoms:

- After a full data reset, one subsystem still shows old values (draw counts, inventory, titles) while attributes and level are back to defaults.
- The reset "works" in PIE single session but old state returns after reconnect or another subsystem refreshes its UI.

Check:

- List every place that caches player progress: server archive fields, in-memory component caches, per-UID counters in save systems, and client-side UI/local caches. Reset must hit all of them, not just attributes.
- Presentation-locked operations (draw animations, multi-step rewards) should queue state-changing actions behind an animation lock released by an explicit RPC, with a timeout fallback; otherwise a reset or draw finishing mid-animation installs stale items.
- GM reset validation often checks fields the normal reset path does not set; keep verification fields consistent with the reset keys.

Fix:

- Clear archive + component caches + client UI in one flow and re-verify across a reconnect, not only in the same PIE run.

## Slot Types Without ZOrder And Overlay Placement

Symptoms:

- Calling `SetZOrder` on a widget slot does nothing or errors because the slot type (for example `BorderSlot`) has no such method.
- An overlay effect (glow sweep, flash) is created as a child of the wrong panel and is hidden behind another widget.

Check:

- Check the actual slot class before calling slot methods; only canvas slots expose `SetZOrder`.
- To layer over a composed widget, mount the effect on a sibling of the target inside the outer `CanvasPanel` (or the parent panel that supports ordering), copying the target's layout anchors so it aligns.

Fix:

- Move the overlay to the correct parent and duplicate the target's layout, then verify in PIE at normal and enlarged scale.

## Submode Matchmaking Configured But PIE Rejects The SubModeID

Symptoms:

- Starting PIE with `submode_id=<id>` fails with `PIE调试失败：项目设置中不存在 SubModeID=...`; runtime `SubUGCKey` stays 0.
- In-game fill logic also over-recruits or behaves inconsistently across repeated requests.

Check:

- A submode used by matchmaking must exist in project settings/entry config for the PIE launcher; the config table row alone does not register it.
- Team fill limits (`ApplyPlayerJoinLimitCount` and similar) accumulate per request; stop the previous pending request for the same team before issuing a new count, otherwise limits stack.
- Multi-team spawn points need two-way `IgnoreActorWhenMoving` between vehicles so they do not collide at start, and logic for one owner moving must not block the other.

Fix:

- Register the submode in project settings before trying PIE; verify the runtime key is non-zero. Verify fill behavior by repeating join/leave cycles in one session.

## Damage Source Or Crit Flag Lost Between Calculation And Display

Symptoms:

- Floating damage numbers cannot distinguish main cannon from turret hits, or crits show the same style as normal hits, even though the combat calculation knows the difference.
- An error appears only for AI-controlled monsters in the damage calculation: a field read on a controller exists only on player controllers.

Check:

- Return structured results (`(damage, isCrit)` or a table with source tag) from the authoritative combat function instead of re-deriving source/crit in UI from context.
- Guard player-controller-only fields with `IsPlayerController()` before reading them; AI controllers also reach damage calculation paths.
- Guard optional references (health bar player key, persist component on server) that can be nil for AI or before replication.

Fix:

- Pass the source and crit flag through the return value, keep main-cannon floating text independent from aggregated turret text, and verify with both a player-fired shot and a monster-involved hit.

## Teaching Answer Checklist

Before answering with code, make sure the answer says:

- Which file and function/table to edit.
- Whether the code is server, client, UI, GameState, GameMode, PlayerController, Pawn, or Action.
- Whether an RPC must be registered.
- Whether replication must be updated.
- How to test in editor/game.
