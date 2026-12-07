# Assetek – méretek, kompozíció, promptok

Minden kép ugyanazt a világot mutatja: **hét nyeregtetős, sötét faburkolatú ház egy magashegyi tó partján, kék órában (alkonyat után ~20 perccel), a házak belülről melegen (2700 K) izzanak.** A belső képeken a kamera szemmagasságban (~160 cm), 24–28 mm-es objektívvel, egyenes függőlegesekkel áll.

A nyers fájlok helye `assets-src/` (git-ignored), a feldolgozott kimenet a `public/` alatt van. Feldolgozás: `npm run images` (sharp, egységes színkorrekció, AVIF/WebP/JPG, több szélesség).

## Közös stílus

- **Fény:** kék óra, hideg kék-ibolya ég (#2c3e5c → #c9a27e a horizonton), meleg narancs ablakfény. Nincs napkorong, nincsenek kemény árnyékok.
- **Anyagok:** szenesített fa (shou sugi ban), nyers beton, CLT, tölgy, sárgaréz részletek, gyapjú textilek.
- **Hangulat:** csendes, néptelen, filmszerű; finom köd a víz felett.
- **Tilos:** emberek, autók, szöveg, logó, vízjel, halszem-torzítás, túlszaturált HDR.

## Hero (1. felvonás)

A hero koordinátarendszere **1920 × 1080**. A rétegek pixelpontosan fedik egymást, ezért mindhármat ugyanabból a renderből/nézőpontból kell készíteni.

### `hero/back.jpg` – ég és távoli táj

| | |
| --- | --- |
| Méret | min. **3840 × 2160** (16:9), a script 1280/1920/2560 szélességeket készít belőle |
| Kompozíció | Csak az ég, a hegyek és a túlpart. A **horizont / túlpart a kép magasságának ~60–65%-ánál**, a tó felszíne alatta (a `HERO.waterline` = 0,648). A kép közepén ne legyen fontos részlet: ott áll a felirat. |

Prompt:

> Cinematic wide landscape photograph of a high alpine lake at blue hour, twenty minutes after sunset. Snow-dusted jagged mountain ridge across the far shore, dark spruce forest on the lower slopes, perfectly calm mirror-like water in the lower third, faint mist over the water. Sky gradient from deep indigo at the top to warm peach at the horizon, no sun visible. Empty foreground, no buildings, no people. Shot on a full-frame camera, 35mm lens, eye level from the near shore, f/8, natural colors, subtle film grain. 16:9, 8K.

### `hero/front.png` – házak, terasz, sziklák és tó, **átlátszó éggel**

| | |
| --- | --- |
| Méret | **3840 × 2160** PNG alfacsatornával (ugyanaz a nézőpont, mint a `back.jpg`) |
| Kompozíció | Öt nyeregtetős ház egy vonalban a parton. **A tetőgerincek a kép magasságának ~46%-ánál** vannak (`HERO.roofLine` = 0,462). Ez a vonal takarja ki a felirat betűinek 25–40%-át. A középső ház világító ablakának középpontja (54,7%, 60%): ide kerül a lámpás hotspot (`HERO.hotspot`). A tó és a házak tükörképe is a képen legyen. |

Prompt (a teljes jelenet, ebből vágjuk ki az eget):

> Cinematic photograph of five identical modern gabled cabins in a row on the shore of an alpine lake at blue hour. Steep 45-degree roofs, charred black timber cladding, floor-to-ceiling glazed gable ends glowing warm amber from inside, the middle cabin slightly larger with a single lantern by its door. Low stone terraces and granite boulders along the waterline, dark spruce forest behind. Perfectly still water reflecting the glowing cabins. Same viewpoint as the landscape plate: eye level from the near shore, 35mm, f/8. No people, no text. 16:9, 8K.

**A `front.png` kivágása egyetlen renderből:**

1. Generáld vagy rendereld le a teljes jelenetet (ég + házak) a fenti prompttal, és **ugyanezzel a nézőponttal** a házak nélküli `back.jpg`-t is (vagy fesd ki a házakat a teljes képről, generatív kitöltéssel).
2. Photoshopban: *Select → Sky*, majd *Select and Mask*: Smart Radius 3–6 px, Decontaminate Colors bekapcsolva (különben kék szegély marad a tetőkön).
3. A fák csúcsainál ellenőrizd a maszkot 200%-on. A sima, ecsetelt átmenet jobban néz ki, mint a pixelpontos.
4. A maszk **csak az eget** távolítsa el. A tavat, a tükörképet, a teraszokat és a házakat hagyd meg.
5. Exportálás: PNG-24 átlátszósággal, `public/hero/front.png` néven. Ha a fájl 3 MB-nál nagyobb, `pngquant --quality 80-95` jó választás.
6. Ellenőrzés: a `back.jpg` és a `front.png` egymásra téve hézag nélkül illeszkedjen.

Ha a `front.png` hiányzik, a kód procedurális SVG előteret rajzol (`src/acts/lake/FrontArt.tsx`), ez fut jelenleg.

### `hero/house-close.jpg` – közeli a közelítéshez

| | |
| --- | --- |
| Méret | min. **2400 × 1800** (4:3) |
| Kompozíció | A középső ház bejárata, a lámpással. A fókuszpont a kép (55,6%, 46%) pontjánál van (`APPROACH` / `HERO.closeUpFocus`), ide nagyít a zoom. |

Prompt:

> Close-up architectural photograph of the entrance of a modern charred-timber gabled cabin at blue hour, a single warm brass lantern glowing beside a tall oak door, floor-to-ceiling window revealing a warm interior, wet stone steps, spruce branches at the frame edge. Eye level, 35mm, f/4, shallow depth of field, cinematic, no people. 4:3.

## Belső terek (3. felvonás)

| Fájl | Min. méret | Kompozíció |
| --- | --- | --- |
| `interior/rooms/entrance.jpg` | **3200 × 2134** (3:2) | Előtér a bejárati ajtóból nézve. Hosszú folyosó, a végén átjáró a nappali felé. |
| `interior/rooms/great-room.jpg` | 3200 × 2134 | Kétszintes nappali, üvegfal a tóra, kandalló. |
| `interior/rooms/kitchen.jpg` | 3200 × 2134 | Konyhasziget, étkezőasztal, a háttérben átjáró a dolgozóba. |
| `interior/rooms/study.jpg` | **3200 × 1600** (2:1) | Íróasztal szemből, rajta **nyitott laptop, kijelzővel a kamera felé, a kép közepéhez közel**, legalább a képszélesség 20%-án. Erre a kijelzőre kerül az élő projektoldal. |

Szabályok:

- A kamera szemmagasságban álljon, a függőlegesek legyenek egyenesek (tilt-shift korrekció).
- Minden szobában legyen egy jól látható **átjáró a következő szoba felé**, mert a kamera ebbe „belép”. Az átjáró téglalapját a `ROOMS[].doorway` adja meg (0–1 koordinátákban).
- A kép széleinél hagyj ~10% ráhagyást: a dolly-mozgás nagyít és eltol.
- Csere után mérd ki a laptop kijelzőjének négy sarkát (bal felső, jobb felső, jobb alsó, bal alsó; 0–1 közé normálva), és írd be a `ROOMS[3].laptopQuad`-ba.
- Ha valami a kijelző elé lóg (a mostani képen a bögre füle), rajzold körbe 0–1 koordinátákban, és írd be a `ROOMS[3].laptopOccluder`-be. Ott kivágás kerül az élő oldalba, így az a tárgy mögött marad. Ha semmi nem takarja a kijelzőt, töröld ezt a mezőt.

Közös prompt (a `[ROOM]` helyére a szoba kerül):

> Architectural interior photograph of [ROOM] inside a modern alpine cabin at blue hour: charred timber, board-formed concrete, white oak floors, warm 2700K lighting from linear pendants, deep blue dusk light through floor-to-ceiling windows overlooking a mountain lake. Eye-level camera at 160cm, 24mm lens, perfectly vertical lines, one open doorway leading deeper into the house. Calm, empty, no people, cinematic, editorial. 3:2, 8K.

- `[ROOM]` = *the entrance hall seen from the front door, a long corridor with a bench and coat hooks*
- `[ROOM]` = *the double-height great room with a suspended fireplace and a glass wall to the lake*
- `[ROOM]` = *the kitchen and dining area with a monolithic stone island and a long oak table*
- `[ROOM]` = *a quiet study with an oak desk facing the camera, an open laptop on it with its screen facing the camera, a ceramic mug and headphones beside it* (2:1)

### `interior/walkthrough.mp4` (opcionális, a legfotórealisztikusabb)

- **1920 × 1080**, 24 fps, 16–20 s, egyetlen folyamatos steadicam-mozgás bejárat → nappali → konyha → dolgozószoba, a végén a laptop kijelzőjére állva.
- Minden szobában ~1,5 s nyugodt megállás (ezek időpontjai: `VIDEO.holdTimes`).
- Kódolás: lásd a [README](README.md#a-bejárás-videó-kódolása) `ffmpeg -g 1` parancsát.

Videóprompt:

> Smooth continuous steadicam walkthrough of a modern alpine cabin at blue hour, eye level, slow constant pace: entering through the front door into a timber corridor, through the double-height great room with a glass wall to a mountain lake, past a stone kitchen island, into a quiet study, ending on a slow push-in to an open laptop screen on an oak desk. Warm interior light, deep blue dusk outside, no people, no cuts, cinematic, 24fps.

### `interior/house.glb` (opcionális)

Ha van, a Three.js forrás ezt tölti be. Egység: méter, +Y felfelé, a bejárat az origónál. A kamera útvonala a `THREE_SOURCE` beállításban van.

## Projekttábla (4. felvonás)

| Fájl | Min. méret | Kompozíció |
| --- | --- | --- |
| `lantern/hero.jpg` | **3200 × 2134** | A ház/házsor a tóparton, alkonyatkor, széles kép. A felső-bal harmad legyen nyugodt (ide kerül a „THE LANTERN” felirat), a bal alsó sarokba kerül az „ELEMZÉS” panel. |
| `lantern/exterior.jpg` | 1600 × 1600 | Homlokzati részlet, kör alakú kivágásban jelenik meg (a téma legyen középen). |
| `lantern/interior-1…4.jpg` | 1600 × 1067 | Belső részletek: fa, beton, fény. Egymás alatt jelennek meg, enyhe parallaxissal. |

## Jelenlegi fotók és forrásaik

A mostani képek az [Unsplash](https://unsplash.com) szabad licence alatt állnak (forrásmegjelölés nem kötelező, de illendő). Az azonosító beírható az `https://images.unsplash.com/<azonosító>` címbe, az oldalán megtalálható a szerző.

| Asset | Unsplash-azonosító |
| --- | --- |
| `hero/back.jpg` | `photo-1660162129457-d099326c2660` |
| `hero/house-close.jpg` | `photo-1720704741009-4830bc414e06` |
| `interior/rooms/entrance.jpg` | `photo-1782795799315-2632107f677b` |
| `interior/rooms/great-room.jpg` | `photo-1782795799287-a3ca32de0d72` |
| `interior/rooms/kitchen.jpg` | `photo-1795180536929-e24553f1ceda` |
| `interior/rooms/study.jpg` | `photo-1765894359240-49b82f93b91a` |
| `lantern/hero.jpg` | `photo-1795006863162-e086d53c7e20` |
| `lantern/exterior.jpg` | `photo-1773293346270-1175b5f3baee` |
| `lantern/interior-1.jpg` | `photo-1778514253619-df9f9fd1e3a1` |
| `lantern/interior-2.jpg` | `photo-1790832070447-6594970e4e13` |
| `lantern/interior-3.jpg` | `photo-1768833684010-e2bfbcb57eec` |
| `lantern/interior-4.jpg` | `photo-1758800601206-11fe50fb1da8` |

Ezek különböző helyszínekről származó fotók, ezért a stílusuk csak a színkorrekció miatt egységes. A végleges, összefüggő élményhez a fenti promptokkal egyetlen világban készült (renderelt vagy generált) képsor ajánlott.
