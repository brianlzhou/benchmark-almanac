// InsightTrack Analyst Bench on Kaggle Benchmarks (nishikantaray), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'insighttrack-analyst-bench',
  url: 'https://www.kaggle.com/benchmarks/nishikantaray/insighttrack-analyst-bench',
  feed: kaggleFeed('nishikantaray', 'insighttrack-analyst-bench'),
  terms: KAGGLE_TERMS,
  parts: {
    toolChoice: "Tool choice",
    dataReading: "Data reading",
    diagnosis: "Diagnosis",
    sql: "SQL",
  },
  fetch: () => kaggleRows('nishikantaray', 'insighttrack-analyst-bench', "(Overall)", 100, {
    toolChoice: { task: "insighttrack_tool_choice", scale: 100 },
    dataReading: { task: "insighttrack_data_reading", scale: 100 },
    diagnosis: { task: "insighttrack_diagnosis", scale: 100 },
    sql: { task: "insighttrack_sql", scale: 100 },
  }),
};

export default board;
