# MCP UI And Widget Workflow

Use this branch for MCP requests about viewing UI, generating UI, modifying WidgetBlueprints, UMG layout, interactive buttons, or errors in generated Widget assets.

## Trigger Phrases

- `用MCP生成蓝图/UI`
- `用MCP查看这个UI`
- `用MCP操作Widget`
- `补Widget蓝图`
- `这个UI在哪里`
- `怎么都是白色的`
- `点击按钮要能交互`

## Required Reads

After the shared MCP setup in `mcp-integration.md`, read only UI/widget APIs:

```text
ctx:
py:index
py:workflow blueprint
py:workflow lua
py:workflow asset_browser
py:list widget_edit
py:widget_add
py:widget_remove
py:widget_inspect
py:widget_move
py:widget_wrap
py:widget_unwrap
py:widget_set_property
py:widget_slot
schema:UGCWidgetBlueprintFactory?level=full
schema:CanvasPanelSlot?level=full
schema:TextBlock
schema:Button
schema:Image
```

For viewing an existing UI, prefer `widget_inspect`, current editor context, and nearby Lua binding files. Do not read DataTable workflows unless the UI content is explicitly config-driven.

## Inspect Existing UI

For a detailed comparison between two WidgetBlueprint hierarchies, reusable Item/List design, or a replacement-readiness audit, also read `game-ui/umg-hierarchy-patterns.md`. The comparison is read-only unless the user separately authorizes an exact asset mutation.

Load nearby working UI assets and inspect their trees:

```python
from unreal_engine.classes import Blueprint
bp = ue.load_object(Blueprint, '/Project/Asset/UI/MainUI.MainUI')
tree = ue.widget_inspect(bp)
```

Check:

- asset class is a WidgetBlueprint/UGCWidgetBlueprint;
- root panel and named controls exist;
- button names match Lua fields;
- slots show expected position/size;
- Lua creates the UI through the existing UIManager or project pattern.

Token budget: pass a widget name to `widget_inspect` when possible and inspect only the subtree or controls needed. For a large screen, read the root child names first, then drill into the target branch instead of dumping the whole WidgetTree.

## Read Default Text And Style From A WidgetBlueprint

`widget_inspect` proves hierarchy and slots, not `Text`, `ColorAndOpacity`, or `Font`. To see what the designer actually left in the asset, load the WBP and walk the tree:

```python
wbp = ue.find_asset('/Project/Asset/UI/Foo/Foo.Foo')
root = wbp.WidgetTree.RootWidget

def walk(w, depth=0):
    if depth > 40:
        return
    d = w.as_dict()
    if 'Text' in d:
        color = d.get('ColorAndOpacity')
        print(w.get_name(), d.get('Text'),
              color.as_dict() if color else None)
    for slot in (d.get('Slots') or []):
        content = slot.as_dict().get('Content')
        if content is not None:
            walk(content, depth + 1)
    content = d.get('Content')
    if content is not None and not isinstance(content, str):
        walk(content, depth + 1)

walk(root)
```

- `ColorAndOpacity.as_dict()` gives the exact `SpecifiedColor`; `Font.Size` and `Font.FontObject` live under `Font`.
- Designers often leave placeholder copy (`99`, `10`, duplicated rows) and static colors. Before binding dynamic text, decide whether to preserve the original Font/Color and replace only `Text`, or to restyle deliberately.
- An `Image` with `Brush.ResourceObject == None` plus a non-zero `ColorAndOpacity` alpha renders as a solid tinted 32×32 block in the Designer; runtime `SetBrushFromTexture` hides it, but the Designer looks broken. Give reusable templates a real default brush, or set decorative images to alpha 0/collapsed.
- `TextBlock.Font.FontObject == None` is the usual cause of Chinese showing as square boxes. Clone the Font struct from an existing Chinese TextBlock and use the project font (`/Game/UMG/Fonts/ZZGF`, typeface `Font`); assigning only `Font.Size` is not enough.
- When a child fills its parent, slot `Bottom`/`Right` are insets. `Bottom=-24` stretches 24px past the parent; that turns a circle into an oval. Use positive insets.
- Collapse duplicate or hidden placeholder rows that have no data source; do not leave two identical rows visible.
- Runtime TextBlock color uses a SlateColor table, not a bare LinearColor:

