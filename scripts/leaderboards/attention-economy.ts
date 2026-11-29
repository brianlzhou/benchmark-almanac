import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "dadsetan";
const SLUG = "attention-economy-all";

const board: Leaderboard = {
  benchmark: "attention-economy",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "resourceCardP5R10I10M10T10A01": "resource card P5 R10 I10 M10 T10 A01",
    "resourceCardP5R20I5M10T10A01": "resource card P5 R20 I5 M10 T10 A01",
    "resourceCardP5R5I5M10T10A01": "resource card P5 R5 I5 M10 T10 A01",
    "resourceCardP5R2I2M10T10A01": "resource card P5 R2 I2 M10 T10 A01",
    "resourceCardP5R2I2M10T3A01": "resource card P5 R2 I2 M10 T3 A01",
    "resourceCardP5R10I5M10T10A01": "resource card P5 R10 I5 M10 T10 A01",
    "resourceCardP5R5I5M10T20A01": "resource card P5 R5 I5 M10 T20 A01",
    "resourceCardCspP5R10I5M10T10A01C11Cs4C": "resource card csp P5 R10 I5 M10 T10 A01 C11 CS4 CCP025",
    "mtCspP5R10M10T10A01C11Cs4Ccp09": "mt csp P5 R10 M10 T10 A01 C11 CS4 CCP09",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "resourceCardP5R10I10M10T10A01": { task: "resource_card_P5_R10_I10_M10_T10_A01", scale: 100 },
      "resourceCardP5R20I5M10T10A01": { task: "resource_card_P5_R20_I5_M10_T10_A01", scale: 100 },
      "resourceCardP5R5I5M10T10A01": { task: "resource_card_P5_R5_I5_M10_T10_A01", scale: 100 },
      "resourceCardP5R2I2M10T10A01": { task: "resource_card_P5_R2_I2_M10_T10_A01", scale: 100 },
      "resourceCardP5R2I2M10T3A01": { task: "resource_card_P5_R2_I2_M10_T3_A01", scale: 100 },
      "resourceCardP5R10I5M10T10A01": { task: "resource_card_P5_R10_I5_M10_T10_A01", scale: 100 },
      "resourceCardP5R5I5M10T20A01": { task: "resource_card_P5_R5_I5_M10_T20_A01", scale: 100 },
      "resourceCardCspP5R10I5M10T10A01C11Cs4C": { task: "resource_card_csp_P5_R10_I5_M10_T10_A01_C11_CS4_CCP025", scale: 100 },
      "mtCspP5R10M10T10A01C11Cs4Ccp09": { task: "mt_csp_P5_R10_M10_T10_A01_C11_CS4_CCP09", scale: 100 },
    }),
};
export default board;
