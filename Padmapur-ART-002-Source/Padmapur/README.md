# Padmapur Kumbha Jal

## ART-002 local review

This full project includes the Next.js website, all 840 original Godavari frames, the three GLB files, the approved art and fonts, and the edition journey updates. It runs independently of any previously installed project. Extract to a fresh directory. Keep your old project for comparison.

### Windows

1. Stop the previous local Padmapur server with Ctrl+C.
2. Open the extracted Padmapur folder and double-click Run-Padmapur.cmd. The first run needs an internet connection, Node.js and npm to install the dependencies pinned in package-lock.json.
3. Once Next.js shows Ready, visit [the homepage](http://localhost:3000/). Keep the terminal open. No global packages or PowerShell execution-policy changes are necessary.

For a manual launch in the extracted directory, run the following in PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev -- --hostname localhost --port 3000
```

On macOS or Linux use npm instead of npm.cmd. Stop the dev server before a production build. Run npm run build followed by npm start for a local production review.

### What to try

- Begin with the two women at the river. The optional sound is an original 12-second synthesised ambience.
- Scroll through the opening to the cupped hands. The homepage plays frames 1 to 361, then opens the illustrated story of the city’s name. [Full scroll film](http://localhost:3000/cinematic-preview) retains the complete 840-frame route.
- Select [Our name](http://localhost:3000/#legend) to jump to the four approved illustrations. Scroll in either direction or choose a page number. The arrow continues to the drawing. Reduced motion presents the four pages in reading order.
- At [The river in ink](http://localhost:3000/#story), scroll, drag the fold, use arrow keys or select a finish. A manual selection stays set for the rest of the visit. Ink and foil are related concept images. Architectural details differ at close range.
- At [Editions](http://localhost:3000/#editions), choose the bottle by name or swipe horizontally on mobile. Open Inspect in 360° for the existing WebGL viewer.
- Open [Craftsmanship](http://localhost:3000/#craft) after choosing an edition. Change views with the four controls, arrow keys, Home or End. Full bottle opens the matching portrait. Inspect in 360° loads the matching GLB. Closing the viewer returns focus to the same button.
- Royal Heritage retains the movable light on its lotus seal. Heritage and Modern Heirloom show close-ups from their original portraits. Return to Editions to change the bottle. The choice is also remembered on return from the film when session storage is available.
- At [The keepsake](http://localhost:3000/#home) and [Gifting](http://localhost:3000/#hospitality), verify that the earlier selection carries through to the artwork and email subject. Mail links open a draft. Nothing is sent automatically.

The scenes, people, packaging and product finishes are artistic visualisations. The text about the family is fictional. The architectural drawing and approved label are different illustrations. The water source, final sizes, packaging and brand lettering need independent verification before publication.

## Local checks

Use npm run lint and npx tsc --noEmit --incremental false. With a local server running, tests/legend.py, tests/ux001.py, tests/art.py and tests/viewer.py use Python Playwright with Chromium. The viewer suite also uses Pillow. The optional CHROMIUM_PATH and BASE_URL environment variables choose a browser and a local server. Run python tests/ux001.py to capture 18 journeys in ux/evidence. Set UX_OUTPUT to change the destination. No emails are sent. The current tests assume the unmodified pinned dependencies.

Earlier studio and film documentation is retained for reference in docs. It describes previous versions. The existing framework version and dependencies were kept for local compatibility. Review the dependency versions before any public release.