```lua
local tbColor = {
    SpecifiedColor = KismetMathLibrary.MakeColor(0.078, 0.314, 0.095, 1),
    ColorUseRule = 0,
}
self.TextBlock_Condition:SetColorAndOpacity(tbColor)
```

## Create WidgetBlueprint Correctly

Do not assume `ue.create_blueprint(UserWidget, path)` creates editable UMG. It can create a plain `Blueprint`, then `widget_add` fails with:

```text
widget_add: arg1 must be a UWidgetBlueprint
```

Use `create_asset` with `UGCWidgetBlueprintFactory`:

```python
from unreal_engine.classes import UserWidget, Blueprint

factory_cls = ue.find_class('UGCWidgetBlueprintFactory')
asset_cls = ue.find_class('UGCWidgetBlueprint')
factory = ue.new_object(factory_cls)
factory.ParentClass = UserWidget

bp = ue.create_asset('MilitaryRank', '/RedCliff/Asset/UI/MilitaryRank', asset_cls, factory)
bp = ue.load_object(Blueprint, '/RedCliff/Asset/UI/MilitaryRank/MilitaryRank.MilitaryRank')
assert bp.get_class().get_name() == 'UGCWidgetBlueprint'
```

## Add Controls

Use `widget_add` for hierarchy:

```python
ue.widget_add(bp, 'Image', 'Image_Backdrop', 'CanvasPanel_0')
ue.widget_add(bp, 'TextBlock', 'TextBlock_Title', 'CanvasPanel_0')
ue.widget_add(bp, 'Button', 'Button_Upgrade', 'CanvasPanel_0')
ue.widget_add(bp, 'TextBlock', 'TextBlock_UpgradeButton', 'Button_Upgrade')
```

Keep widget names aligned with Lua fields, such as `Button_Upgrade`, `TextBlock_Cost`, and `TextBlock_CurrentRank`.

## Layout

First try `ue.widget_slot`. If it fails or `widget_inspect` still shows default `Pos: 0,0, Size: 100,30`, write the `CanvasPanelSlot` directly:

```python
from unreal_engine import FVector2D

widgets = {w.get_name(): w for w in bp.WidgetTree.AllWidgets}
btn = widgets['Button_Upgrade']
btn.Slot.SetPosition(FVector2D(800.0, 516.0))
btn.Slot.SetSize(FVector2D(290.0, 58.0))
btn.Slot.ZOrder = 4
```

## Window-mode root layout

Most project pages are centered window-mode UIs, but the root viewport must remain full-screen. Use a full-screen `CanvasPanel` or anchored `ScaleBox` for resolution adaptation, then place the visible panel in a fixed-size centered child window. Do not use the Workbench image bounds or visible window bounds as the root canvas size.

Recommended ownership:

```text
CanvasPanel_0                 # full viewport, for example 1920x1080
  MaskOrOutsideClickLayer    # optional full-screen modal layer
  ScaleBox_Window
    CanvasPanel_Window       # fixed-size centered child window
      panel/header/content/buttons
```

- In the UMG designer, the selected root boundary must cover the entire preview; a half-size `640x360` root with `1920x1080` children is a layout failure even when overflow remains visible.
- Keep window children in window-local coordinates. Center or scale the window as one unit instead of scaling every child independently.
- Define an explicit outside-click policy: use `SelfHitTestInvisible` on a non-modal full-screen root, or a full-screen mask/`Button` when clicks outside the window must be blocked or close the page.
- Before Lua binding, verify root size/anchors, centered window bounds, child containment, DPI scaling, and button hit regions in the editor.

## Refine An Existing Widget Hierarchy Without Moving The UI

