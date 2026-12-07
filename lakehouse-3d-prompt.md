# Prompt for Claude Code: cinematic 3D real estate site ("lake → house → rooms → laptop → project board")

Copy everything below the line into Claude Code, from an empty project folder. Section 0 lists the image and video assets you should generate first with an AI image or video tool. The site also works without them, using placeholders.

---

## Role and goal

You are a senior creative front-end developer, the kind who builds Awwwards "Site of the Day" real estate websites. Build a complete, production-quality, single-page experience for a fictional luxury lakeside development. The page is one continuous cinematic journey with **4 acts**:

1. **The lake (hero):** a photoreal dusk scene of modern mountain houses on a lake. A huge white word sits *between* the image layers, so the rooftops cover it, and a mirrored copy fades into the water.
2. **The approach:** clicking a glowing hotspot on the central house zooms into it, anchored exactly on the hotspot. The scene then crossfades into the interior.
3. **The walkthrough:** scrolling moves the camera through the house room by room. Each room's title appears in the bottom-left corner, but only while the camera holds still. The last room is a study with a laptop on the desk.
4. **The project board:** the camera pushes into the laptop screen. That screen *becomes* the page: a project presentation called "THE LANTERN" with a big hero, then a horizontally scrolling architecture board built from **diagonally slanted panels** (Analysis → Guiding Idea → Spatial Function → Interior → Environmental Response) with stats, line drawings, a material palette and photos.

Keep all copy in one content file. Default UI language: **Hungarian**, but keep the brand words "ARDMERE" and "THE LANTERN" in English. Code, comments and file names must be in English.

## Tech stack

- Vite + vanilla TypeScript (strict). No framework.
- GSAP + ScrollTrigger for every timeline and scroll mapping. Lenis for smooth scrolling.
- Three.js only where the interior source needs it (see Act 3).
- Plain CSS with custom properties. No Tailwind.
- The output is static (`npm run build` → `dist/`). No backend.

## 0. Assets and placeholders

Read every asset from `src/config.ts`. **Do not download anything from the internet.** Where a file is missing, generate a convincing placeholder (SVG or canvas) so the whole journey still runs end to end. Expected files:

| File | Content |
|---|---|
| `public/hero/back.jpg` | Sky, forest and mountains only (the plate behind the word) |
| `public/hero/front.png` | Houses, terraces, rocks and lake, with a **transparent sky**. The lake area is included. |
| `public/hero/house-close.jpg` | Close-up of the central house at night (the zoom target) |
| `public/interior/walkthrough.mp4` | *Option A:* one continuous camera walkthrough video (front door → great room → kitchen/dining → study, ending on the laptop) |
| `public/interior/rooms/*.jpg` | *Option B:* one wide photoreal render per room |
| `public/interior/house.glb` or `.spz` | *Option C:* a 3D model or Gaussian splat of the interior |
| `public/lantern/*.jpg` | Exterior and interior photos for the project board |

Also write `ASSETS.md`. It must list the exact pixel sizes, framing rules and ready-to-paste AI image/video prompts for every asset, so all the images match: same house, same dusk light, warm interior glow, a camera at eye level for the interiors. Explain there how to cut `front.png` from a single hero render (mask the sky).

## Act 1: the lake (hero)

- Stack the layers in this DOM order: `back` → `headline` → `front` (absolute, full-viewport, `object-fit: cover`). Use one shared helper that converts *image-space* percentages to viewport pixels under cover-cropping. The headline position, the waterline and the hotspot all use it.
- **Headline:** "ARDMERE" (configurable), pure white, heavy geometric sans, uppercase, about 18–22vw, tight tracking, spanning nearly the full width. Position it so the **roofs and gables of the front layer cover the lower 25–40% of the letters**. Check this at 1440×900, 1920×1080 and 390×844 (on mobile, scale the word and shift the art direction).
- **Reflection:** clone the word under the waterline with `transform: scaleY(-1)`, `opacity: .35` and `filter: blur(2px)`, plus a `mask-image` / `-webkit-mask-image` linear gradient that fades it into the lake. Add a subtle animated SVG ripple (`feTurbulence` + `feDisplacementMap`), switched off under reduced motion.
- **Chrome:** a minimal top nav with a logo on the left, 4–5 small links in the centre and a pill-shaped CTA on the right, plus a short tagline and a "scroll / kattints" hint in the bottom-left. Keep it small and quiet; the image is the hero.
- **Parallax:** gentle mouse parallax on desktop (back < headline < front, max about 20px, lerped).
- **Hotspot:** a small glowing white dot with a pulse ring on the lantern by the central house's entrance. Its position lives in config as image percentages. Give it `aria-label` "Lépj be", focusable, and activated by Enter.
- The intro animation runs on load: the word rises slightly and fades in behind the roofs, then the reflection fades in.

