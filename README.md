# Padmapur • Cinematic review

**Current version • Sprint 02.** Start with [the sprint report](docs/CINEMATIC-SPRINT-02.md) for setup, media and testing. The rest of this file describes the earlier Sprint 01 review package and patch.


Unzip and run `npm ci`, then `npm run build` and `npm start`. Open http://localhost:3000 in a modern browser. Use `npm run dev` for editing. The separate self-contained HTML is for download and review. It embeds every asset up front, so use Next.js for performance tests.

## Source and release boundary

Based on the Prajwal-ctrl/Padmapur main archive at 9e2f4c9d178c8939cf0aeb17278e07c1b9423b6f. The local feature/padmapur-cinematic-experience branch starts at an imported snapshot, with no upstream credentials or GitHub history. Repository access was read-only. The package includes a portable patch for use on a clean checkout of that upstream revision. From that checkout, create the feature branch with `git switch -c feature/padmapur-cinematic-experience`, then run `git am /path/to/Cinematic.patch`. Alternatively use the complete Padmapur folder directly. No merge or deployment has been performed.

The original Next.js 14.2.15 App Router project used a client page, global CSS, frame sequences and page-level React updates during scrolling. It already had Three.js, SVG illustrations and email links. Original assets, scripts, model, components, dependency lock and Next settings remain available. See ORIGINAL-README.md for historical notes only. No Firebase hosting files were present in this snapshot. Confirm external deployment settings separately. npm flagged the pinned Next.js version during installation. Upgrade to a supported patched release and retest in staging before public launch.

## Creative and technical decisions

A Sacred Moment, Preserved Forever. Follow dawn light from a reflection to a petal, a facet and a shelf. The eight chapters pair a wide setting with increasingly intimate details, then return to the scale of a room. The light is echoed across cuts. A continuous tracked highlight across every scene still requires matched final plates. The landscape is an interpretation of Nashik and needs local architectural review.

The research informed specific choices. Apple’s product reveals inspired a single controlled turn. For crystal and jewellery, the useful lesson from Baccarat, Lalique and Cartier was to give reflective edges space against dark surroundings. The shift to a home borrows the slower pacing of hospitality photography. The type system uses Cormorant Garamond, DM Sans and Noto Serif Devanagari. Font licenses are in public/film.

- app/page.tsx holds chapter copy, edition data, enquiry subjects and the mobile menu. The existing namaste@padmapur.in mail drafts remain. No message is sent automatically. The three designs are concepts. The existing 250 ml and 500 ml offerings are mentioned without assuming every edition comes in both sizes. Confirm pre-order status and gift packaging before publication.
- app/lib/cinema.ts reads native scroll position once per animation frame. CSS sticky stages handle pinning. No extra scroll engine is needed. Offscreen sequences are skipped and the turn cache retains up to 13 images. Reduced motion and supported Save-Data clients get stills and a stacked detail section.
- app/components/Inspect.tsx loads Three.js and the selected model on demand. Drag, pinch, wheel and left/right keys control the view. Escape closes it. With WebGL unavailable the dialog directs visitors back to the still image. The browser approximates foil and transmission. Validate final glass and water in Cycles.
- app/globals.css sets palette, type, masks, stage lengths and portrait framing. app/layout.tsx supplies title and description.

## Asset inventory

| Files in public/film unless noted | Origin and use | Review status |
| --- | --- | --- |
| dusk, phone, origin, home WebP | Generated campaign settings and portrait crop | Prototype. Check geography, label, shelf scale and typography before release |
| 642, 0a6, 951 WebP | Original Heritage, Royal Heritage and Modern Heirloom concept images | Approved design directions. No manufacturing approval implied |
| bloom00–20, turn00–40 WebP | Blender lotus and Royal 3.1 turn, denoised turn previews | Replace with higher sample and resolution renders, keeping the numbering or adjusting cinema.ts |
| Cap31, Foot31, foil WebP | Royal 3.1 Blender details and V3 foil study | Match foil and edge reflections to final master |
| Royal, Heritage, Modern GLB | Royal 3.1 and two V3 exports | Interactive prototypes. Royal is about 9 MB. Optimize before release |
| app/components/Lotus and GhatIllustration | Existing vector work | Reused in navigation and closing scene |
| Original public models, bottles, MP4s and split frames | Earlier site | Preserved outside the new playback path |
| V2 archive, V3 studio and Royal 3.1 Blender masters | Separate project files in Library | V2 superseded. Keep editable Blender files outside the web payload |
| Missing for production | Approved packaging proofs, matched 4K hero plates, verified location reference and real shelf photography | Review with brand owner before replacing campaign concepts |

## Browser review

Production build passed, including type checks. Initial JS reported by Next was 92.8 kB. Local headless Chromium with software graphics and no network throttling was used. Desktop and phone were tested separately. No field Core Web Vitals are available.

| Viewport | LCP | CLS | Longest recorded edition interaction | Forward and reverse turn test |
| --- | --- | --- | --- | --- |
| 1440 × 900 | 360 ms | 0.00075 | 48 ms | 60.4 rAF callbacks/s |
| 390 × 844 | 324 ms | 0 | 32 ms | 59.2 rAF callbacks/s |

The turn test sampled 121 frame callbacks across one forward and reverse pass. An earlier desktop run measured 47. This measures scheduling, not unique rendered frames or guaranteed display performance. Event Timing samples are not field INP. Production hosting, a cold mobile connection, physical iOS/Android, Safari, Firefox and screen readers remain unverified. Automated axe scans found zero violations in the initial desktop and phone states. This does not certify accessibility across all states.

Checked all chapter positions, mobile menu, edition-specific mail subjects, Royal inspection, arrow input, Escape and reduced-motion detail visibility. Opened all three models in the standalone HTML. Checked additional hero framing at 360 × 640, 600 × 840, 768 × 1024 and 1366 × 690. No live mail delivery was tested. See the accompanying screen captures for the visual review.