Use this branch when a Cowart/workbench page looks correct but its WidgetTree is visually grouped and structurally flat. Report:

```text
UMG_HIERARCHY_VISUALLY_GROUPED_BUT_FLAT
```

Before reparenting, apply the runtime-control inventory and component-ownership checks in `game-ui/umg-hierarchy-patterns.md`. A visually cleaner candidate is not a drop-in replacement when required Lua fields, list callbacks, visibility states, or hit regions are missing.

### Ownership

- Inspect the real predecessor WidgetTree and Lua bindings first. Group by business responsibility, not visual overlap alone.
- Give every independently movable unit a semantic parent `CanvasPanel`: portrait, header/tags, progress, stats, one effect row, plan tabs, stage path, or one resource item.
- A component owns its complete movable bundle: skin/artwork, icon, native text, progress, badge, and interaction hot zone. A background `Image` is a child, not a container.
- Preserve existing `Button` identity. Reparent the same Lua-facing Button and keep its name, text child, `WidgetStyle`, `RenderOpacity`, and binding.
- Opacity `0` may be an intentional click hot zone. Group that Button with the visible arrow/icon.

### Coordinate-Preserving Reparent

Capture parent, position, size, Z-order, and page-space position before writes. Validate current ownership, then create groups inside one PRV transaction. For children sharing one parent, use their union bounds and convert to group-local coordinates:

```python
from unreal_engine import FVector2D

ue.widget_add(bp, 'CanvasPanel', group_name, parent_name)
group = ue.find_object(bp.get_path_name() + ':WidgetTree.' + group_name)
group.Visibility = 4  # SelfHitTestInvisible
group.Slot.SetPosition(FVector2D(group_x, group_y))
group.Slot.SetSize(FVector2D(group_width, group_height))
group.Slot.ZOrder = group_z

old_position = child.Slot.GetPosition()
old_size = child.Slot.GetSize()
old_z = child.Slot.ZOrder
child.GetParent().RemoveChild(child)
new_slot = group.AddChildToCanvas(child)
new_slot.SetPosition(FVector2D(
    old_position.x - group_x,
    old_position.y - group_y,
))
new_slot.SetSize(old_size)
new_slot.ZOrder = old_z
```

For different source parents, convert page-space coordinates into the new parent's local space first. Never subtract unrelated local coordinates.

Use `CanvasPanelSlot.SetPosition()` and `SetSize()`. Do not assign `CanvasPanelSlot.LayoutData`, `Offsets`, or a rebuilt layout struct in this UE4 wrapper; that can silently zero slots.

After grouping, parent Z-order controls sibling-component ordering; child Z-order applies only inside the component. Keep backgrounds low, content above them, and navigation/hot zones above overlapping rows.

### UE4 Cache And Rollback Traps

- `ue.widget_add()` can create a widget before `bp.WidgetTree.AllWidgets` refreshes. Resolve it with `ue.find_object(bp.get_path_name() + ':WidgetTree.' + group_name)` until compile/reload.
- A cancelled transaction can remove the widget from `AllWidgets` while transiently reserving its UObject name. The next add then fails with `widget_add: widget '<name>' already exists`.
- On that conflict, do not delete the asset or blindly rerun. Prefer an editor restart; otherwise use a fresh semantic name and verify after reload that no orphan serialized.
- Send planned writes through native MCP or `POST /call` with `plan_id`; do not use a shortcut endpoint that drops PRV metadata.
- If the bridge disconnects after a long write, inspect editor logs, the saved tree, and `package_is_dirty()` before retrying. A transport timeout is not proof that the editor mutation failed.

### Verification

1. Back up the `.uasset` outside the project and confirm PIE is stopped.
2. Compile/save, then reload every new parent, child count, `Visibility`, and Button owner.
3. Compare all moved widgets' page-space positions; require `POSITION_PRESERVATION=PASS` with zero errors.
4. Read back Button child names, opacity, and normal brush `ResourceObject` paths.
5. Require `package_is_dirty() == False`.
6. Reopen the WidgetBlueprint and visually check occlusion, Z-order, text, icons, progress bars, and click hot zones.

