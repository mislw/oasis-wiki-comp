# External Model → UGC StaticMesh Asset

Use this workflow when the user wants to bring an outside 3D model into a UGC project: an AI-generated or downloaded mesh (FBX/OBJ/GLB, often millions of triangles with 4K textures), a Blender file, or a set of textures that must end up as a `StaticMesh` + material instance inside the editor.

It covers the Blender side (budget, decimate, re-UV, bake, export) and the editor side (import, material instance, save, verify) as one pipeline, because the two halves constrain each other: what the editor can import without crashing decides what the FBX may contain.

Read `references/mcp-integration.md` first for the MCP connection, PRV plans, and safety rules; this file only adds the asset-pipeline specifics.

## 0. Set The Budget From The Project, Not From The Source

Do not guess a triangle or texture budget. Measure comparable assets already in the target project and match the nearest size class.

```python
import unreal_engine as ue
mesh = ue.load_object(StaticMesh, "/<Project>/Asset/.../<Mesh>.<Mesh>")   # from unreal_engine.classes
tris = mesh.get_raw_mesh(0).get_wedges_num() // 3
```

Record triangle count, bounding size, texture resolution, and whether the mesh has LODs. A downloaded or AI-generated model is almost always far above the project's level; the target is the level of its own props of similar size, not the source quality. Going below the project's level loses silhouette, not texture detail — that is the point where the cut stops being worth it.

## 1. Blender: Decimate, Re-UV, Bake

Driven headless: `blender -b --python <script> -- <args>`. Keep scripts outside the folder holding the downloaded archive, pass every path as an argument, and never run the interpreter from inside the extracted folder.

Order that works:

1. Import the source, survey it (connected components, bounds, UV islands) before changing anything. Multi-view AI exports are often several overlapping closed meshes that do not agree with each other; merging them wholesale produces garbage. Fuse by sector with booleans if needed, triangulate after booleans, and patch UVs on cut faces by nearest-neighbour or they sample texel (0,0).
2. Decimate to an intermediate density first, then to the target.
3. **Re-UV the low poly** (Smart UV Project is enough) and **bake from the dense mesh** (Cycles selected-to-active). Collapsing an auto-generated atlas straight to the target tears the texture: collapse drags seam vertices into islands and triangles end up spanning gutters. Vertex-group protection of seams does not help; it just locks the vertices and stops the reduction.
4. Bake base color, roughness, and metallic through **Emission** — Cycles has no metallic pass and a diffuse bake drops the metal parts. Bake the normal map in the low poly's tangent space.
5. Check the result: 0 boundary edges, 0 non-manifold edges, and a multi-view render sheet compared against the dense version.

Blender gotchas seen in practice:

- `Image.save()` resolves relative paths against the `.blend` folder, so outputs silently land in the wrong place or vanish. `os.path.abspath` every argument in scripts.
- To read raw file values, set `img.colorspace_settings.name = "Non-Color"` after loading; otherwise sRGB decode changes the numbers you are measuring.
- Blender's bundled Python has no PIL. Use `numpy` plus `bpy.data.images` (`pixels.foreach_get` / `foreach_set`).

## 2. Export Geometry Only

Export the FBX with mesh geometry and UVs only — **no materials, no embedded textures**. An FBX carrying a material made this editor assert and crash on import (`Assertion failed: Entry->bReadCompleted == 1 [ShaderCodeLibrary.cpp:1335]`, preceded by shader-library lookup warnings in the log). Assets that were already imported at the moment of the crash are not written to disk, so the project stays clean.

Use ASCII asset names for everything exported; non-ASCII source file names may need fixing up after unzipping.

## 3. Import Into The Editor

- `ue.import_asset(src, dst)` returns a **single UObject**, not a list.
- Importing an FBX can open the editor's own FBX import-options window. MCP cannot drive that window on this build: the dialog tool only recognizes dialogs it opened itself, the window exposes no accessible children, and headless mouse clicks are disabled. While it is open the editor is modal and MCP reports `not_responding` — that is not a crash. Ask the user to press the import button, then continue.
- Imported assets live in memory only. Call `obj.save_package()` explicitly or nothing reaches disk.
- `ue.get_asset(path)` returns a Package, not the asset. Load with `ue.load_object(<Class>, "<path>.<Name>")`; classes come from `unreal_engine.classes`, not `ue`. `load_object` **raises** when the object is missing instead of returning `None`.
- Texture import defaults to sRGB on. Set `srgb = False` on roughness/metallic/ORM textures and set the normal map's compression settings.

## 4. Material Instance

Do not invent a parent material. Read the material of an existing comparable mesh in the same project and reuse its parent and slot names — that is what makes the new asset look like the rest of the project. On one observed project the chain was a mesh material instance → `M_UGC_Default_Emissive` (itself an instance) → `Master_BaseMat_StandardPBR` (a `Material`, so it cannot be loaded as `MaterialInstanceConstant`).

```python
mi.set_material_parent(parent)
mi.set_material_texture_parameter("BaseColor", tex)
mi.set_material_texture_parameter("NormalMap", normal_tex)
mi.set_material_scalar_parameter("Roughness", 0.5)
```

Observed on that parent material:

