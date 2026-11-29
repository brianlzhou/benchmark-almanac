import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "skyproduction";
const SLUG = "synhalees-benchmark";

const board: Leaderboard = {
  benchmark: "synhalees",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "synhalees01BuddhistCulture": "Synhalees 01 buddhist culture",
    "synhalees02PaliGatha": "Synhalees 02 pali gatha",
    "synhalees03ClassicalLiterature": "Synhalees 03 classical literature",
    "synhalees04KaviSindu": "Synhalees 04 kavi sindu",
    "synhalees09SinglishSms": "Synhalees 09 singlish sms",
    "synhalees10RegionalDialects": "Synhalees 10 regional dialects",
    "synhalees12GeneralKnowledge": "Synhalees 12 general knowledge",
    "synhalees15NumbersMaths": "Synhalees 15 numbers maths",
    "synhalees05SinhalaGrammar": "Synhalees 05 sinhala grammar",
    "synhalees08ProfanityNuance": "Synhalees 08 profanity nuance",
    "synhalees11AstrologyBeliefs": "Synhalees 11 astrology beliefs",
    "synhalees13SriLankaLaw": "Synhalees 13 sri lanka law",
    "synhalees14CulinaryKitchen": "Synhalees 14 culinary kitchen",
    "synhalees06DailySpoken": "Synhalees 06 daily spoken",
    "synhalees07FigurativeSinhala": "Synhalees 07 figurative sinhala",
    "synhaleesVision": "Synhalees vision",
    "synhaleesAudio": "Synhalees audio",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "synhalees01BuddhistCulture": { task: "synhalees_01_buddhist_culture", scale: 100 },
      "synhalees02PaliGatha": { task: "synhalees_02_pali_gatha", scale: 100 },
      "synhalees03ClassicalLiterature": { task: "synhalees_03_classical_literature", scale: 100 },
      "synhalees04KaviSindu": { task: "synhalees_04_kavi_sindu", scale: 100 },
      "synhalees09SinglishSms": { task: "synhalees_09_singlish_sms", scale: 100 },
      "synhalees10RegionalDialects": { task: "synhalees_10_regional_dialects", scale: 100 },
      "synhalees12GeneralKnowledge": { task: "synhalees_12_general_knowledge", scale: 100 },
      "synhalees15NumbersMaths": { task: "synhalees_15_numbers_maths", scale: 100 },
      "synhalees05SinhalaGrammar": { task: "synhalees_05_sinhala_grammar", scale: 100 },
      "synhalees08ProfanityNuance": { task: "synhalees_08_profanity_nuance", scale: 100 },
      "synhalees11AstrologyBeliefs": { task: "synhalees_11_astrology_beliefs", scale: 100 },
      "synhalees13SriLankaLaw": { task: "synhalees_13_sri_lanka_law", scale: 100 },
      "synhalees14CulinaryKitchen": { task: "synhalees_14_culinary_kitchen", scale: 100 },
      "synhalees06DailySpoken": { task: "synhalees_06_daily_spoken", scale: 100 },
      "synhalees07FigurativeSinhala": { task: "synhalees_07_figurative_sinhala", scale: 100 },
      "synhaleesVision": { task: "synhalees_vision", scale: 100 },
      "synhaleesAudio": { task: "synhalees_audio", scale: 100 },
    }),
};
export default board;