`widget_inspect` and coordinate tests prove structure and layout, not final rendering or interaction. Keep changes uncommitted unless the user asks for a commit.

## Text And Styling

`widget_set_property` may fail for struct/style properties such as `ColorAndOpacity`, `Font.Size`, `BackgroundColor`, or slate brushes. The symptom is a correct widget tree with default white or pale gray visuals.

Do not keep retrying `widget_set_property` for visual style after this symptom appears. Discover real widget functions and call them directly:

```python
for name in ['Image_Backdrop', 'TextBlock_Title', 'Button_Upgrade']:
    widget = widgets[name]
    funcs = [f for f in widget.functions()
             if 'Color' in f or 'Brush' in f or 'Text' in f or 'Font' in f or 'Style' in f]
```

Reliable choices:

- `Image.SetColorRGBStr('#RRGGBBAA')` for tinting simple generated Image blocks.
- `TextBlock.SetText(text)` and `TextBlock.SetColorRGBStr('#RRGGBBAA')` for labels.
- `Button.SetBackgroundColor(FLinearColor(r, g, b, a))` for button background tint.
- `Button.SetColorAndOpacity(FLinearColor(1, 1, 1, 1))` if button content appears dimmed.

Minimal style write test before styling the whole UI:

```python
widgets['Image_Backdrop'].SetColorRGBStr('#050506FF')
widgets['Image_TitlePlate'].SetColorRGBStr('#F2F0E8FF')
widgets['TextBlock_Title'].SetColorRGBStr('#111111FF')
ue.compile_blueprint(bp)
bp.save_package()
```

Refresh or reopen the WidgetBlueprint. If the three controls changed color, apply the full palette. If not, inspect functions/properties again before bulk styling.

## Runtime Text Inside A ScaleBox

Symptoms:

- A value such as `157/9999` renders smaller than neighboring numbers and sticks to the top of its row.
- The TextBlock asset itself is unchanged, but a longer runtime string looks misaligned.

Cause and check:

- A parent `ScaleBox` shrinks the whole text block to fit the wider string; `TextBlock` defaults to top vertical alignment, so the scaled-down text looks offset.
- For a runtime-only fix, set the alignment in Lua `Construct` instead of editing the UMG asset:

```lua
self.TextBlock_Currency_3:SetVerticalJustification(ETextVerticalJustify.Middle)
```

- Re-run PIE and confirm the value is vertically aligned with its neighbors. If the digits must match neighboring font size exactly, that is a different change (split current value and maximum into separate TextBlocks), not an alignment fix.

## Imported PNG Is Blank Or White

Use this branch when imported PNG assets exist and native text renders, but Image layers, icons, buttons, or artwork remain blank. A common UE4 UGC failure is:

```text
Image.BrushImage = Texture2D
Image.Brush.ResourceObject = None
```

`BrushImage` is not proof that UMG can render the texture. `widget_set_property(bp, name, 'BrushImage', path)` may succeed and read back correctly while the real `FSlateBrush` still has no resource. Report this diagnosis as:

```text
UMG_IMAGE_BRUSH_RESOURCE_UNBOUND
```

Read both properties before changing texture import settings:

```python
image = ue.find_object(bp.get_path_name() + ':WidgetTree.Image_Layer')
brush_image = image.get_property('BrushImage')
brush = image.get_property('Brush')
resource = brush.get_field('ResourceObject')

assert brush_image is not None
assert resource is None  # confirmed failure
```

Repair the real brush through a referenced struct. The `.ref()` call is required in this editor build; mutating a copied struct or assigning it back may appear successful but reload with `ResourceObject = None`:

