// LLM-jp v2 Space, leaderboard.parquet. Japanese-only columns bigbenchhard_ja_direct_exact_match and bigbenchhard_ja_cot_exact_match.
// The two prompt protocols have their own out-of-label rates. The BBH category also includes English tasks and is excluded.
// LLM-jp v2 leaderboard.parquet, inference_time_seconds and co2_emission_kg. The Space labels these columns in src/populate.py lines 55–56.
// The v2 Space configuration supplies dates only for unique finished submissions matching all seven published settings and the model URL.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { llmJpTask } from '../lib/boards/llm-jp-separate-tasks.ts';

const feed = "https://huggingface.co/datasets/llm-jp/leaderboard-contents-v2/resolve/main/leaderboard.parquet";

const board: Leaderboard = {
  benchmark: "bbh-ja",
  url: "https://huggingface.co/spaces/llm-jp/open-japanese-llm-leaderboard-v2",
  feed,
  host: "Open Japanese LLM Leaderboard",
  terms: "LLM-jp publishes task scores in its public Hugging Face leaderboard datasets. The importer reads scores and submission metadata without accessing individual questions.",
  headline: "Exact-match accuracy over the Japanese BIG-Bench Hard tasks. Direct answers and chain-of-thought prompts are separate runs.",
  stats: {
    ool: { name: "Invalid or empty outputs", unit: "%", better: "lower", note: "LLM-jp v2 counts outputs outside the permitted labels, or empty outputs for tasks without a label list." },
    suiteTime: { name: "LLM-jp v2 run inference time", unit: "seconds", note: "The publisher gives one value per evaluation run across tasks and prompts. This field does not measure task latency." },
    suiteCo2Kg: { name: "LLM-jp v2 run CO₂ emissions (kg)", note: "The publisher gives one emissions figure per evaluation run across tasks and prompts." },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return checkedRows(await llmJpTask(feed, 'bigbenchhard_ja'), 54, 'BBH-ja');
  },
};
export default board;