- Texture slots: `BaseColor`, `NormalMap`, `RMATexture` (packed occlusion/roughness/metallic), `Emissive`. Scalars such as `Metallic` / `Roughness` existed on the instance but had **no visible effect** — only the texture drove the look.
- A self-baked ORM texture in `RMATexture` rendered the model dark; pointing `RMATexture` at the parent default `T_LinearColor_RMA` (`/Game/Arts_Scenes/Textures/_BaseTextures/`) rendered it correctly, matching the Blender preview. **Why the self-baked texture fails is unverified.** The only clue: the compressed data (`texture_get_data()`) differed strongly from the source (`texture_get_source_data()`) on the self-baked texture's occlusion channel while the default texture and flat probe textures compressed to near-equal channels. Compression settings are the suspected cause but were not confirmed; `CompressionNoAlpha = True` alone did not fix it. Treat "use the parent default RMA texture" as a working workaround, not as an explanation.

Reading and writing the parameter arrays:

- Elements of `TextureParameterValues` / `ScalarParameterValues` / `VectorParameterValues` are structs with `ParameterName` / `ParameterValue` / `ExpressionGUID`. Read with `e.get_field("ParameterName")`; attribute access raises `unable to find property`.
- Write them through the Object toolset `SetProperties`; textures are `{"RefPath": "..."}` inside `ValuesJson`. **Shrinking an array only removes from the tail.** To delete an item in the middle, first overwrite the full length with the kept items in the target order (pushing the unwanted item to the end), then write the shorter length.
- A mesh's material slot is `mesh.as_dict()["StaticMaterials"][0].set_field("MaterialInterface", mi)` followed by `post_edit_change()` + `save_package()`. `set_editor_property` does not exist on this build, and the Object toolset's `GetProperties` cannot read `StaticMaterials`.
- `Texture2D.as_dict()` fails on this build (`unsupported value type DoubleProperty ...`); read properties one by one with `get_property`.

## 5. Verify Visually, And Do Not Trust A Hypothesis

- The static-mesh editor preview does **not** rebuild after parameter or texture changes — `post_edit_change`, `texture_update_resource`, and `redraw_all_viewports` are not enough. Close and reopen the asset editor (`ue.close_editor_for_asset(mesh)` + `ue.open_editor_for_asset(mesh)`).
- After reopening, the window may not be maximized and the capture region may not contain the model. Maximize first and confirm the region before measuring anything; two screenshots taken in different window states are not comparable.
- Compare variants in the **same** window state with a fixed crop region, and check the files are not byte-identical before reading numbers out of them.
- Do not declare the look fixed because a plausible cause was removed. Reopen, look, and measure. A wrong "it's just the viewport not refreshing" conclusion cost a full round of invalid A/B tests here.
- After any test that changes textures or parameters, restore the known-good configuration before handing the editor back. Leaving a probe texture bound is how the asset goes black again.

## Do Not

- Do not rename an existing asset with `ue.rename_asset` on this editor build. It was tried three times and corrupted the asset each time: it can leave an empty in-memory Package holding the destination name, or move the object without renaming it (`package ... has no top level object named ... after rename, the package name and the inner object name are out of sync`, then an `Ensure condition failed: !ObjectPath.Contains(TEXT("."))` dialog), write an empty package to disk, and repoint the mesh's material slot at a broken path. A follow-up `ReloadAsset` triggered the shader-library assertion above and crashed the editor. Ask the user to rename in the content browser instead. If a rename did fail, re-check `StaticMaterials[0].MaterialInterface.get_path_name()` afterwards.
- Do not try to clear an orphan Package in memory. `unload_package` refuses a modified package, `delete_asset` opens a blocking dialog, and `delete_object` removes the file but not the in-memory object, so a later create reports `Object already exists ... (in memory, type='Package')`. Only an editor restart frees the name.
- Do not use `ue.create_asset` for a `MaterialInstanceConstant`; it requires its factory (`UGCMaterialInstanceConstantFactoryNew`). Use the Asset toolset's `CreateAssetWithFactory` with the parent path in the factory properties; `ListCreatableAssetTypes` / `DescribeAssetFactory` list the available factories.
- Do not rely on `alert_resolve` to dismiss engine dialogs on this build; it reports `ALERT_RESOLVE_INTRANET_ONLY`. Engine dialogs need a human click.
- Do not commit the imported asset folder, delete project files, or push without the user asking.

## Reusable Snippets

```python
import unreal_engine as ue
from unreal_engine.classes import StaticMesh, MaterialInstanceConstant, Texture2D

mesh = ue.load_object(StaticMesh, "/<Project>/Asset/<Folder>/<Mesh>.<Mesh>")
mi = ue.load_object(MaterialInstanceConstant, "/<Project>/Asset/<Folder>/<MI>.<MI>")

for e in mi.as_dict()["TextureParameterValues"]:
    print(e.get_field("ParameterName"), e.get_field("ParameterValue").get_path_name())

mesh.as_dict()["StaticMaterials"][0].set_field("MaterialInterface", mi)
mesh.post_edit_change()
mesh.save_package()
mi.save_package()
```

## Procedural Mesh Tools (Sculta) For Effects

- Sculta (E:/sculta on this machine) is suited to static mesh effects: fixed-shape debris, shards, or decorative props exported as geometry.
- Dynamic particle behavior (dissolve, smoke, animated sprite-like bursts) still belongs to engine particle systems; do not plan to author those as Sculta meshes.
- Exporting a Sculta mesh into an Oasis project through the normal FBX/static-mesh import path has not been verified end to end; treat import as untested until a fresh PIE confirms it renders and its materials resolve.
