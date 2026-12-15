import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.11549';

const MODEL_MAP: Record<string, string> = {
  'LLaVA-ov-0.5B': 'LLaVA-OneVision-0.5B',
  'idefics3-8B': 'Idefics3-8B-Llama3',
  'XComposer2': 'InternLM-XComposer2-VL-7B',
  'Deepseek-VL-1.3B': 'DeepSeek-VL-1.3B-Chat',
  'LLava-Next-7B': 'LLaVA-NeXT-7B',
  'LLava-Next-34B': 'LLaVA-v1.6-34B',
  'glm-4v-9B': 'GLM-4V-9B',
  'Qwen2.5-VL-3B': 'Qwen2.5-VL-3B-Instruct',
  'Qwen2.5-VL-32B': 'Qwen2.5-VL-32B-Instruct',
  'Qwen2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
  'Intern-s1': 'Intern-S1',
};

const repeatLabels = ['Overall', 'OA', 'HA', 'Exist.', 'Count.', 'OCR', 'EVO', 'AVO', 'SS', 'RD', 'OR'];
const repeatKeys = ['Overall', 'Oa', 'Ha', 'Existence', 'Counting', 'Ocr', 'Evo', 'Avo', 'SceneSim', 'RelDir', 'OdiReasoning'];

export default {
  benchmark: 'odi-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ODI-Bench (arXiv:${ARXIV}) HTML Tables 2, 3 and 12, licensed under CC BY-NC-ND 4.0.`,
  headline:
    'Overall close-ended (multiple-choice) accuracy (%) on ODI-Bench from Table 2, with all ten General and Spatial subtask scores from Table 2 plus matching open-ended overall accuracy from Table 3 in parts.',
  stats: Object.fromEntries(repeatKeys.map((key, i) =>
    ['repeat' + key, { name: repeatLabels[i] + ' (three-run mean)', unit: '%', better: 'higher' as const,
      note: 'Published three-run accuracy from Table 12. Table 2 reports the first run.' }])),
  parts: {
    openEnded: { name: 'Open-Ended Overall', group: 'Format' },
    oa: { name: 'Object Attribute', group: 'General' },
    ha: { name: 'Human Attribute', group: 'General' },
    existence: { name: 'Existence', group: 'General' },
    counting: { name: 'Counting', group: 'General' },
    ocr: { name: 'OCR', group: 'General' },
    evo: { name: 'Egocentric View Orientation', group: 'Spatial' },
    avo: { name: 'Allocentric View Orientation', group: 'Spatial' },
    sceneSim: { name: 'Scene Simulation', group: 'Spatial' },
    relDir: { name: 'Relative Direction', group: 'Spatial' },
    odiReasoning: { name: 'ODI Reasoning', group: 'Spatial' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /close-ended/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /open-ended/i.test(x.caption));
    if (!t2 || !t3) throw new Error('odi-bench: Table 2 or Table 3 not found');

    const keys = ['oa', 'ha', 'existence', 'counting', 'ocr', 'evo', 'avo', 'sceneSim', 'relDir', 'odiReasoning'];
    const openMap = new Map<string, number>();
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Proprietary|Open-sourced|Blind GPT-4o|Random Choice/i.test(raw)) continue;
      const overall = firstNum(r[1]);
      if (overall === undefined) continue;
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      openMap.set(model, round(overall, 2));
    }

    const t12 = tables.find((t) => /^Table 12: Performance over multiple runs/.test(t.caption));
    if (!t12 || t12.rows[0][1] !== 'Overall' || t12.rows[1].slice(2).join('|') !== repeatLabels.slice(1).join('|'))
      throw new Error('ODI-Bench Table 12 columns changed');
    const repeats = new Map<string, { first: string[]; mean: string[]; std: string[] }>();
    for (const std of t12.rows.filter((r) => r[0].endsWith(' (std)'))) {
      const model = std[0].slice(0, -6);
      const first = t12.rows.find((r) => r[0] === model + ' (round1)');
      const mean = t12.rows.find((r) => r[0] === model + ' (mean)');
      if (!first || !mean || repeats.has(model)) throw new Error('ODI-Bench Table 12 group changed');
      repeats.set(model, { first, mean, std });
    }
    if (!repeats.size || t12.rows.filter((r) => r[0].endsWith(' (round1)')).length !== repeats.size ||
        t12.rows.filter((r) => r[0].endsWith(' (mean)')).length !== repeats.size)
      throw new Error('ODI-Bench Table 12 has incomplete repeat groups');
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Proprietary|Open-sourced|Blind GPT-4o|Random Choice/i.test(raw)) continue;
      const overall = firstNum(r[1]);
      if (overall === undefined) continue;
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const metrics: Record<string, number> = {};
      // The Table 2 headline is round 1. Keep the authors' three-run mean
      // and standard deviation separate. No new headline interval or trial count.
      const repeat = repeats.get(raw);
      if (repeat) {
        for (const [i, key] of repeatKeys.entries()) {
          const col = i + 1;
          if (r[col] !== repeat.first[col] ||
              ![repeat.mean[col], repeat.std[col]].every((v) => /^\d+(?:\.\d+)?$/.test(v)))
            throw new Error('ODI-Bench repeated-run mismatch for ' + raw + ' ' + key);
          metrics['repeat' + key] = Number(repeat.mean[col]);
          metrics['repeat' + key + 'Std'] = Number(repeat.std[col]);
        }
        repeats.delete(raw);
      }
      const oe = openMap.get(model);
      if (oe !== undefined) metrics.openEnded = oe;
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[2 + i]);
        if (v !== undefined) metrics[keys[i]] = round(v, 2);
      }
      rows.push({
        model,
        score: round(overall, 2),
        metrics,
      });
    }
    if (repeats.size) throw new Error('ODI-Bench unmatched Table 12 model');
    if (rows.length < 18) throw new Error(`odi-bench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
