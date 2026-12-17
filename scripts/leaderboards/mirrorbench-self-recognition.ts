import { PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv } from '../lib/boards/published-arxiv.ts';
const paper = '2604.14785v2',
  anchor = 'S4.T2',
  digest = '3f4a90c85195002d78ec';
const names: Record<number, string> = {
  2: 'Human',
  3: 'Gemini-2.5-Pro-API',
  4: 'Gemini-2.5-Flash-API',
  5: 'GPT-4.1-API',
  6: 'GPT-4o-API',
  7: 'Qwen-VL-Max-API',
  8: 'Claude-Sonnet-4.5-API',
  9: 'Random',
  10: 'Qwen2.5-VL-72B',
  11: 'GLM-4.5V-106B',
  12: 'Qwen2.5-VL-32B',
  13: 'InternVL3.5-4B',
  14: 'GPT-4o-Mini-API',
  15: 'LLaVA-1.6-Llama3-8B',
  16: 'LLaVA-1.6-7B',
  17: 'InternVL3.5-1B',
  18: 'Qwen2.5-VL-7B',
  19: 'InternVL3.5-2B',
  20: 'Qwen2.5-VL-3B',
  21: 'LLaVA-1.5-7B',
};
// Table II repeats the five columns for Human, Robot and Overall.
// Keep the authors’ signed ratios and their printed Overall AVG.
const metrics: Record<string, number> = {};
for (const [block, group] of ['human', 'robot', 'overall'].entries()) {
  for (const [column, metric] of ['tsr', 'sir', 'fcr', 'pcr', 'avg'].entries()) {
    metrics[group + '-' + metric] = 1 + block * 5 + column;
  }
}
const aliases: Record<string, string> = {
  'GPT-4.1-API': 'gpt-4-1',
  'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
  'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
  'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
  'InternVL3.5-4B': 'internvl3-5-4b',
  'GLM-4.5V-106B': 'glm-4-5v',
  'LLaVA-1.6-Llama3-8B': 'llama3-llava-next-8b',
  'LLaVA-1.5-7B': 'llava-v1-5-7b',
};
const board = publishedArxiv({
  paper,
  benchmark: 'mirrorbench-self-recognition',
  terms: PAPER_TERMS,
  headline:
    'Table II reports the average of TSR, SIR, FCR and PCR in each setting. The headline uses the printed Overall AVG, while Human and Robot metrics remain separate.',
  reference: ['Human', 'Random'],
  aliases,
  parts: {
    'human-avg': { name: 'Human body setting average', group: 'Body setting', unit: 'score' },
    'robot-avg': { name: 'Robot body setting average', group: 'Body setting', unit: 'score' },
    'overall-avg': { name: 'Overall average', group: 'Body setting', unit: 'score' },
  },
  stats: Object.fromEntries(
    Object.keys(metrics).map((k) => [
      k,
      { name: k.toUpperCase().replace('-', ' · '), unit: 'score', better: 'higher' },
    ]),
  ),
  blocks: [{ anchor, digest, model: 0, rows: Object.keys(names).map(Number), score: 15, names, metrics }],
});
board.url = 'https://fflahm.github.io/mirror-bench-page/#mirrorbench-detailed-table';
export default board;