```python
texture = ue.load_object(
    ue.find_class('Texture2D'),
    '/Project/Asset/UI/Textures/panel_main.panel_main',
)
image = ue.find_object(bp.get_path_name() + ':WidgetTree.Image_Layer')

brush = image.get_property('Brush').ref()
brush.set_field('ResourceObject', texture)
brush.set_field('DrawAs', 3)  # Image in the current UE4 build

ue.compile_blueprint(bp)
bp.save_package()
```

For batch assembly, verify every Image after save:

```python
missing = []
for name in image_names:
    image = ue.find_object(bp.get_path_name() + ':WidgetTree.' + name)
    resource = image.get_property('Brush').get_field('ResourceObject')
    if not resource:
        missing.append(name)

assert missing == []
```

Also check for a second failure mode:

```text
UMG_IMAGE_LAYER_CONFLICT
```

Legacy background/title Images can remain visible above or below the reconstructed layer, producing a white board, duplicate title, or mixed old/new UI. Inspect the actual WidgetTree and slot order, then collapse only verified legacy visual widgets. Do not collapse a parent that still owns required Buttons, native text, dynamic child widgets, or Lua-facing controls.

Required validation order:

1. Back up or duplicate the WidgetBlueprint; use PRV before mutation.
2. Confirm source PNG dimensions and alpha are valid.
3. Confirm `BrushImage` and `Brush.ResourceObject` separately.
4. Repair the referenced `FSlateBrush` with `.ref()`.
5. Compile and save.
6. Reload and assert every expected `ResourceObject` is non-null.
7. Reopen the WidgetBlueprint and visually verify the rendered editor result.

`widget_inspect` proves hierarchy and slot layout only. It does not prove that a bitmap rendered.

## Designer Preview Staleness After Programmatic Edits

Report this diagnosis when the WidgetTree readback and the Designer disagree:

```text
UMG_DESIGNER_PREVIEW_STALE
```

Symptoms:

- `widget_inspect` and property readback show the new layout, visibility, or brush, but the open Designer still draws the old header, old background, or a widget that was removed.
- Moving a slot updates the preview immediately, while `Visibility`, brush changes, and removed widgets do not.
- `compile_blueprint` plus `save_package` does not refresh the preview.

Cause and diagnosis:

- Direct Python writes do not notify the WidgetBlueprint editor, so the preview keeps the Slate state it was built with. Slot positions and text apply to the live widget objects; Slate visibility, brushes, and child structure do not.
- Use a reversible move test to prove which side is stale: move the suspect widget by a large offset, compile, and screenshot. If the preview moves but still shows stale visibility or brushes, the asset is correct and the preview is stale.

Refresh the preview:

```python
ed = ue.find_editor_for_asset(bp)
ed.close_window()          # ue.close_editor_for_asset may not close the tab
ue.open_editor_for_asset(bp)
```

- Confirm the tab really closed with `ue.get_all_edited_assets()` (the asset must disappear from the list) before reopening.
- Restarting the editor also rebuilds the preview.
- Judge visibility, brush, 9-slice, and widget-removal changes only after a real reopen or a fresh PIE session.

## Brush And 9-Slice Changes Need A Rebuilt Preview

- `Margin` is normalized per texture; different UIs in the same project may use different values for the same texture. Copy the values from a known-good peer that uses the texture at a similar size instead of inventing them.
- A wrong margin can make an Image render as oversized borders or disappear. Do not judge the change from the open Designer; save, reopen the tab (or start PIE), and compare against the source texture.

## Lua Field Binding For Widgets Added Through MCP

- A widget added with `widget_add` exists at runtime (`GetWidgetFromName` finds it) but the Lua field is nil, so `self.NewWidget` throws `attempt to index a nil value (field 'NewWidget')`.
- The UGC Lua widget binding list is not updated by external widget additions; adding the annotation line alone does not create the field.
- Read it defensively in the owning screen's Lua:

```lua
local widget = self.NewWidget or self:GetWidgetFromName("NewWidget")
if widget ~= nil then
    widget:SetText(text)
end
```

- Prefer adding widgets that Lua owns from the start. When extending a shared official widget (for example a shop purchase popup), use the fallback above and verify in PIE.

