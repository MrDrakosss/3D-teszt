/** All copy of the site. UI language: Hungarian; brand words stay in English. */

export const BRAND = {
  name: 'ARDMERE',
  project: 'THE LANTERN',
  projectLines: ['THE', 'LANTERN'],
};

export const LAKE = {
  headline: 'ARDMERE',
  nav: [
    { label: 'Rezidenciák', href: '#projekt' },
    { label: 'A tó', href: '#projekt' },
    { label: 'Építészet', href: '#projekt' },
    { label: 'Fenntarthatóság', href: '#projekt' },
    { label: 'Kapcsolat', href: '#kapcsolat' },
  ],
  cta: 'Bejárás foglalása',
  tagline: 'Hét ház a tó tükrén. Alkonyatkor mindegyikben ég a lámpa.',
  hint: 'Görgess / kattints a lámpára',
  hotspotLabel: 'Lépj be',
  skip: 'Kihagyás',
  skipLong: 'Kihagyás: ugrás a projekthez',
  logoAlt: 'ARDMERE kezdőlap',
  backAlt: 'Alkonyati hegyvonulat a tó felett',
  frontAlt: 'Modern hegyi házak a tóparton, kivilágított üvegoromzattal',
};

export const INTERIOR = {
  back: 'Vissza a tóhoz',
  breadcrumbRoot: 'ARDMERE',
  progressLabel: 'Bejárás állapota',
  openProject: 'Nyisd meg a projektet',
  scrollHint: 'Görgess tovább',
  rooms: [
    {
      id: 'entrance',
      name: 'Bejárat',
      titleLines: ['THE FRONT', 'DOOR'],
      description: 'Döngölt föld, üveg és a sziklafal hűvös árnyéka.',
    },
    {
      id: 'great-room',
      name: 'Nappali',
      titleLines: ['THE GREAT', 'ROOM'],
      description: 'Tizenkét méteres belmagasság, a völgy a kanapéról.',
    },
    {
      id: 'kitchen',
      name: 'Konyha és étkező',
      titleLines: ['KITCHEN &', 'DINING'],
      description: 'Vörösfenyő mennyezet alatt, a reggeli fény felé fordítva.',
    },
    {
      id: 'study',
      name: 'Dolgozószoba',
      titleLines: ['THE', 'STUDY'],
      description: 'Csend, egy íróasztal és a projekt, ami mindezt megálmodta.',
    },
  ],
};

