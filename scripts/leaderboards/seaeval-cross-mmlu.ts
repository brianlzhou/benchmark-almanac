// The dashboard selects the CSV paths in app/pages.py. Both shot modes use the same test.
// CSV in the official Space, published by MERaLiON. Only model scores and settings are read.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const names: Record<string, string> = {"Qwen2-7B-Instruct":"Qwen2-7B-Instruct","Meta-Llama-3.1-8B-Instruct":"Meta-Llama-3.1-8B-Instruct","llama3-8b-cpt-sea-lionv2.1-instruct":"llama3-8b-cpt-sea-lionv2.1-instruct","Qwen2_5_7B_Instruct":"Qwen2.5-7B-Instruct","Qwen2_5_1_5B_Instruct":"Qwen2.5-1.5B-Instruct","Sailor2-8B-Chat":"Sailor2-8B-Chat","Meta-Llama-3-8B-Instruct":"Meta-Llama-3-8B-Instruct","Meta-Llama-3.1-70B-Instruct":"Meta-Llama-3.1-70B-Instruct","Qwen2_5_3B_Instruct":"Qwen2.5-3B-Instruct","llama3.1-70b-cpt-sea-lionv3-instruct":"llama3.1-70b-cpt-sea-lionv3-instruct","SeaLLMs-v3-7B-Chat":"SeaLLMs-v3-7B-Chat","meralion-merged-llama3-8b-sg-inst-avg-diff":"meralion-merged-llama3-8b-sg-inst-avg-diff","gemma-2-9b-it":"Gemma-2-9B-IT","Qwen2_5_14B_Instruct":"Qwen2.5-14B-Instruct","gemma2-9b-cpt-sea-lionv3-instruct":"gemma2-9b-cpt-sea-lionv3-instruct","gemma-2-2b-it":"Gemma-2-2B-IT","llama3-8b-cpt-sea-lionv2-instruct":"Llama3-8B-CPT-SEA-Lion-v2-Instruct","cross_openhermes_llama3_8b_12288_inst":"cross_openhermes_llama3_8b_12288_inst","Qwen2_5_0_5B_Instruct":"Qwen2.5-0.5B-Instruct","GPT4o_0513":"GPT4o-0513"};
const header = ["Model","Accuracy","Cross-Lingual Consistency","AC3","English","Chinese","Spanish","Vietnamese","Indonesian","Malay","Filipino"];
const languages: string[] = ["en","zh","es","vi","id","ms","fil"];
const board: Leaderboard = {
 ...{"url":"https://huggingface.co/spaces/SeaEval/SeaEval_Leaderboard","feed":"https://huggingface.co/spaces/MERaLiON/SeaEval_Leaderboard/raw/main/results/cross_lingual/zero_shot/cross_mmlu_no_prompt.csv","headline":"AC3 combines accuracy and cross-language consistency by their harmonic mean. All scores use the published 0–1 scale.","parts":{"en":{"name":"English","unit":"score","better":"higher"},"zh":{"name":"Chinese","unit":"score","better":"higher"},"es":{"name":"Spanish","unit":"score","better":"higher"},"vi":{"name":"Vietnamese","unit":"score","better":"higher"},"id":{"name":"Indonesian","unit":"score","better":"higher"},"ms":{"name":"Malay","unit":"score","better":"higher"},"fil":{"name":"Filipino","unit":"score","better":"higher"}},"stats":{"accuracy":{"name":"Mean accuracy","unit":"score","better":"higher"},"consistency":{"name":"Cross-lingual consistency","unit":"score","better":"higher"}},"aliases":{"GPT4o-0513":"gpt-4o-may-2024"},"benchmark":"seaeval-cross-mmlu","terms":"MERaLiON publishes aggregate results in the Apache 2.0 SeaEval Space. The umbrella dataset card lists CC BY-NC 4.0. Only aggregate scores are read."},
 exactMetrics: ["en", "zh", "es", "vi", "id", "ms", "fil", "accuracy", "consistency"],
 async fetch() {
  const seen = new Set<string>();
  const output: LeaderboardRow[] = [];
  for (const [feed, setting] of [[board.feed, 'Zero-shot'], ["https://huggingface.co/spaces/MERaLiON/SeaEval_Leaderboard/raw/main/results/cross_lingual/few_shot/cross_mmlu_no_prompt.csv", 'Few-shot']]) {
   const raw = await fetchText(feed);
   const [head, ...rows] = raw.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
   if (head !== header.join(',')) throw new Error('Unexpected SeaEval columns');
   const expectedCount = setting === 'Zero-shot' ? 20 : 0;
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
    const consistency = fraction(fields[1]), score = fraction(fields[2]);
    const language = fields.slice(3, 3 + languages.length).map(fraction);
    if (fields.slice(3 + languages.length).some(x => x !== '')) throw new Error('Unexpected SeaEval language');
    const avg = language.reduce((a,b) => a + b, 0) / languages.length;
    if (Math.abs(avg - accuracy) > 1e-12) throw new Error('Language mean differs from accuracy');
    if (accuracy + consistency === 0 || Math.abs(2 * accuracy * consistency / (accuracy + consistency + 1e-10) - score) > 1e-9) throw new Error('Inconsistent AC3');
    const parts = Object.fromEntries(languages.map((k,j) => [k, language[j]]));
    output.push({model, setting, score, metrics: {accuracy, consistency, ...parts}});
   }
  }
  return output;
 },
};
export default board;
