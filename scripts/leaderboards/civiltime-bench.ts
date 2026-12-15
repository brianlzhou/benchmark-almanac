import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

// Full model names from Table 3 (Mistral-0.3v-7B) and catalog canonical Phi-4
const MODEL_MAP: Record<string, string> = {
  'Mistral-7B': 'Mistral-7B-Instruct-v0.3',
  'Phi-4-14B': 'Phi-4',
};

// Separate the 1k and 10k synthetic populations. The paper gives both exact
// match and format compliance and publishes the signed change, in points.
const contractStats = Object.fromEntries(
  [['human', 'HumanTime-500'], ['synthetic1k', 'SyntheticTimeBench (1k)'], ['synthetic10k', 'SyntheticTimeBench (10k)']]
    .flatMap(([prefix, split]) => {
      const note = 'Table 4 marks LLaMA zero-shot zeros as prompt echo. They do not measure calendrical reasoning.';
      return [
        [prefix + 'ZeroEm', { name: split + ' zero-shot EM', unit: '%', better: 'higher', note }],
        [prefix + 'ContractEm', { name: split + ' contract-aware EM', unit: '%', better: 'higher' }],
        [prefix + 'ZeroFormat', { name: split + ' zero-shot FormatOK', unit: '%', better: 'higher', note }],
        [prefix + 'ContractFormat', { name: split + ' contract-aware FormatOK', unit: '%', better: 'higher' }],
        [prefix + 'Delta', { name: split + ' contract minus zero-shot EM (pp)', unit: 'score', better: 'higher', note }],
      ] as const;
    }),
);

const board: Leaderboard = {
  benchmark: 'civiltime-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.29972',
  feed: 'https://arxiv.org/html/2611.29972',
  terms: 'Tables 4 and 5 from the CivilTime-Bench paper (arXiv:2611.29972, CC BY 4.0).',
  headline: '8-shot type-matched in-context learning exact-match accuracy on HumanTime-500 civil-time arithmetic.',
  stats: {
    ...contractStats,
    fo2shot: { name: '2-Shot FormatOK', unit: '%' },
    fo4shot: { name: '4-Shot FormatOK', unit: '%' },
    em2shot: { name: '2-Shot Exact Match', unit: '%' },
    em4shot: { name: '4-Shot Exact Match', unit: '%' },
    fo8shot: { name: '8-Shot FormatOK', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.29972');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+5\b/i.test(t.caption) && /HumanTime-500/i.test(t.caption));
    if (!tbl) throw new Error('CivilTime-Bench Table 5 not found');
    const contracts = tables.find((x) => /^Table 4\b/.test(x.caption) && x.rows[0][6] === 'HumanTime-500');
    if (!contracts || !contracts.rows[0][1].includes('10k / 1k') || !contracts.caption.includes('1,000-item subset'))
      throw new Error('CivilTime-Bench Table 4 populations changed');
    const byName = new Map<string, Record<string, number>>();
    for (const r of contracts.rows.slice(3)) {
      const name = r[0];
      const synthetic = ['Gemini-2.5-Flash-Lite', 'GPT-5-nano'].includes(name) ? 'synthetic1k' : 'synthetic10k';
      const metrics: Record<string, number> = {};
      for (const [s, prefix] of [synthetic, 'human'].entries()) {
        for (const [i, suffix] of ['ZeroEm', 'ContractEm', 'ZeroFormat', 'ContractFormat', 'Delta'].entries()) {
          const value = r[1 + 5 * s + i].replace(/\s/g, '');
          if (!/^[+-]?\d+(?:\.\d+)?$/.test(value)) throw new Error('CivilTime-Bench: invalid Table 4 result');
          metrics[prefix + suffix] = Number(value);
        }
      }
      if (byName.has(name)) throw new Error('CivilTime-Bench: duplicate Table 4 model');
      byName.set(name, metrics);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const em2 = firstNum(r[1]);
      const em4 = firstNum(r[3]);
      const em8 = firstNum(r[5]);
      const fo8 = firstNum(r[6]);
      if (em8 === undefined) continue;
      const other = byName.get(name);
      if (!other) throw new Error('CivilTime-Bench: missing Table 4 model ' + name);
      const fo2 = firstNum(r[2]);
      const fo4 = firstNum(r[4]);
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: em8,
        metrics: {
          ...other,
          ...(fo2 !== undefined ? { fo2shot: fo2 } : {}),
          ...(fo4 !== undefined ? { fo4shot: fo4 } : {}),
          ...(em2 !== undefined ? { em2shot: em2 } : {}),
          ...(em4 !== undefined ? { em4shot: em4 } : {}),
          ...(fo8 !== undefined ? { fo8shot: fo8 } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
