# Padmapur • Cinematic sprint 02

This review builds on a73a6ee on the local feature/padmapur-cinematic-experience branch. The Windows checkout is separate. No push, merge, deployment, changes to the dependency lock, metadata or Firebase settings. Original images, videos and models remain available. The earlier README describes Sprint 01.

## Review on Windows

Extract the new archive into a separate directory. In VS Code open the Padmapur folder containing package.json. Stop the earlier preview with Ctrl+C before using its port. From PowerShell run these commands in order.

```powershell
npm.cmd ci
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
```

Open http://localhost:3000 and scroll both ways. For an existing Git checkout at the first cinematic revision, the supplied patch is an alternative to the full source. Use git apply --check first. Do not apply this patch to the old GitHub main or to the already updated folder.

## Task register

| Task | Status | Change and review |
| --- | --- | --- |
| 001 | Implemented | Native modal and inert backdrop, scroll lock, original offset, focus loop and restoration, selected art while loading or on failure, reset camera, measured model bounds, warmer rim light. Dynamic Three.js loading, draw on demand. |
| 002 | Implemented | See media.csv. A technical inventory covers every public image, video, GLB and Blender file. Quality review focuses on the active campaign, groups duplicate sequence assets by source and excludes retired frames from playback. |
| 003 | Still fallback | Original full-size Royal concept, traced silhouette, dark studio, moving light mask and contact shadow. Crown to shoulders to label to foot, with a final shadow transition. No simulated rotation. |
| 004 | Still fallback | New generated open lotus campaign study on water, short camera move and dissolve to Cycles crystal. Desktop 1.52 viewport heights and phone 1.36, previously 2.4. Bud and petal movement remain pending. |
| 005 | Implemented | One native scroll scheduler with active chapter, sticky offsets, resize observer, pageshow and reverse scrubbing. Progressive light and depth. No GSAP in the original dependency tree. Avoided adding an unmeasured scroll smoother. |
| 006 | Implemented | Retained hero and headline, refined gold reflection and headline entrance, chapter contrast, active section links, navigation darkens during travel. |
| 007 | Partial | Stable ghat panorama, separate atmospheric and river light effects, moving crop. Architecture and river remain a single plate. |
| 008 | Implemented for review | Six new Cycles detail plates from Royal-31.blend. Editorial sequence with separate captions and independent crops replaces the long pinned slideshow. |
| 009 | Implemented | Three aligned silhouettes, edition themes, keyboard arrows, swipe, accessible controls and linked subjects. |
| 010 | Explicit fallback | Shelf mapping lives in app/lib/media.ts. Royal Heritage is identified in the keepsake chapter for every selection until matching scenes arrive. |
| 011 | Concept for review | Generated packaging shown with the selected design, explicitly labelled. Separate pre-order, personal, hospitality and corporate drafts plus clipboard copy. No send or availability claims. |
| 012 | Browser tested | Portrait framing, small-screen stage heights, safe-area spacing, reduced landscape pinning. Physical phones remain untested. |
| 013 | Implemented | Serif hierarchy, Devanagari spacing, visible focus ring, chapter feedback, contrast and touch targets. |
| 014 | Validation below | Production build, type check, lint, Chromium QA, media scan and performance samples. |

## Asset handoff

- The large Royal, Heritage and Modern portraits are concept art. The new reveal reuses the original 1122 × 1402 concept instead of enlarging 380 × 504 turn frames. Do not use these composites to infer changes to model geometry.
- gold, seal, relief, river, edge and petals are direct renders of the existing packed Royal Heritage 3.1 Blender source at 48 samples, followed by mild non-local means filtering and WebP encoding. The mesh and label were left intact. Source coordinates and camera settings are in docs/render-macros.py. These are review plates. Some grain and texture softness remain at high pixel densities.
- For the final reveal, supply a high-sample 2160 × 2700 or larger RGBA sequence with fixed registration, real rotation, lit shoulder cuts, controlled neck reflections and a contact/shadow pass. Supply graded mobile crops. Verify exact artwork and Devanagari text against approved print masters.
- For the lotus, supply a real bud, unfolding bloom, expanding ripples, petal macro and crystal match cut as consistent 4K landscape and portrait masters, with 48–72 distinct, denoised frames and no camera jumps. For the ghats supply aligned, independently masked sky, skyline, architecture, steps, river, reflection and foreground with 12% overscan and locally verified geography.
- Provide matching Heritage and Modern shelf images under the same lens and light. Supply approved physical packaging, lining, card, bottle fit, gifting terms, size availability and vector wordmark before launch. Replace the gift concept and sign off each edition.
- GLBs remain unchanged. Verify transmission on physical GPUs, compress textures and simplify dense geometry before launch. Real-time glass and foil approximate Cycles. Test on iOS Safari, Android Chrome and low-memory hardware. Review the existing Next.js 14.2.15 dependency warning and upgrade in a separate staging change before release.

## Implementation map

