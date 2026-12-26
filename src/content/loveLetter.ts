/**
 * ─────────────────────────────────────────────────────────────
 *  A GARDEN WRITTEN FOR YOU · V2 — the one file you need to edit.
 * ─────────────────────────────────────────────────────────────
 *  `quotes`  = REAL words from your conversations. Never edit them into
 *              something that was not said; never add invented ones here.
 *  Everything else is NARRATION written for this gift. Change it freely.
 *  After editing: `npm run build`. See docs/PERSONALIZATION.md
 */

export interface RosePalette {
  deep: string;
  mid: string;
  light: string;
  edge: string;
}

export interface Quote {
  text: string;
  /** YYYY-MM-DD when known; used to place the memory on the right day-light */
  date?: string;
  /** "Eya" only where the source says so */
  by?: "Eya";
}

/* ───────────── AUTHENTIC QUOTES (historical, do not rewrite) ───────────── */
export const quotes = {
  warda: { text: "ena warda w enty farachaa", date: "2026-10-17", by: "Eya" },
  maktba1: { text: "t3rf n7b n5dm m3ak fl maktba", date: "2026-09-02", by: "Eya" },
  maktba2: { text: "leee ena n7b n5dm m3ak fl maktba hadhikaaa", date: "2026-09-02", by: "Eya" },
  maktba3: { text: "w n7b n5dm m3ak fl maktba", date: "2026-10-02", by: "Eya" },
  akther1: { text: "deja ena kol yum n7b fik akther", date: "2026-09-24", by: "Eya" },
  akther2: { text: "w 7atta ken n7kouch barcha rani 9a3da no9rblk kol nhar", date: "2026-09-24", by: "Eya" },
  sbah: { text: "Sba7kk ward ya warda" },
  gamra: { text: "Nhbkk ya a7la gamra" },
  rouhGamra: { text: "ye rou7 lgamra" },
  wjhk: { text: "ki rit wjhk tfarhedtt" },
  tfarhedt: { text: "yy ki ritk tfarhedt 7obiii" },
  hnin: { text: "wlh 9dhhh t3jebni 7enitkkkk" },
  hninWqwi: { text: "ma7lek 7obii 7nin w 9wiy" },
  wakti: { text: "7obi w9ti n7bbb n3dih m3ak" },
  nashr: { text: "yy btbi3a n7bbb nashr m3aak" },
  nakra: { text: "tyyy 7tena za77i7 w n7b n9ra m3ak" },
  sout: { text: "wlh tw7cht soutkk" },
} satisfies Record<string, Quote>;

export type QuoteId = keyof typeof quotes;

export interface Chapter {
  id: "beginning" | "butterfly" | "language" | "moon" | "maktba" | "mirror" | "akther";
  title: string;
  palette: RosePalette;
  seed: number;
  bloomStage: number;
  /** narration written for the gift */
  narration: string[];
  secretMessage: string;
}

