# 3D scenes are built in Blender

The owner of Apiway (2026-10-20): a 3D scene in an app is built in Blender, never as boxes in code.
A room drawn with Three.js primitives and live lights looks cheap: flat shadows, plastic surfaces, no
bounced light. People compare it with the best 3D sites they have seen, and those are made in Blender.

This applies to every 3D scene a person asks for: a room to walk through, a product to turn, a
building, a showroom, a map in 3D.

**Games are the exception (2026-11-13).** A 3D game (the `game` kit) runs on Three.js with live light,
because its world moves: levels from a grid or a GLB file, models from CC0 packs or Blender, PBR materials
and an environment map — the kit's `game/genres/fps.ts` and `game/engine3d/`. Baking light is optional there.

## The pipeline

1. **Model in Blender, from a script.** Run Blender with no window from your shell:
   `blender -b -P build_scene.py`. Keep the script in the app (`scene/`), so the scene can be rebuilt
   after any change. Real dimensions in metres, taken from the person's plan or photos.
2. **Real materials (PBR).** Base colour, roughness, normal maps. Take them from CC0 libraries
   (Poly Haven, ambientCG). Never a flat colour where a material should be.
3. **Real furniture and objects.** Ready models under CC0 or a licence that allows use in a product.
   Write the source and licence of every model in `scene/CREDITS.md`.
4. **Bake the light.** Render the light with Cycles and bake it into lightmaps. This gives most of the
   realism: soft shadows, bounced light, lamps glowing on walls. The phone shows the result and computes
   nothing.
5. **Export glTF/GLB** with Draco geometry and KTX2 textures. Target 15–25 MB for a whole scene, so it
   opens on a phone.
6. **Show it in the browser with Three.js**: AgX or ACES tone mapping, the same as in Blender, a light
   bloom on lamps, a camera at eye height (1.6 m) with a natural field of view.

## One to one with the photos

The owner of Apiway (2026-10-20, on a first restaurant model that only looked like its photos): the
geometry, the number and places of tables and chairs, the materials and the light must repeat the photos
one to one. Nothing is invented. The method:

1. **Match the cameras.** For every photo, put a camera in the scene where the photographer stood:
   position, height, direction, lens. Architectural photos are shot level: keep the camera level and
   move the frame with a vertical shift instead of tilting.
2. **Render side by side.** Render the scene from each of those cameras at the photo's size and put each
   render next to its photo on one sheet. Fix what differs, render again. Repeat until they match.
3. **Count from the plan and the photos.** The number of tables, the number of chairs at each and where
   they stand come from the plan; where there is no plan, count them in the photos. Do not fill an empty
   area with tables the photos do not show.
4. **The same materials.** Pick each texture by comparing it with the photo (planks, plaster, brick,
   leather, mesh). Give colours in linear values: Blender reads them as linear, and an sRGB value comes
   out much lighter than in the photo.
5. **The same light.** The same lamps in the same places (pendants, spots, strips, niches), daylight
   through the same windows and skylights, the sun where the photo shows its patches.
6. **Real shapes, not boxes.** Round the edges of everything that is not a wall (Bevel), smooth
   upholstery (Subdivision Surface), bend what is bent, taper legs, cut openings as true curves. Plants
   and generic objects come as ready CC0 models (Poly Haven). A scene built from sharp boxes is not done.

Keep the cameras in the scene file next to the photos' names, so anyone can render the comparison again.

## Things that move

Light is baked for one arrangement. When the person can move objects (tables in a restaurant, products
on a shelf):

- bake the light only on what never moves: walls, floor, ceiling, fixed fittings;
- every movable object is a separate model with its own baked shading and a soft contact shadow that
  moves with it;
- what must change live (a lamp turning green or red, a highlight on hover) is an emissive material or
  a small real-time light, never part of the bake.

## Controls

Two separate control schemes, chosen by the device and switched on the person's first action:

- **computer:** click to capture the mouse, mouse to look, WASD or arrows to walk, Shift to go faster,
  Esc to release; a dot in the centre, the object under it lights up, a click opens it;
- **phone and tablet:** a joystick under the left thumb, a swipe on the right half to look, a tap on
  the floor walks there, a tap on an object opens it.

Walls and furniture stop the camera. On a weak device the quality drops by itself.

## Where Blender runs

Blender runs on Apiway's server, not on the person's computer: `apiway.blender.run({ script, inputs,
outputs })` from the app's server code. Apiway runs `blender -b --factory-startup -P script.py -- <in> <out>`
(Blender 5.2, Linux, no window, no network): the script reads the materials and models you gave as
`inputs` (by `url` or `fileId`) from `sys.argv[-2]`, bakes, and writes the GLB (the native glTF exporter,
`export_draco_mesh_compression_enable=True`) into `sys.argv[-1]`. Poll `apiway.jobs.get(jobId)`; the GLB
is the job's file, kept for good. The person installs nothing. The job is billed to the owner's Apiway
credits by its seconds.

Every GLB the app keeps (a Blender job, a model made or taken with Game Assets) can be turned around by
hand on its own page in Apiway, a tab per model: `<Apiway address>/app/app-factory/<app slug>/models`
(`?m=<file id>` opens one model). Give the person that link after each new model, so they see it before it
is in the scene.

A model in another format — FBX, OBJ, glTF, STL, USD, .blend, IFC from Revit or ArchiCAD, COLLADA, 3DS, a .zip
with its textures — becomes a GLB with `apiway.blender.convert({ fileId | url, name })`, one call, no script of yours.
Revit .rvt, SketchUp, Rhino, DWG and STEP open only in their own program: the refusal names the export to ask the
person for (Revit → IFC). Never tell the person a format is not supported.

Until that server step is live for your app, build the 2D stand-in (a plan view or a photo gallery of the
room — never a scene of boxes), and put «3D scene» on the «To connect after the first version» list.
