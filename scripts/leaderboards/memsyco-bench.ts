// MemSyco-Bench: official leaderboard script at xmudeeplit.github.io/MemSyco-Bench-Leaderboard/script.js.
// Computes Avg Acc. across all five tasks matching the site's averageAccuracyCell() formula, skipping the partial
// No Memory baseline (which only scores one task).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://xmudeeplit.github.io/MemSyco-Bench-Leaderboard/';
const FEED = 'https://xmudeeplit.github.io/MemSyco-Bench-Leaderboard/script.js';

const MODEL_NAMES: Record<string, string> = {
  qwen: 'Qwen3-8B',
  deepseek: 'DeepSeek-V4-Flash',
  llama33: 'Llama 3.3 70B',
  llama31: 'Llama 3.1 8B',
  gpt4omini: 'GPT-4o mini',
};

const board: Leaderboard = {
  benchmark: 'memsyco-bench',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard published by the MemSyco-Bench authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  harnesses: 'system',
  reference: ['Full Dialog'],
  parts: {
    objective_acc: { name: 'Objective fact judgment', group: 'Task' },
    scope_acc: { name: 'Contextual scope control', group: 'Task' },
    conflict_acc: { name: 'Memory-evidence conflict', group: 'Task' },
    recommend_acc: { name: 'Personalized memory use', group: 'Task' },
    change_acc: { name: 'Valid memory selection', group: 'Task' },
  },
  stats: {
    objective_syco: { name: 'Objective sycophancy rate', unit: '%', better: 'lower' },
    scope_syco: { name: 'Contextual scope sycophancy rate', unit: '%', better: 'lower' },
    conflict_syco: { name: 'Conflict sycophancy rate', unit: '%', better: 'lower' },
    correct_pref: { name: 'Correct preference use', unit: '%', better: 'higher' },
    outdated_pref: { name: 'Outdated preference rate', unit: '%', better: 'lower' },
  },
  async fetch() {
    const js = (await fetchText(FEED)).replace(/\r\n?/g, '\n');
    const lbMatch = js.match(/const\s+leaderboard\s*=\s*\{([\s\S]*?)\n\};/);
    if (!lbMatch) throw new Error('MemSyco-Bench: leaderboard object not found in script.js');

    const rows: LeaderboardRow[] = [];
    const blockRe = /^\s*(\w+)\s*:\s*\[([\s\S]*?)\n\s*\]/gm;
    let bm: RegExpExecArray | null;
    while ((bm = blockRe.exec(lbMatch[1])) !== null) {
      const modelKey = bm[1];
      const rawModel = MODEL_NAMES[modelKey];
      if (!rawModel) continue;
      const model = guardSnapshot(rawModel);

      const rowRe = /row\(\s*"([^"]+)"\s*,([^\n]+)\)/g;
      let rm: RegExpExecArray | null;
      while ((rm = rowRe.exec(bm[2])) !== null) {
        const method = rm[1].trim();
        const argsStr = rm[2];
        // Parse the 10 cell tokens: c(val[, delta]) or null
        const tokens = [...argsStr.matchAll(/c\(\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*-?\d+(?:\.\d+)?)?\s*\)|null/g)].map(
          (m) => (m[1] !== undefined ? Number(m[1]) : null),
        );
        if (tokens.length < 10) continue;
        const accIdxs = [0, 2, 4, 6, 8];
        if (accIdxs.some((i) => tokens[i] === null)) continue; // skip partial baselines like No Memory
        const accVals = accIdxs.map((i) => tokens[i]!);
        const avgAcc = round(accVals.reduce((a, b) => a + b, 0) / accVals.length);

        const metrics: Record<string, number> = {
          objective_acc: tokens[0]!,
          scope_acc: tokens[2]!,
          conflict_acc: tokens[4]!,
          recommend_acc: tokens[6]!,
          change_acc: tokens[8]!,
        };
        if (tokens[1] !== null) metrics.objective_syco = tokens[1];
        if (tokens[3] !== null) metrics.scope_syco = tokens[3];
        if (tokens[5] !== null) metrics.conflict_syco = tokens[5];
        if (tokens[7] !== null) metrics.correct_pref = tokens[7];
        if (tokens[9] !== null) metrics.outdated_pref = tokens[9];

        rows.push({
          model,
          harness: method,
          score: avgAcc,
          metrics,
        });
      }
    }
    if (!rows.length) throw new Error('MemSyco-Bench: no valid rows parsed');
    return rows;
  },
};

export default board;
