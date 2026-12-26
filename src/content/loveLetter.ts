/**
 * ─────────────────────────────────────────────────────────────
 *  A GARDEN WRITTEN FOR YOU — the only file you need to edit.
 * ─────────────────────────────────────────────────────────────
 *  Every word on screen, and every letter the roses are made of,
 *  comes from here. Empty strings / empty arrays are hidden
 *  automatically. After editing: `npm run build`.
 *  See docs/PERSONALIZATION.md
 */

export interface RosePalette {
  deep: string; // shadow inside the flower
  mid: string; // body of the petals
  light: string; // highlights
  edge: string; // petal rims
}

export interface Chapter {
  id: string;
  title: string;
  /** Each line is one quiet step; lines of a chapter stay on screen together. */
  messages: string[];
  /** Press and hold the heart of this rose. Leave "" for no secret. */
  secretMessage: string;
  /** Real memories / small habits of hers. Shown after the messages. */
  personalMemories: string[];
  palette: RosePalette;
  seed: number;
  bloomStage: number; // 0 = closed bud, 1 = fully open
}

export const loveLetter = {
  sender: "Iheb",
  recipient: "Eya",
  startDate: "2026-06-01", // YYYY-MM-DD
  /**
   * The exact hour is NOT known. null means "count from 00:00 Tunis time"
   * (a reference point only). Set e.g. "21:30" if you want the real hour.
   */
  startTime: null as string | null,
  timeZone: "Africa/Tunis",

  title: "A Garden Written for You",

  openingMessages: ["Eya…", "7abbit na3mellek 7aja b yeddi.", "7aja ki tchoufha, ta3ref elli hiya lik enti w barra."],
  openingInvitation: "O9rbi chwaya ♡",

  chapters: [
    {
      id: "beginning",
      title: "Nhar elli bdina",
      messages: ["Nhar 1 juin 2026…", "Bdet 7keyetna.", "W taw, ki nra ettarikh hedha, netfakerna a7na."],
      secretMessage: "",
      personalMemories: [],
      palette: { deep: "#4a1030", mid: "#c2477c", light: "#ffc3d9", edge: "#ffe3c4" },
      seed: 101,
      bloomStage: 0.86,
    },
    {
      id: "little-things",
      title: "El 7ajet el sghar",
      messages: ["Famma 7ajet sghar fik…", "Yemken enti bidhek ma te5ouch belek bihom.", "Ama ena n7ebhom barcha."],
      secretMessage: "Koll 7aja sghira fik, 3andha blasa kbira 3andi.",
      personalMemories: [],
      palette: { deep: "#5b2442", mid: "#dc8cad", light: "#ffe6ef", edge: "#fff3e6" },
      seed: 207,
      bloomStage: 0.74,
    },
    {
      id: "smile",
      title: "Tabsimtek",
      messages: ["Ta3ref chnowa n7eb?", "Ki tetbassem 3la 7aja 9olthelek.", "W nal9a rou7i netbassem ena zeda."],
      secretMessage: "Famma 7aja ma 9othellekhech…\nW ena na3mel fel 7aja hedhi, kol chwaya net5ayel fik kifech bech tetbassem ki tchoufha.",
      personalMemories: [],
      palette: { deep: "#5c0f32", mid: "#da4f84", light: "#ffb3c6", edge: "#ffd59a" },
      seed: 313,
      bloomStage: 0.96,
    },
    {
      id: "missing-you",
      title: "Wa9telli netwa7chek",
      messages: ["Sa3at netwa7chek…", "W ma yabda 3andi 7atta chay mohem bech n9oulhoulek.", "N7eb juste na7ki m3ak chwaya."],
      secretMessage: "",
      personalMemories: [],
      palette: { deep: "#2e1438", mid: "#a9648f", light: "#e8c6dd", edge: "#cdbcf0" },
      seed: 419,
      bloomStage: 0.68,
    },
    {
      id: "meaning",
      title: "Enti 3andi",
      messages: [
        "Eya, fama barcha klem n7eb n9oulhoulek…",
        "Ama kol ma nji nekteb, n7ess elli el klem wa7dou ma yekfich.",
        "3la hekka 9olt, 5alli nekteblek jnina kemla.",
      ],
      secretMessage: "Ma n7ebekch bech tjawbi b 7atta chay. N7ebek bark ta9rah, w ta3ref.",
      personalMemories: [],
      palette: { deep: "#3d0722", mid: "#a81f5c", light: "#ff8fb5", edge: "#ffc9a8" },
      seed: 523,
      bloomStage: 0.92,
    },
    {
      id: "still-to-live",
      title: "Elli mazel",
      messages: ["Mazelt n7eb na3mel m3ak barcha 7ajet.", "7atta el 7ajet el 3adiya…", "Ki nkoun m3ak enti, ywalliw 3andhom ma3na e5er."],
      secretMessage: "",
      personalMemories: [],
      palette: { deep: "#54162f", mid: "#d9668c", light: "#ffd0cf", edge: "#f0c57c" },
      seed: 631,
      bloomStage: 0.8,
    },
  ] as Chapter[],

  unwrittenRose: {
    messages: ["W hedhi…", "Mazelt ma ktebthech.", "5ater 7keyetha mazelt bech n3ichouha ena w enti."],
    palette: { deep: "#48172f", mid: "#cf7898", light: "#ffd8e8", edge: "#e9bf83" } as RosePalette,
    seed: 77,
    hint: "Mes il warda",
  },

  bouquetMessage: "",

  finale: {
    declaration: "Eya, n7ebek.",
    names: "Iheb ♡ Eya",
    date: "01 · 06 · 2026",
    closingMessage: "Ken jit na3ref kifech n7awwel elli n7ess bih l klem, raw ktebtlek akther men jnina.",
    signatureLine: "Men Iheb, lik enti.",
  },

  signature: "Iheb",
  counterHeading: "Mel nhar elli bdet fih 7keyetna…",

  /** A surprise in the last scene: one small light for every day since startDate. */
  daysOfLight: {
    caption: "Kol dhaw sghir houni… nhar men 7keyetna.\nGhodwa, bech tal9ay wa7ed zeyed.",
    tapLabel: "Nhar",
  },

  /** Words hidden in the drifting petals (touch one). */
  petalWords: ["enti", "dima", "ghalya", "n7ebek", "m3ak", "Eya"],
  /** Woven into the bouquet ribbon. */
  ribbonWords: ["Iheb", "Eya", "01.06.2026", "N7ebek"],

  /**
   * Optional files. Put them in src/assets and import them, e.g.
   *   import voice from "../assets/voice.m4a";
   *   optionalVoiceRecording: voice,
   * A real recording of Iheb only — nothing is ever synthesised.
   */
  optionalVoiceRecording: null as string | null,
  optionalMusic: null as string | null,
};

export type LoveLetter = typeof loveLetter;