## Rebinding After An Art Rework

When the artist replaces a WidgetBlueprint skin, the existing Lua is the behavior contract: map the new tree onto the old callbacks, data owners, and refresh functions. Do not add, remove, or change gameplay rules while rebinding.

1. Dump the new tree with names, classes, and `bIsVariable` (use the safe read pattern in `pitfalls.md` → Widget Dump Script Kills The Editor), then list every widget name the old Lua touches (button handler tables, `GetWidgetFromName("...")` literals, annotation block).
2. Reconcile the two lists into four buckets: present, missing, renamed, class-changed. Only missing and class-changed entries need code work; present entries usually need nothing.
3. Expect these art-side changes in a rework:
   - Static duplicated cards become `ReuseList2` + an Item WidgetBlueprint (`ItemClass`). Bind clicks in `OnAfterNewItem` and read the old per-card children with `CardItem:GetWidgetFromName(...)`; keep the old `Button_Turret_N_OnClicked` callbacks and route them by index + 1.
   - `Image` layers behind exclusive states become `WidgetSwitcher` children (selected/normal tab skins, plus/lock icons). Drive them with `SetActiveWidgetIndex` instead of per-layer `SetVisibility`, and define the index mapping beside the binding code.
   - Label and value pairs are split: the label (`攻击力：`) stays a static `TextBlock`, the value control receives the number only. Do not write the label into the value control.
   - A control the old Lua used as a status line may now be a section title (for example `TextBlock_Status` = `攻击角度预览`). Stop overwriting it and note that in the code comment.
4. Value controls left at auto names (`TextBlock_8`) and not marked `Is Variable` are still reachable with `self:GetWidgetFromName("TextBlock_8")`; prefer that over renaming the asset, and verify the text actually updates in PIE.
5. A custom Item instance (`Turret_Item_C`) has no `SetBrushFromTexture` and no `SetColorAndOpacity`; set its inner `Image_ItemIcon`, `TextBlock_Count`, and `Image_Selected_Light` instead of treating it as an Image.
6. Syntax-check the Lua outside the editor (`lupa.LuaRuntime().compile(source)`), then verify in mobile PIE: list item count, click binding, slot icon and plus/lock state, detail values, and the tab switcher.

## Create UI Textures Programmatically

For generated icons or padded source art, create the texture directly instead of importing a PNG:

```python
pkg = ue.get_or_create_package('/Project/Asset/UI/Textures/Icon_New')
t = ue.create_texture(pkg, 'Icon_New', width, height, bytearray(bgra_bytes))
t.set_property('CompressionSettings', 7)   # TC_EditorIcon in this build
t.set_property('LODGroup', 16)             # UI
t.set_property('MipGenSettings', 13)       # NoMipmaps
t.set_property('SRGB', True)
t.set_property('NeverStream', True)
t.set_property('CompressionNoAlpha', False)
t.texture_set_source_data(bytearray(bgra_bytes))
t.texture_update_resource()
t.post_edit_change()
t.save_package()
```

- `create_texture` takes exactly five arguments: package object, asset name, width, height, BGRA bytes. The first argument must be a package from `get_or_create_package`, not a path string.
- Complex properties such as `WidgetStyle` cannot be assigned directly (`Complex property 'WidgetStyle' cannot be assigned directly`); use `ObjectToolset` `GetProperties` / `SetProperties`. A failed write can leave earlier edits in memory, so re-inspect the tree before retrying. `FVector2D` / `FLinearColor` fields are lowercase in Python.
- First creation can silently drop alpha (transparent pixels read back with A=255). Setting `CompressionNoAlpha=False` and writing the source data again after the compression settings fixes it; verify by reading back a transparent corner pixel.
- Pixel format is raw BGRA. Read back with `texture_get_source_data()` and compare the length to `width * height * 4`.
- For small icon batches, prefer this path over `import_asset`: a batch import of generated icons blocked the editor long enough to time out in this build. If `import_asset` is unavoidable, import one file at a time and verify the asset exists on disk before the next.

