# ARDMERE · The Lantern

Négy felvonásos, filmszerű weboldal React + Vite alapon:

1. **Tó** – rétegzett hero (hátsó kép → „ARDMERE” felirat → előtér), a tetők kitakarják a betűket, tükörkép a vízen, egérparallaxis, lámpás hotspot („Lépj be”).
2. **Közelítés** – 1,2 s-os zoom a lámpásra, puha radiális átúsztatás a közeli képre, majd a belső térbe (`#bent`).
3. **Bejárás** – görgetéssel vezérelt séta négy szobán át (70% mozgás / 30% megállás), a dolgozószoba laptopján élőben fut a projektoldal.
4. **Projekttábla – THE LANTERN** – a laptop képernyőjéből „kinyíló” oldal, vízszintesen gördülő, ferde panelekkel, animált rajzokkal és számlálókkal (mobilon függőleges).

## Futtatás

```powershell
npm install
```

```powershell
npm run dev
```

| Parancs | Mit csinál |
| --- | --- |
| `npm run dev` | Fejlesztői szerver (http://localhost:5173) |
| `npm run build` | Típusellenőrzés (`tsc -b`) + produkciós build a `dist/` mappába |
| `npm run preview` | A kész build kiszolgálása helyben |
| `npm test` | Vitest egységtesztek (ütemezés, homográfia, kamera, állapotgép, layout) |
| `npm run images` | Nyers fotók (`assets-src/`) → színkorrigált, reszponzív képek (`public/`) |

## Telepítés (deploy)

A `dist/` mappa teljesen statikus, bármilyen statikus tárhelyre feltölthető (Netlify, Vercel, Cloudflare Pages, GitHub Pages, S3).

- Az útvonalak hash-alapúak (`#bent`, `#projekt`), ezért nem kell szerveroldali átírási szabály.
- Ha nem a domain gyökerébe kerül (pl. GitHub Pages: `/repo-nev/`), állítsd be a `base` értéket a `vite.config.ts`-ben.
- Gyorsítótárazás: a `dist/assets/*` fájlnevei hash-eltek (hosszú cache mehet rájuk), a `public/` képeire érdemes rövidebb cache-t tenni.

## Felépítés

```
src/
  config.ts          minden hangolható érték (időzítések, kamerák, színek, útvonalak)
  content.ts         minden felületi szöveg (magyar)
  state.ts           állapotgép: lake → approach → interior → board (+ visszaút)
  director.ts        a felvonások közötti átmenetek (GSAP idővonalak, history, scroll-zár)
  acts/lake/         1. felvonás (hero, előtér-SVG, tükröződés, hotspot)
  acts/interior/     3. felvonás (görgetés → ütemezés → forrás)
  acts/board/        4. felvonás (tábla, rajzok, animációk)
  interior/sources/  InteriorSource megvalósítások: Video, ImageDolly, Three
  lib/               cover-leképezés, homográfia, ütemezés, assetek, scroll (Lenis)
plugins/assetManifest.ts   Vite virtuális modul: a public/ fájllistája buildkor
scripts/optimize-images.mjs képfeldolgozás (sharp)
```

### A bejárás forrásai (`InteriorSource`)

A forrást a `src/interior/pickSource.ts` választja ki automatikusan, ebben a sorrendben:

1. **Video** – ha van `public/interior/walkthrough.mp4` (vagy képkocka-sorozat a `public/interior/frames/` mappában).
2. **Képek (ImageDolly)** – ha megvannak a szobaképek (`public/interior/rooms/*.jpg`). *Ez az alapértelmezett, jelenleg ez fut.*
3. **Three.js** – ha van WebGL (a `public/interior/house.glb` modellt tölti be, ha nincs, procedurális házat épít).
4. **Placeholder** – vásznon rajzolt szobák, ha semmi más nem elérhető.

Kényszeríteni URL-paraméterrel lehet: `?source=video`, `?source=images`, `?source=three`, `?source=placeholder`.

## Assetek cseréje

Minden asset a `public/` alatt van, a kód a fájllistát buildkor olvassa be (nincs hálózati próbálgatás). **Ha egy fájl hiányzik, automatikusan tartalék lép életbe**, tehát bármelyik bátran cserélhető vagy törölhető.

| Fájl | Szerep | Ha hiányzik |
| --- | --- | --- |
| `hero/back.jpg` (+ `back-{1280,1920,2560}.{avif,webp,jpg}`) | Ég, hegyek, távoli part | SVG alkonyati ég |
| `hero/front.png` | Házak + tó, átlátszó éggel | Procedurális SVG előtér (jelenleg ez fut) |
| `hero/house-close.jpg` | Közeli kép a közelítéshez | Az előtér felnagyítva |
| `interior/rooms/{entrance,great-room,kitchen,study}.jpg` | Szobák | Three.js / placeholder |
| `interior/walkthrough.mp4` | Folyamatos bejárás-videó | Képes bejárás |
| `lantern/*.jpg` | A projekttábla fotói | Tónusos helykitöltő |

Fotók cseréje:

1. Tedd az új nyers fotót az `assets-src/` mappába a táblázatban szereplő néven (`back.jpg`, `entrance.jpg` stb.; lásd `scripts/optimize-images.mjs`).
2. Futtasd: `npm run images`.
3. Ha a képkivágás változott, igazítsd a kamerákat a `src/config.ts`-ben (`ROOMS[].start` / `hold` / `doorway`, a dolgozószobánál a `laptopQuad` – a laptop kijelzőjének négy sarka 0–1 közötti képkoordinátában, óramutató irányában a bal felsőtől).

Méretek, képarányok, AI-promptok és a `front.png` kivágásának menete: **[ASSETS.md](ASSETS.md)**.

## A bejárás-videó kódolása

Görgetésnél a böngésző a `currentTime` értéket állítja, ezért **minden képkockának kulcskockának kell lennie**, különben a tekerés akadozik:

```powershell
ffmpeg -i walkthrough-master.mov -an -c:v libx264 -preset slow -crf 20 -g 1 -keyint_min 1 -sc_threshold 0 -pix_fmt yuv420p -movflags +faststart -vf "scale=1920:-2" public/interior/walkthrough.mp4
```

- `-g 1 -keyint_min 1` – minden kocka kulcskocka (gyors, pontos ugrás).
- `-movflags +faststart` – a fájl eleje azonnal olvasható.
- `-an` – nincs hangsáv.
- A videó egy folyamatos séta a bejárattól a laptopig. Add meg a `VIDEO.holdTimes` tömbben, hány másodpercnél áll meg a kamera az egyes szobákban, a `VIDEO.laptopQuad`-ban pedig a laptop kijelzőjének sarkait az utolsó képkockán. A 70/30 mozgás–megállás arányt a kód kezeli.

Ha a böngésző mégis akadozik, képkocka-sorozatra is lehet váltani:

```powershell
ffmpeg -i public/interior/walkthrough.mp4 -vf "fps=24,scale=1600:-2" -q:v 3 public/interior/frames/frame-%04d.jpg
```

A `frames/` mappát a kód magától felismeri.

## Hol mit hangolj (`src/config.ts`)

| Blokk | Mire való |
| --- | --- |
| `HERO` | tetővonal, a betűk takarása (`headlineCover`, 0,25–0,40), felirat szélessége, vízvonal, hotspot helye, parallaxis, intro |
| `APPROACH` | zoom időtartama (1,2 s), mértéke (×6), easing, közeli kép átúsztatása |
| `RETURN` | visszaút a tóhoz |
| `PACING` | mozgás/megállás arány (0,7), szobánkénti görgetési hossz (`scrollPerRoomVh`), átjárók, átúsztatások |
| `ROOMS` | szobánkénti kamerák (`start`, `hold`), átjáró téglalap, laptop-négyszög |
| `LAPTOP_PUSH` | a kijelzőből kinyíló átmenet (időtartam, easing, tükröződés) |
| `VIDEO`, `THREE_SOURCE` | videó/képkocka és 3D-forrás beállításai |
| `BOARD` | panelek dőlésszöge (13°), szélessége, mobil töréspont (820 px) |
| `COLORS` | paletta (#F3F1EC, #8C6F58 …) |

Szövegek: `src/content.ts`.

## Akadálymentesség és tartalékok

- `prefers-reduced-motion`: nincs zoom, parallaxis és kameramozgás, a váltások rövid átúsztatások.
- Billentyűzet: a hotspot fókuszálható (Enter/Szóköz), `Esc` és a böngésző Vissza gombja visszavisz a tóhoz, a „Kihagyás” link egyből a projekttáblára ugrik.
- Nincs WebGL → nem tölt Three.js-t. Hiányzó asset → tartalék (lásd fent).
- Mobil: álló képernyőn a hero letterboxot kap (a házak mindig láthatók), a tábla függőlegesen rendeződik.

## Licencek

A fotók az Unsplash licence alatt állnak (forrásuk az [ASSETS.md](ASSETS.md) fájlban). A betűtípusok (Outfit, Inter) SIL Open Font License alatt, a `@fontsource` csomagokból.