| File or folder | Change |
| --- | --- |
| app/page.tsx | Chapter markup, six studies, edition state, swipe and keys, shelf attribution, gift concept and email actions |
| app/components/Inspect.tsx | Accessible modal lifecycle, room and rim light, bounding-box fit, reset control and still fallback |
| app/lib/media.ts | Edition records, paths, portrait outlines, shelf mapping and detail plates |
| app/lib/cinema.ts | Native scroll progress, offscreen work gating, navigation and resize handling |
| app/globals.css | Responsive stages, moving highlight, product cutouts, gallery and invitation |
| app/components/ScrollFrameSequence.tsx | Legacy cache effect now responds to changed frame counts |
| public/film | Nine additions, including six newly rendered macros, two generated campaign concepts and one WebP derivative of the original Royal portrait |
| .eslintrc.json | Next core web vitals lint rules. The native img advisory is disabled for this pre-encoded art workflow. |
| docs | Tracker, media inventory and Blender camera script. The packed Royal-31.blend remains separate. |
| README.md | Links to current sprint, preserving original setup notes |

## Browser checks

An unmodified production build supplied 24 before captures. Subsequent passes covered the two viewer sizes, the new light treatment, UI changes and a compact-screen performance refinement. The review folder contains browser captures without artwork retouching. Some screenshots show sections mid-scroll.

- Chromium on Linux, software WebGL, same-host Next server, no network or CPU throttling. Desktop 1440 × 900. Portrait 320 × 568, 360 × 800, 390 × 844, 430 × 932 and 768 × 1024. Landscape 844 × 390. Repeated with swapped dimensions.
- For each of the three models at 1440 and 390, tested the real WebGL viewer, backdrop wheel, zoom, arrow input, camera reset, Tab loop and close. Both Escape and Close exercised across editions. Scroll offsets remained exactly 7205 and 6877 CSS pixels respectively on that run. Focus returned to the trigger and edition stayed selected. Emulated touch rotation and pinch on the flagship. Forced null WebGL context in separate runs and checked the still fallback and dismissal.
- Exercised navigation, horizontal swipe on the phone, keyboard edition changes, four selected-edition mail subjects, Royal shelf attribution, and clipboard readback. No emails sent. Reload retained scroll position at both 4876 and 3333 CSS pixels. Static-motion mode collapses both pins. Desktop and phone initial axe scans returned zero violations. No comprehensive assistive-technology certification.
- Native movement remains reversible. A moving overlay replaced per-frame masking and blur. A 121-callback forward and reverse reveal trace improved from 8.0 to 60.2 callbacks/s on desktop. This measures scheduling, not necessarily unique painted frames. Small screens skip long animated anchor jumps. One tablet interaction sample reached 784 ms, leading to a separate filter comparison and removal of portrait filters on compact screens.
- No existing automated test script in package.json. Production build, tsc --noEmit --incremental false and Next lint passed. The 454-row media audit records source pixels, bytes, use, intended replacement, and desktop/phone layout boxes for active media. Layout boxes precede transforms and may contain empty space from object-fit. Unused assets have no displayed dimensions. No historical frame or video is requested by the new page.

### Production measurements

The first-load JavaScript estimate from Next was 95.5 kB. LCP and CLS came from PerformanceObserver. The event column is the slowest recorded interaction event in the navigation and selector sample before opening 3D. It excludes other actions and cannot establish field INP. Results below combine the tuned desktop run and the final compact CSS pass.

| CSS viewport | LCP in ms | CLS | Sample event in ms |
| --- | ---: | ---: | ---: |
| 1440 × 900 | 572 | 0.00064 | 48 |
| 768 × 1024 | 284 | 0.00028 | 56 |
| 430 × 932 | 84 | 0 | 24 |
| 390 × 844 | 92 | 0 | 88 |
| 360 × 800 | 72 | 0 | 48 |
| 320 × 568 | 100 | 0 | 32 |
| 844 × 390 | 84 | 0.00065 | 48 |

Mobile reveal trace at 390 × 844 averaged 60.4 callbacks/s. No horizontal overflow, failed active image decodes, HTTP errors or browser errors in the final regression runs. During development a layout pass intentionally ran before all six macros were written and reported missing files. The final runs used the complete set. Device toolbar motion, slower networks, physical touch, production hosting and real-user performance remain unverified.

### Repeat the visual checks

1. Install with npm ci, run npm run build, then npm start on port 3000. Do not run dev and start in the same project simultaneously.
2. Scroll from dusk through lotus and light reveal, pause near 10%, 56% and 90%, reverse quickly and use each header link. Resize into landscape, reload in the middle, and repeat with reduced motion.
3. Use the named selectors, left and right arrows and a horizontal swipe. Compare the viewer, gift composition, lifestyle attribution and email subjects to the selection.
4. For each model, record scrollY, rotate, zoom, wheel over the backdrop, reset and cycle focus. Close by Escape and by button. Verify the opener, scrollY and selected edition. Disable WebGL and retry.
5. Compare the seven viewport captures and test copy on localhost. Confirm the address in the clipboard. Do not send test emails.