export const loveLetter = {
  sender: "Iheb",
  recipient: "Eya",
  startDate: "2026-06-01",
  /** null = count from 00:00 Africa/Tunis (the exact hour is not known) */
  startTime: null as string | null,
  timeZone: "Africa/Tunis",
  title: "A Garden Written for You",
  subtitle: "A Garden That Remembers",

  opening: {
    lines: ["Eyaaa…", "Fama 7aja 7abbit nwarrihelek.", "Jnina ma ychoufha 7ad ken enti."],
    touch: "Emess el 7arf",
  },

  chapters: [
    {
      id: "beginning",
      title: "Nhar elli bdina",
      palette: { deep: "#3f0614", mid: "#b01a3c", light: "#ff8c94", edge: "#ffe4c0" },
      seed: 101,
      bloomStage: 0.9,
      narration: ["01 Juin 2026…\nNhar bdet 7keyetna.", "Ma kontch na3ref wa9tha…", "Elli enti bech twalli 8alya 3leya haka."],
      secretMessage: "Ken narja3 lel nhar hedheka,\nna3awed ne5tarek enti.",
    },
    {
      id: "butterfly",
      title: "Ena warda w enty farachaa",
      palette: { deep: "#4a1834", mid: "#cf6a97", light: "#ffc4dd", edge: "#bfe4ff" },
      seed: 207,
      bloomStage: 0.82,
      narration: ["Tetfakri ki 9otli…", "W hani ena…\nFarachtek.", "Win ma nemchi, narja3lek."],
      secretMessage: "Inty el warda,\nw ena dima 7dhek.",
    },
    {
      id: "language",
      title: "Hubyy & 7obiii",
      palette: { deep: "#6a2a3e", mid: "#e7a3ac", light: "#fff2ea", edge: "#f3d9a4" },
      seed: 313,
      bloomStage: 0.94,
      narration: ["Enti t9olli 7obiii…\nW ena n9ollek Hubyy.", "Kol wa7ed fina 3andou tari9tou.", "W zouz n7ebbou b3adhna."],
      secretMessage: "7obiii wala Hubyy…\nnafs el 9alb.",
    },
    {
      id: "moon",
      title: "Ya a7la gamra",
      palette: { deep: "#1b1446", mid: "#7468b8", light: "#d9d4ff", edge: "#e8efff" },
      seed: 419,
      bloomStage: 0.78,
      narration: ["Ya a7la gamra…", "Ki netwa7chek…", "N7eb net5ayel elli ena w enti\n9a3din nchoufou fi nafs el gamra."],
      secretMessage: "Ken el gamra t7ki,\nraw 9altlek 9addech netwa7chek.",
    },
    {
      id: "maktba",
      title: "Maktabetna",
      palette: { deep: "#5a2a18", mid: "#d98a72", light: "#ffe3c9", edge: "#f2c27a" },
      seed: 523,
      bloomStage: 0.9,
      narration: ["Tetfakri ki 9otli t7eb te5dem m3aya fel maktba?", "Hani 7allit'ha…\nNa9es ken enti."],
      secretMessage: "El maktba sghira,\nama el 7olma kbira… 5ater fiha enti.",
    },
    {
      id: "mirror",
      title: "Nchoufek b 3inaya",
      palette: { deep: "#2c0312", mid: "#8e0f36", light: "#e8688a", edge: "#d9b271" },
      seed: 631,
      bloomStage: 0.92,
      narration: ["Eya…\nT7eb ta3ref kifh nchoufek ena?"],
      secretMessage: "Ken tchouf rou7ek b 3inaya,\nma tchokkich fi rou7ek abadan.",
    },
    {
      id: "akther",
      title: "Kol nhar akther",
      palette: { deep: "#6b2a1c", mid: "#f0937c", light: "#ffe2b8", edge: "#fff0cf" },
      seed: 743,
      bloomStage: 0.98,
      narration: ["Kol dhaw tchouf fih…\nHowa nhar men 7keyetna.", "W 8odwa, bech tal9a wa7ed e5er."],
      secretMessage: "Akther men el bera7…\nw a9al men 8odwa.",
    },
  ] as Chapter[],

  butterfly: {
    wingWords: ["Hubyy", "Nhbkk", "Eyaaa", "Rou7i", "Iheb", "Farachaa"],
    colors: { inner: "#2b6cff", mid: "#57e1ea", outer: "#f6e2a6", pearl: "#fdf6ff", glow: "#ffd27a" },
    playHint: "Haret sob3ek… wala 5allih wa9ef",
  },

  /** relative weights = message counts from an earlier conversation analysis (not word counts) */
  streams: {
    iheb: { color: "#f6c66e", words: [{ w: "Hubyy", n: 1901, q: "sbah" }, { w: "Rou7i", n: 317, q: "gamra" }, { w: "Eyaaa", n: 260, q: "wjhk" }, { w: "Nhbkk", n: 200, q: "gamra" }] },
    eya: { color: "#ff9cc4", words: [{ w: "7obiii", n: 1322, q: "tfarhedt" }, { w: "Rou7i", n: 888, q: "rouhGamra" }, { w: "7abibi", n: 260, q: "wakti" }, { w: "Iheb", n: 200, q: "nashr" }] },
    extra: ["N7bk", "Nhbkk"],
    hint: "Emess kelma",
  },

  moon: {
    /** words waiting under the water */
    hidden: ["Gamra", "Nhbkk", "7enitk", "M3ak", "Dima", "Akther"],
    constellation: "Iheb ♡ Eya",
    hint: "Emess el me",
    connect: "Lam el njoum",
  },

  shop: {
    sign: "Maktabetna ♡",
    notebook: ["Cher cahier,", "nhar men nharat bech", "n7ellou el beb m3a b3adhna.", "Enti tratbi el ktoub,", "w ena n9ayed… w nghazrelek."],
    calculator: "Iheb + Eya = ♡",
    receipt: ["Maktabetna", "Iheb & Eya", "01.06.2026", "Total: Ma yet9addarch b soum ♡"],
    writes: "Eya",
    objects: [
      { id: "door", label: "El beb" },
      { id: "pencil", label: "El 9alam" },
      { id: "notebook", label: "El korrasa" },
      { id: "calculator", label: "La calculatrice" },
      { id: "colors", label: "El alwen" },
      { id: "counter", label: "El comptoir" },
    ],
  },

  mirror: {
    touch: "Emess el mraya",
    fragments: [
      { id: "dhohka", title: "Dho7ktek", text: "Ki todh7ek,\nnal9a rou7i nodh7ek m3ak." },
      { id: "hnin", title: "7enitek", text: "N7eb 7enitek,\nw kifh tetlhé biyya." },
      { id: "sout", title: "Soutik", text: "Sa3at kelma mennek\ntbaddal nhari lkol." },
      { id: "tbi3a", title: "Tbi3tek", text: "N7ebek ki tkoun enti,\nb tbi3tek lkol." },
      { id: "tafasil", title: "Tafasilek", text: "Fama 7ajet sghar fik,\nyemken enti ma te5ouch belek bihom." },
      { id: "enti", title: "Enti", text: "W akther 7aja n7ebha fik…\nElli enti, enti." },
    ],
    crystal: "EYA",
    inspect: "Dawwer el crystal b sob3ek",
  },

  counter: {
    heading: "Mel nhar elli bdet fih 7keyetna…",
    labels: { days: "nhar", hours: "sa3a", minutes: "d9i9a", seconds: "theniya" },
    tapHint: "Emess dhaw bech tchouf nharou",
    dayLabel: "Nhar",
    /** shown for days without a documented memory (editorial, not a memory) */
    plainDay: ["Nhar zeyed m3ak.", "Dhaw sghir, ama mte3na.", "Warda jdida fel jnina."],
  },

  unwritten: {
    narration: ["El warda hedhi…\nMazelt ma ktebthech.", "5ater 7keyetha mazelt bech n3ichouha ena w enti."],
    palette: { deep: "#8d87a8", mid: "#e9e4f4", light: "#ffffff", edge: "#ffffff" } as RosePalette,
    seed: 77,
    invite: "Emessha",
  },

  finale: {
    lines: ["Eya…", "Ken kol mara n5amem fik, tet7al warda…", "Raw el denya lkol wallat jnina.", "N7ebek ya rou7i."],
    signature: "— Iheb ♡",
    ribbon: ["Iheb", "Eya", "01.06.2026", "N7ebek"],
  },

  secretLetter: {
    opening: ["Ahh 7a9a…", "Nsit ma 9otlekch 7aja."],
    touch: "Emess el warka",
    lines: ["Enti a7la 7aja saretli.", "Ya rou7i, ya a8la ma 3andi.", "Ana n7ebek akther melli net5ayel."],
    hint: "3awed a9ra awel 7arf men kol star…",
    /** idle seconds after the declaration before the butterfly returns */
    delay: 10,
  },

  /** quotes that may float by inside memory bubbles */
  bubbles: ["sbah", "wakti", "nashr", "nakra", "sout", "hnin", "hninWqwi", "wjhk", "tfarhedt"] as QuoteId[],
  dewWords: ["Warda", "Farachaa", "Gamra", "M3ak", "Dima", "3inaya", "Akther", "7enitk"],
  petalWords: ["Hubyy", "7obiii", "Rou7i", "7abibi", "Eyaaa", "Dima"],

  ui: {
    next: "Kammel",
    nextRose: "El warda el jeya",
    back: "‹ Erja3",
    auto: "khalliha temchi",
    manual: "b ra7tek",
    secret: "✦ Famma sirr",
    secretHint: "(dghott 3al warda)",
    closeSecret: "Rajja3 el 7rouf",
    bouquet: "Lam el ward",
    explore: "Ektachef el jnina",
    replay: "3awed men louel",
    menu: "El jnina",
    photo: "Taswira",
    memories: "Edhekrayet",
    write: "Ekteb warda",
    letter: "El warka el msakra",
    close: "Sakker",
    save: "Sajjel",
    export: "Hbat el fichier",
    share: "Partagi",
    realtime: "Dhaw Tounes taw",
    localNote: "El kelmet hedhom yetsajlou fi téléphone mte3ek barka. Ma yousslouch l Iheb wa7dhom — ken t7eb, ab3athhom enti.",
    memoriesEmpty: "Mazel ma l9it 7atta sirr…",
    fallback: "Version khfifa: 7keya kemla, ama bla 3D.",
  },
};

export type LoveLetter = typeof loveLetter;