## Read Texture Pixels For Visual Diagnosis

When a rendered Image looks wrong or the Designer is stale, inspect the texture itself:

```python
tex = ue.load_object(ue.find_class('Texture2D'), '/Project/Asset/UI/Textures/Icon.Icon')
w, h = tex.texture_get_width(), tex.texture_get_height()
data = tex.texture_get_source_data()      # bytearray, BGRA
corner = data[0:4]                        # transparent padding must be A=0
```

- Dump the raw bytes to a temporary file and convert them to PNG outside the editor when the art itself is in question. This separates "wrong texture" from "wrong brush or stale preview".
- Check `Brush.ResourceObject`, `DrawAs`, `Margin`, `ImageSize`, and `ColorAndOpacity` before changing import settings.

## Interaction Binding

For a clickable UI, verify both layers:

- WidgetBlueprint has named `Button_*` controls.
- Lua binds `OnClicked` or the project UI event pattern and calls the intended RPC/config update.

Prefer existing project UIManager and RPC patterns over one-off binding style.

## UI Asset Placement And External Edit Audit

Before adding textures or WidgetBlueprints:

- Inspect an existing sibling module and follow the project's placement convention. In RedCliff, textures live under `Asset/UIresources/<Module>/` and WidgetBlueprints under `Asset/UI/`; do not create a parallel `ArtSource/UI` or ad-hoc texture folder when an existing location already exists.
- Remove temporary source-image folders before committing; source art belongs in history or an external archive, not beside runtime assets.
- When auditing a UI change produced by another tool or person, determine whether the same asset path was replaced or a new duplicate asset was added. Load the path Lua actually references, compare names, hierarchy, and bindings, and verify in PIE. Do not assume the edited asset is the one the game uses.

## Save And Verify

For approved visual-to-UMG delivery, create the cross-stage `ui_delivery_contract` described in `references/ui-delivery-contract.md`. Export the current MCP readback as `umg-snapshot.json`, hash it, and run `scripts/game-ui/validate_ui_delivery_contract.py` after save/reload and Designer review. This catches stale Workbench evidence, wrong root space, missing runtime controls, unbound `Brush.ResourceObject`, unintended `Auto Size`, scrollbar reservation, negative-position policy violations, and audit output written inside the project.

Use a **Designer-first** verification ladder and report each level independently:

- **属性回读**: serialized properties, hierarchy, slots, brush resources, and package save state.
- **Designer 视觉**: reopened WidgetBlueprint rendering, geometry, clipping, Z-order, text proportion, and hit regions.
- **PIE 功能**: runtime creation, dynamic values, input callbacks, state switching, refresh, and close behavior.

Do not call a property readback a visual pass. Do not call a Designer screenshot a functional pass. For layout and style iterations, capture and approve the Designer result before starting mobile PIE unless the defect is runtime-only.

Always compile, save, reload, and inspect (`ue.compile_blueprint(bp)` is the usual step for non-UGC Blueprints; for a `UGCWidgetBlueprint` in this build it carries a crash risk, so save with `bp.save_package()`, check `bp.get_outer().package_is_dirty()`, and verify in a fresh PIE/Designer instead):

```python
ue.compile_blueprint(bp)
bp.save_package()

bp2 = ue.load_object(Blueprint, '/RedCliff/Asset/UI/MilitaryRank/MilitaryRank.MilitaryRank')
result = {
    'class': bp2.get_class().get_name(),
    'tree': ue.widget_inspect(bp2),
    'upgrade': ue.widget_inspect(bp2, 'Button_Upgrade'),
}
```

Verification must confirm:

- class is `UGCWidgetBlueprint`;
- required widget names exist;
- important slots show expected position/size;
- entry buttons in existing UI have matching Lua bindings;
- no wrong top-level asset path was created.

Do not treat `widget_inspect` as proof of color. Use it for hierarchy/layout, then use editor-visible refresh or direct property/function readback for style confidence.
