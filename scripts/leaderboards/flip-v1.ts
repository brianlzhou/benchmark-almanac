// The source reports no overall score. The headline is the plain mean of the 13 parts, computed by this importer.
// FLIP v1 evaluates protein sequence models on fitness landscape generalization across three landscapes:
// GB1 (Table 4, 4 splits), AAV (Table 5, 6 splits), and Thermostability (Table 6, 3 splits), all scored by
// Spearman rank correlation. Only the 5 baselines evaluated on all 13 splits are included (8 incomplete rows omitted).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://datasets-benchmarks-proceedings.neurips.cc/paper_files/paper/2021/file/2b44928ae11fb9384c4cf38708677c48-Paper-round2.pdf';

const gb1Keys = ['gb1_1_vs_rest', 'gb1_2_vs_rest', 'gb1_3_vs_rest', 'gb1_low_vs_high'] as const;
const aavKeys = ['aav_mut_des', 'aav_des_mut', 'aav_1_vs_rest', 'aav_2_vs_rest', 'aav_7_vs_rest', 'aav_low_vs_high'] as const;
const thermoKeys = ['thermo_mixed', 'thermo_human', 'thermo_human_cell'] as const;

const board: Leaderboard = {
  benchmark: 'flip-v1',
  static: 'paper',
  url: 'https://datasets-benchmarks-proceedings.neurips.cc/paper_files/paper/2021/hash/2b44928ae11fb9384c4cf38708677c48-Abstract-round2.html',
  feed,
  terms: 'NeurIPS Datasets and Benchmarks Track publishes the paper at https://datasets-benchmarks-proceedings.neurips.cc/.',
  headline: 'The paper reports no overall score, so this is the plain mean of Spearman correlation across all 13 splits in Tables 4, 5, and 6.',
  parts: {
    gb1_1_vs_rest: { name: 'GB1 1-vs-rest', group: 'GB1', unit: 'score' },
    gb1_2_vs_rest: { name: 'GB1 2-vs-rest', group: 'GB1', unit: 'score' },
    gb1_3_vs_rest: { name: 'GB1 3-vs-rest', group: 'GB1', unit: 'score' },
    gb1_low_vs_high: { name: 'GB1 low-vs-high', group: 'GB1', unit: 'score' },
    aav_mut_des: { name: 'AAV Mut-Des', group: 'AAV', unit: 'score' },
    aav_des_mut: { name: 'AAV Des-Mut', group: 'AAV', unit: 'score' },
    aav_1_vs_rest: { name: 'AAV 1-vs-rest', group: 'AAV', unit: 'score' },
    aav_2_vs_rest: { name: 'AAV 2-vs-rest', group: 'AAV', unit: 'score' },
    aav_7_vs_rest: { name: 'AAV 7-vs-rest', group: 'AAV', unit: 'score' },
    aav_low_vs_high: { name: 'AAV low-vs-high', group: 'AAV', unit: 'score' },
    thermo_mixed: { name: 'Thermostability Mixed', group: 'Thermostability', unit: 'score' },
    thermo_human: { name: 'Thermostability Human', group: 'Thermostability', unit: 'score' },
    thermo_human_cell: { name: 'Thermostability Human-Cell', group: 'Thermostability', unit: 'score' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const t4 = pdf.split('Table 4: GB1 baselines')[1]?.split('GB1. Table 4')[0];
    const t5 = pdf.split('Table 5: AAV baselines')[1]?.split('Table 6: Thermostability baselines')[0];
    const t6 = pdf.split('Table 6: Thermostability baselines')[1]?.split('6     Discussion')[0];
    if (!t4 || !t5 || !t6) throw new Error('Missing FLIP Tables 4, 5, or 6');

    const parseTable = (sec: string, keys: readonly string[]) => {
      const out = new Map<string, Record<string, number>>();
      const re = new RegExp(`^\\s*([A-Za-z][A-Za-z0-9() -]+?)\\s+${keys.map(() => '(-?\\d+\\.\\d+)').join('\\s+')}\\s*$`, 'gm');
      for (const m of sec.matchAll(re)) {
        const model = m[1].trim();
        const vals: Record<string, number> = {};
        keys.forEach((k, i) => { vals[k] = Number(m[i + 2]); });
        out.set(model, vals);
      }
      return out;
    };

    const m4 = parseTable(t4, gb1Keys);
    const m5 = parseTable(t5, aavKeys);
    const m6 = parseTable(t6, thermoKeys);
    const rows: LeaderboardRow[] = [];
    for (const [model, v4] of m4) {
      const v5 = m5.get(model);
      const v6 = m6.get(model);
      if (!v5 || !v6) continue;
      const metrics = { ...v4, ...v5, ...v6 };
      const vals = Object.values(metrics);
      const score = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(4));
      rows.push({ model, score, metrics });
    }
    return checked(rows, 5);
  },
};

export default board;
