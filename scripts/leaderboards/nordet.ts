import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "pythonner";
const SLUG = "nordet";

const board: Leaderboard = {
  benchmark: "nordet",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "nordetControlCulturalUnderstanding": "Nordet control cultural understanding",
    "nordetChallengeHistoricalAndSocialInfe": "Nordet challenge historical and social inference",
    "nordetChallengeCommunicationAdaptation": "Nordet challenge communication adaptation",
    "nordetChallengeCulturalUnderstanding": "Nordet challenge cultural understanding",
    "nordetControlHistoricalAndSocialInfere": "Nordet control historical and social inference",
    "nordetControlCommunicationAdaptation": "Nordet control communication adaptation",
    "nordetControlLiteralVsIntent": "Nordet control literal vs intent",
    "nordetChallengeLiteralVsIntent": "Nordet challenge literal vs intent",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "nordetControlCulturalUnderstanding": { task: "nordet_control_cultural_understanding", scale: 100 },
      "nordetChallengeHistoricalAndSocialInfe": { task: "nordet_challenge_historical_and_social_inference", scale: 100 },
      "nordetChallengeCommunicationAdaptation": { task: "nordet_challenge_communication_adaptation", scale: 100 },
      "nordetChallengeCulturalUnderstanding": { task: "nordet_challenge_cultural_understanding", scale: 100 },
      "nordetControlHistoricalAndSocialInfere": { task: "nordet_control_historical_and_social_inference", scale: 100 },
      "nordetControlCommunicationAdaptation": { task: "nordet_control_communication_adaptation", scale: 100 },
      "nordetControlLiteralVsIntent": { task: "nordet_control_literal_vs_intent", scale: 100 },
      "nordetChallengeLiteralVsIntent": { task: "nordet_challenge_literal_vs_intent", scale: 100 },
    }),
};
export default board;