## Act 2: the approach

On hotspot click:

1. Lock the UI and set `transform-origin` of the hero wrapper to the hotspot's *current* pixel position.
2. Animate scale 1 → 6 over **1.2s** (`power2.in`). Fade out the headline and nav in the first 40%. Show a quick zoom of `house-close.jpg` in the middle, crossfaded, so detail holds up at high scale.
3. When the zoom ends, crossfade into the interior over **400ms** (opacity only). The first interior frame must look like you are standing just inside the front door.
4. `history.pushState` to `#bent` so the browser back button returns to the lake.

Preload the interior while the hero is visible, so there is no hitch.

## Act 3: the walkthrough

Build an `InteriorSource` interface with three implementations, chosen automatically from whichever assets exist:

- **A. `VideoScrubSource` (preferred, most photoreal):** scroll scrubs `walkthrough.mp4` through `currentTime`. The video must be encoded with frequent keyframes; document this in the README, with an `ffmpeg -g 1` command. Fall back to an extracted frame sequence on a canvas if seeking stutters.
- **B. `ImageDollySource`:** each room is one wide render. Within a room, the camera "moves" by animating scale and translate of the image with slight multi-layer parallax. The transition between rooms is a push into a defined doorway rect (stored in config), crossfading into the next image, like walking through a door.
- **C. `ThreeSource`:** loads `house.glb`, or a Gaussian splat through a three.js splat renderer if available. The camera follows a `CatmullRomCurve3` through waypoints named `cam_<room>`. If none of the assets exist, generate a procedural placeholder interior here (boxes and planes, warm lights, wooden ceiling, big windows with a glowing mountain backdrop).

Every source follows the same **pacing rule**. Total scroll is divided into equal segments, one per room. Within each segment, **the first 70% is travel and the last 30% is a hold** in which the camera does not move. Implement this as a pure mapping function and unit-test it (Vitest).

Rooms (in config): **Bejárat** (The Front Door), **Nappali** (The Great Room), **Konyha és étkező**, **Dolgozószoba** (study with the laptop).

- **Room titles:** bottom-left, small, two-line, bold uppercase, white with a soft shadow, e.g. "THE FRONT / DOOR" plus a one-line Hungarian description. Fade and slide them in **only during that room's hold**, and fade them out the moment travel resumes.
- **UI that is always visible:**
  - a 2px progress line across the bottom;
  - a small logo and breadcrumb in the top-left;
  - a pill button **"Vissza a tóhoz"** in the top-right (the Escape key and the browser back button do the same). It reverses the journey: crossfade out, zoom 6 → 1 back to the lake, then reset scroll.
