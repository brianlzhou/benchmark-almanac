// LLM-jp v1, leaderboard-contents > default/train, rows 0–861. Space src/about.py maps niilc_char_f1 to NIILC.
// LLM-jp v2 Space, leaderboard.parquet, same niilc_char_f1 measure. The v2 default/train preview is a separate four-row file.
// LLM-jp v2 leaderboard.parquet, inference_time_seconds and co2_emission_kg. The Space labels these columns in src/populate.py lines 55–56.
// The v2 Space configuration supplies dates only for unique finished submissions matching all seven published settings and the model URL.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { llmJpTask } from '../lib/boards/llm-jp-separate-tasks.ts';

const feed = "https://datasets-server.huggingface.co/rows?dataset=llm-jp%2Fleaderboard-contents&config=default&split=train";

const board: Leaderboard = {
  benchmark: "niilc-question-answering-dataset",
  url: "https://huggingface.co/spaces/llm-jp/open-japanese-llm-leaderboard",
  feed,
  host: "Open Japanese LLM Leaderboard",
  terms: "LLM-jp publishes task scores in its public Hugging Face leaderboard datasets. The importer reads scores and submission metadata without accessing individual questions.",
  headline: "Character F1 on NIILC as a percentage across LLM-jp v1 and v2. Shot counts identify the run defaults.",
  stats: {
    ool: { name: "Invalid or empty outputs", unit: "%", better: "lower", note: "LLM-jp v2 counts outputs outside the permitted labels, or empty outputs for tasks without a label list." },
    suiteTime: { name: "LLM-jp v2 run inference time", unit: "seconds", note: "The publisher gives one value per evaluation run across tasks and prompts. This field does not measure task latency." },
    suiteCo2Kg: { name: "LLM-jp v2 run CO₂ emissions (kg)", note: "The publisher gives one emissions figure per evaluation run across tasks and prompts." },
    exactMatch: { name: "Exact match", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return checkedRows(await llmJpTask(feed, 'niilc'), 889, 'NIILC');
  },
};
export default board;
