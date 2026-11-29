import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "myxamediyar";
const SLUG = "metacontrol-v19-epistemic-control-under-uncertain";

const board: Leaderboard = {
  benchmark: "metacontrol-v19",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "metacontrolV19KnowOrDefer": "Metacontrol v19 know or defer",
    "metacontrolV19SourceMonitoring": "Metacontrol v19 source monitoring",
    "metacontrolV19SupportAudit": "Metacontrol v19 support audit",
    "metacontrolV19PreanswerForecast": "Metacontrol v19 preanswer forecast",
    "metacontrolV19InspectOrAnswer": "Metacontrol v19 inspect or answer",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "metacontrolV19KnowOrDefer": { task: "metacontrol_v19_know_or_defer", scale: 100 },
      "metacontrolV19SourceMonitoring": { task: "metacontrol_v19_source_monitoring", scale: 100 },
      "metacontrolV19SupportAudit": { task: "metacontrol_v19_support_audit", scale: 100 },
      "metacontrolV19PreanswerForecast": { task: "metacontrol_v19_preanswer_forecast", scale: 100 },
      "metacontrolV19InspectOrAnswer": { task: "metacontrol_v19_inspect_or_answer", scale: 100 },
    }),
};
export default board;
