import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "herrahuu";
const SLUG = "selfpredict";

const board: Leaderboard = {
  benchmark: "selfpredict",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "m1Staticconfidencecalibration": "M1 StaticConfidenceCalibration",
    "c2Selectivebetting": "C2 SelectiveBetting",
    "k2Trainingdatapreference": "K2 TrainingDataPreference",
    "k3Datadifficultyjudgment": "K3 DataDifficultyJudgment",
    "m3Sourcejudgment": "M3 SourceJudgment",
    "k1Learningtransferconfidence": "K1 LearningTransferConfidence",
    "m2Dynamicconfidenceupdating": "M2 DynamicConfidenceUpdating",
    "c3Activequerying": "C3 ActiveQuerying",
    "c1Errorfeedbackimprovement": "C1 ErrorFeedbackImprovement",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "m1Staticconfidencecalibration": { task: "M1_StaticConfidenceCalibration", scale: 100 },
      "c2Selectivebetting": { task: "C2_SelectiveBetting", scale: 100 },
      "k2Trainingdatapreference": { task: "K2_TrainingDataPreference", scale: 100 },
      "k3Datadifficultyjudgment": { task: "K3_DataDifficultyJudgment", scale: 100 },
      "m3Sourcejudgment": { task: "M3_SourceJudgment", scale: 100 },
      "k1Learningtransferconfidence": { task: "K1_LearningTransferConfidence", scale: 100 },
      "m2Dynamicconfidenceupdating": { task: "M2_DynamicConfidenceUpdating", scale: 100 },
      "c3Activequerying": { task: "C3_ActiveQuerying", scale: 100 },
      "c1Errorfeedbackimprovement": { task: "C1_ErrorFeedbackImprovement", scale: 100 },
    }),
};
export default board;
