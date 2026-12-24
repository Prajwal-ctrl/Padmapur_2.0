# Padmapur Kumbha Jal

A responsive Next.js concept site for Padmapur’s Nashik hospitality and gifting collection. The bottle, label artwork, lotus details, and Godavari ghat illustration are vector artwork. Edition-specific bottle SVG files are in `public/bottles/`.

## Run locally

1. Install Node.js 18.17 or later.
2. Open this folder in VS Code.
3. Run `npm install`.
4. Run `npm run dev` and open the local URL printed by Next.js.

## Experience notes

- Scroll the bottle chapter to travel a cinematic timeline: river rise, close look, 360° turn, 250 ml to 500 ml, then settle into the Sangrah gift box.
- Background layers (sun, ghats, river, gold) move at different speeds from the same scroll progress. The hero also responds lightly to the cursor on desktop.
- Drag the bottle to turn it. In the object chapter, open the seal and tap the pulsing details.
- The collection is two SKUs first — 250 ml keepsake and 500 ml welcome — with colour finishes as editions.
- Gifting is written for municipal corporations, five-star hotels, and government delegates. Corporate gifting is marked as the next chapter.
- Pre-orders are open; no customer or order count is claimed yet.
- Enquiry links open an email draft.

## 3D bottle model

Place a web-ready GLB at `public/models/padmapur-bottle.glb` (export with [`scripts/create_padmapur_bottle.py`](scripts/create_padmapur_bottle.py) in Blender if you have it). The site loads `/models/padmapur-bottle.glb`. If the file is missing, the journey uses the illustrated SVG bottle with the same scroll poses.

`prefers-reduced-motion` skips camera travel and pointer parallax.

The site is a frontend concept. Final source, product, compliance, and contact details should be confirmed before launch.
