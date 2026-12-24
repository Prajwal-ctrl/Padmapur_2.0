# Padmapur bottle model generator

`create_padmapur_bottle.py` builds an editable product scene and exports:

- `public/models/padmapur-bottle.blend` — editable Blender project with the bottle, studio camera, lights, and backdrop.
- `public/models/padmapur-bottle.glb` — web-ready bottle assembly with embedded materials.

## Run it

1. Install Blender from [blender.org](https://www.blender.org/download/).
2. Open Blender and choose **Scripting** from the workspace tabs.
3. Open `scripts/create_padmapur_bottle.py` in the Text Editor and press **Run Script**.
4. The two output files will be created under `public/models/` in this project.

The cap and tamper seal are separate objects. The site can rotate the model and animate the cap without an animation baked into the file. The label artwork in this first pass is modeled as editable detail; it can be replaced with final print-ready artwork when available.
