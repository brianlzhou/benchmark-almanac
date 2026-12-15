// The dashboard selects the CSV paths in app/pages.py. Both shot modes use the same test.
// CSV in the official Space, published by MERaLiON. Only model scores and settings are read.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const names: Record<string, string> = {"Qwen2-7B-Instruct":"Qwen2-7B-Instruct","Meta-Llama-3.1-8B-Instruct":"Meta-Llama-3.1-8B-Instruct","llama3-8b-cpt-sea-lionv2.1-instruct":"llama3-8b-cpt-sea-lionv2.1-instruct","Qwen2_5_32B_Instruct":"Qwen2.5-32B-Instruct","Qwen2_5_7B_Instruct":"Qwen2.5-7B-Instruct","Qwen2_5_1_5B_Instruct":"Qwen2.5-1.5B-Instruct","Qwen2-72B-Instruct":"Qwen2-72B-Instruct","Sailor2-8B-Chat":"Sailor2-8B-Chat","Meta-Llama-3-8B-Instruct":"Meta-Llama-3-8B-Instruct","Meta-Llama-3.1-70B-Instruct":"Meta-Llama-3.1-70B-Instruct","Qwen2_5_3B_Instruct":"Qwen2.5-3B-Instruct","llama3.1-70b-cpt-sea-lionv3-instruct":"llama3.1-70b-cpt-sea-lionv3-instruct","SeaLLMs-v3-7B-Chat":"SeaLLMs-v3-7B-Chat","Qwen2_5_72B_Instruct":"Qwen2.5-72B-Instruct","meralion-merged-llama3-8b-sg-inst-avg-diff":"meralion-merged-llama3-8b-sg-inst-avg-diff","gemma-2-9b-it":"Gemma-2-9B-IT","llama3.1-8b-cpt-sea-lionv3-instruct":"llama3.1-8b-cpt-sea-lionv3-instruct","Meta-Llama-3-70B-Instruct":"Meta-Llama-3-70B-Instruct","Qwen2_5_14B_Instruct":"Qwen2.5-14B-Instruct","gemma2-9b-cpt-sea-lionv3-instruct":"gemma2-9b-cpt-sea-lionv3-instruct","gemma-2-2b-it":"Gemma-2-2B-IT","llama3-8b-cpt-sea-lionv2-instruct":"Llama3-8B-CPT-SEA-Lion-v2-Instruct","cross_openhermes_llama3_8b_12288_inst":"cross_openhermes_llama3_8b_12288_inst","Qwen2_5_0_5B_Instruct":"Qwen2.5-0.5B-Instruct","GPT4o_0513":"GPT4o-0513","Meta-Llama-3.1-70B":"Meta-Llama-3.1-70B","Meta-Llama-3-8B":"Meta-Llama-3-8B (base weights)","llama3-8b-cpt-sea-lionv2-base":"Llama3-8B-CPT-SEA-Lion-v2-Base","Meta-Llama-3.1-8B":"Meta-Llama-3.1-8B (base weights)"};
const header = ["Model","Accuracy"];
const board: Leaderboard = {
 ...{"url":"https://huggingface.co/spaces/SeaEval/SeaEval_Leaderboard","feed":"https://huggingface.co/spaces/MERaLiON/SeaEval_Leaderboard/raw/main/results/cultural_reasoning/zero_shot/ph_eval.csv","headline":"The site lists zero-shot and few-shot runs. Accuracy uses percentages converted from the published fractions.","aliases":{"GPT4o-0513":"gpt-4o-may-2024"},"benchmark":"seaeval-ph-eval","terms":"MERaLiON publishes aggregate results in the Apache 2.0 SeaEval Space. The umbrella dataset card lists CC BY-NC 4.0. Only aggregate scores are read."},
 async fetch() {
  const seen = new Set<string>();
  const output: LeaderboardRow[] = [];
  for (const [feed, setting] of [[board.feed, 'Zero-shot'], ["https://huggingface.co/spaces/MERaLiON/SeaEval_Leaderboard/raw/main/results/cultural_reasoning/few_shot/ph_eval.csv", 'Few-shot']]) {
   const raw = await fetchText(feed);
   const [head, ...rows] = raw.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
   if (head !== header.join(',')) throw new Error('Unexpected SeaEval columns');
   const expectedCount = setting === 'Zero-shot' ? 25 : 4;
   if (rows.length < expectedCount) throw new Error('Missing SeaEval results');
   for (const line of rows) {
    const [name, ...fields] = line.split(',');
    if (!Object.hasOwn(names, name) || fields.length !== header.length - 1) throw new Error('Review the SeaEval model or row');
    const model = names[name], id = JSON.stringify([model, setting]);
    if (seen.has(id)) throw new Error('Duplicate SeaEval system');
    seen.add(id);
    const fraction = (raw: string) => {
     if (!/^(?:0(?:[.][0-9]+)?|1(?:[.]0+)?)$/.test(raw)) throw new Error('Invalid SeaEval fraction');
     return Number(raw);
    };
    const accuracy = fraction(fields[0]);
    output.push({model, setting, score: accuracy * 100});
   }
  }
  return output;
 },
};
export default board;