- **The end of the study segment:** the camera frames the desk, and the laptop screen shows a *live, scaled-down render of the Act 4 page* (a real DOM element transformed into the screen's rectangle, not a screenshot), so the next push is seamless.

## Act 4: the project board

- **The push into the laptop:** map the laptop screen rect (stored in config as source percentages) to the viewport and animate the Act 4 page from that rect to full screen (a FLIP-style transform, about 1s, `power3.inOut`). Meanwhile, scale up and fade the room. At the end, the page is a normal, fully interactive page.
- **Hero:** a full-bleed exterior photo; "THE / LANTERN" in big white type at top-left with a short spec list below it; a slim nav; key figures in the bottom-right (e.g. "640 m²", "2 710 m tszf.", "12 m belmagasság"); and a **diagonal white panel cutting across the bottom-left** with the label "ELEMZÉS".
- **Board:** a pinned section that scrolls **horizontally** (vertical scroll drives `x`). It is a strip of panels separated by **slanted edges** (CSS `clip-path` polygons at about 12–15°) that alternate between off-white `#F3F1EC` and warm taupe `#8C6F58`. Panels:
  1. **Elemzés:** a location map sketch, site stats (area, plot size, elevation), a small chart.
  2. **Vezérelv (Guiding Idea):** short text plus a white line-drawing house elevation on taupe.
  3. **Térfunkciók (Spatial Function):** a floor plan line drawing, a donut chart of space usage, a material/colour swatch column.
  4. **Belső tér (Interior):** a vertical stack of 3 interior photo crops and an isometric line drawing of the house.
  5. **Környezeti válasz (Environmental Response):** a section drawing, a sun-path diagram and a circular cropped exterior photo.
- **Board details:**
  - Every line drawing is inline SVG, animated with stroke-dashoffset as its panel enters.
  - Numbers count up when they appear.
  - Images get a slight inner parallax.
  - Show a thin progress indicator and panel labels.
  - At the end, scrolling continues into a normal contact/CTA footer.
- Keep the visual tone of an architect's presentation board: lots of whitespace, small uppercase labels, hairline rules, a strict grid.

## Quality bars

- **Performance:**
  - Animate only `transform` and `opacity`, except one-off clip-paths.
  - Lazy-load each act's heavy assets one act ahead.
  - Cap Three.js DPR at 2, and pause it when not visible.
  - Target 60fps on a mid-range laptop.
  - Keep the first contentful paint fast: the hero layers are small, responsive images (AVIF/WebP with JPEG/PNG fallback).
- **Mobile:** everything works with touch. On narrow screens, the board becomes vertical (the slants turn horizontal) and the interior uses source B if A stutters. If WebGL is unavailable, never use source C.
- **Accessibility:**
  - Every action has a keyboard path, with visible focus styles.
  - Under `prefers-reduced-motion`, zooms become fades, parallax and ripple turn off, and rooms change with short crossfades.
  - Provide a "Kihagyás" (skip) link that jumps straight to Act 4.
  - Use semantic HTML and alt text.
- **Never trap the user:** wherever the user is, the "Vissza a tóhoz" button, Escape and browser back always work. Model the journey as an explicit state machine (`lake → approaching → interior → pushingIntoLaptop → board`, plus the reverse transitions) in `src/state.ts`.
- **Code structure:** `src/acts/{lake,approach,interior,board}/`, `src/interior/sources/`, `src/ui/`, `src/lib/coverMap.ts`, `src/config.ts`, `src/content.ts`. Store every timing and magic number as a named constant in config (1.2s, ×6, 400ms, 70/30, the slant angle, colours).

## Process

1. First, write a short plan: the file tree, the state machine, and which interior source runs by default.
2. Build act by act, in order. After each act, run the dev server and **check it visually** with Playwright screenshots at 1440×900 and 390×844. Specifically verify that:
   - the roofs overlap the letters;
   - the hotspot stays on the lantern at both sizes;
   - no title is visible while the camera moves;
   - the laptop-to-page push lines up with the screen edges.
3. Finish with `npm run build` and zero TypeScript errors or console warnings. Write `README.md` (run, deploy, how to swap assets, how to encode the walkthrough video, where every tunable lives) and `ASSETS.md`.

## Definition of done

- [ ] The rooftops cover the "ARDMERE" letters at all test viewports, and the reflection fades into the lake
- [ ] Clicking the lantern zooms 6× in 1.2s, anchored on the lantern, then a 400ms crossfade leads into the front door
- [ ] Scroll walks through 4 rooms with 70/30 travel/hold, and titles appear only during holds
- [ ] The laptop screen shows the live project page, and the push into it is seamless
- [ ] The horizontal slanted-panel board works (and stacks vertically on mobile)
- [ ] The "Vissza a tóhoz" button, Escape, browser back and skip link work from every state
- [ ] Reduced-motion, no-WebGL and missing-asset fallbacks all run end to end
- [ ] The build is clean, and README.md and ASSETS.md are written