export const BOARD_COPY = {
  nav: [
    { label: 'Elemzés', target: 'panel-analysis' },
    { label: 'Vezérelv', target: 'panel-idea' },
    { label: 'Térfunkciók', target: 'panel-function' },
    { label: 'Belső tér', target: 'panel-interior' },
    { label: 'Környezet', target: 'panel-environment' },
  ],
  hero: {
    kicker: 'ARDMERE · 04 / 07 rezidencia',
    specs: [
      ['Helyszín', 'Ardmere-tó, északi part'],
      ['Program', 'Egycsaládos rezidencia'],
      ['Szerkezet', 'Vasbeton mag, CLT oromzat'],
      ['Státusz', 'Kivitelezés, 2027'],
    ],
    figures: [
      { value: 640, suffix: ' m²', label: 'bruttó alapterület' },
      { value: 2710, suffix: ' m', label: 'tszf. magasság', group: true },
      { value: 12, suffix: ' m', label: 'belmagasság' },
    ],
    alt: 'THE LANTERN kivilágított üvegoromzata alkonyatkor a tó felett',
    panelLabel: 'ELEMZÉS',
    scrollCue: 'Görgess a tábla bejárásához',
  },
  panels: {
    analysis: {
      index: '01',
      label: 'Elemzés',
      title: 'Hely és lépték',
      lead: 'A telek a tó északi partján, egy gleccser formálta teraszon fekszik. Délre a víz, északra a fenyves – a ház a kettő között egyensúlyoz.',
      stats: [
        { value: 4820, suffix: ' m²', label: 'telekterület', group: true },
        { value: 640, suffix: ' m²', label: 'beépítés' },
        { value: 2710, suffix: ' m', label: 'tengerszint feletti magasság', group: true },
        { value: 38, suffix: '°', label: 'lejtés észak felé' },
      ],
      chartTitle: 'Napsütéses órák / hónap',
      chart: [62, 88, 131, 158, 190, 214, 236, 221, 170, 124, 74, 55],
      months: ['J', 'F', 'M', 'Á', 'M', 'J', 'J', 'A', 'Sz', 'O', 'N', 'D'],
      mapCaption: 'Helyszínrajz · M 1:5000',
    },
    idea: {
      index: '02',
      label: 'Vezérelv',
      title: 'Egy lámpás a sötét fák között',
      lead: 'A forma a hegyvidéki pajták archetípusa: meredek nyeregtető, zárt hátoldal és egy teljesen üvegezett oromzat, amely este a tó felé világít.',
      principles: [
        ['Archetípus', 'A hegyi pajta egyszerű, ismerős sziluettje.'],
        ['Ellenfény', 'Nappal tükröz, éjjel ragyog: a ház maga a lámpás.'],
        ['Kötődés', 'Minden fő tér a vízre és a gerincre néz.'],
      ],
      drawingCaption: 'Déli homlokzat · M 1:200',
    },
    function: {
      index: '03',
      label: 'Térfunkciók',
      title: 'Nyitott középpont, védett szélek',
      lead: 'A közösségi terek egyetlen, tizenkét méter magas csarnokba futnak össze; a hálószobák és a dolgozószoba a hegy felőli, zártabb sávba húzódnak.',
      usage: [
        { label: 'Nappali és étkező', value: 34 },
        { label: 'Hálók', value: 26 },
        { label: 'Konyha', value: 12 },
        { label: 'Dolgozószoba', value: 9 },
        { label: 'Wellness', value: 11 },
        { label: 'Kiszolgálás', value: 8 },
      ],
      materials: [
        { name: 'Szenesített vörösfenyő', color: '#2a2522' },
        { name: 'Döngölt föld', color: '#b48a68' },
        { name: 'Helyi gránit', color: '#8d8b86' },
        { name: 'Patinázott bronz', color: '#6e5a3e' },
        { name: 'Mészvakolat', color: '#e7e1d6' },
      ],
      planCaption: 'Földszinti alaprajz · M 1:200',
      donutCaption: 'Területfelhasználás',
    },
    interior: {
      index: '04',
      label: 'Belső tér',
      title: 'Meleg anyagok, hideg fény',
      lead: 'A belső tér három anyagra épül: fára, kőre és mészre. A mesterséges fény mindig alacsonyan, melegen és közvetetten érkezik.',
      photos: [
        { src: 'lantern/interior-1.jpg', alt: 'Hosszú fafödémes csarnok üvegfallal' },
        { src: 'lantern/interior-2.jpg', alt: 'Álló fa állólámpa betonfalú térben' },
        { src: 'lantern/interior-4.jpg', alt: 'Ívelt falépcső meleg rejtett világítással' },
      ],
      isoCaption: 'Axonometria',
      quote: '„A fény nem díszítés, hanem anyag.”',
    },
    environment: {
      index: '05',
      label: 'Környezeti válasz',
      title: 'A tél és a nap ritmusára',
      lead: 'A mély tetőkinyúlás nyáron árnyékol, télen beengedi az alacsony napot. A gránitmag hőtárolóként éjjel visszaadja a nappali hőt.',
      stats: [
        { value: 68, suffix: '%', label: 'kevesebb fűtési energia' },
        { value: 42, suffix: ' kWp', label: 'napelem a tetőben' },
        { value: 100, suffix: '%', label: 'esővíz-hasznosítás' },
      ],
      sectionCaption: 'Keresztmetszet · M 1:200',
      sunCaption: 'Napút-diagram · 46° É',
      photoAlt: 'A ház a tó partján alkonyatkor',
    },
  },
  progressLabel: 'Tábla állapota',
  footer: {
    kicker: 'Kapcsolat',
    title: 'Hét ház. Egy tó. Egy lámpás, ami a tiéd lehet.',
    cta: 'Privát bejárás foglalása',
    email: 'hello@ardmere.example',
    phone: '+36 1 555 0140',
    address: 'Ardmere-tó, Északi part 4.',
    legal: '© 2026 ARDMERE. Fiktív projekt, bemutató célra.',
    credits: 'Fotók: Unsplash',
    backToTop: 'Vissza a tetejére',
  },
};
