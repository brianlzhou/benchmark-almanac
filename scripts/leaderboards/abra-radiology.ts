import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.11224';

// Table 4 footnote explicitly specifies API snapshots:
//   GPT-5.4 -> gpt-5.4-2026-03-05
//   GPT-5.4-nano -> gpt-5.4-nano-2026-03-17
//   Gemini 3 Flash -> google/gemini-3-flash-preview-20251217
//   Gemini 3 Pro -> google/gemini-3.1-pro-preview-20260219 (Gemini 3.1 Pro)
// Open-weights Ollama Cloud checkpoints Qwen 3.5 and Gemma 4 do not specify parameter size.
const MODEL_MAP: Record<string, string> = {
  'Claude Sonnet 4.6': 'Claude Sonnet 4.6',
  'GPT-5.4': 'GPT-5.4',
  'Qwen 3.5': 'Qwen 3.5 (size unspecified)',
  'GPT-5.4-nano': 'GPT-5.4 Nano',
  'Gemma 4': 'Gemma 4 (size unspecified)',
  'Mistral Large 3': 'Mistral Large 3',
  'Gemini 3 Flash': 'Gemini 3 Flash',
  'Ministral 3 (14B)': 'Ministral 3 14B',
  'Gemini 3 Pro': 'Gemini 3.1 Pro',
  'Kimi K2.5': 'Kimi K2.5',
};

export default {
  benchmark: 'abra-radiology',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ABRA (arXiv:${ARXIV}) HTML Tables 4, 17 and 18, licensed under CC BY 4.0.`,
  headline:
    'Task-weighted overall composite score (%) across eight agentic radiology workflow task types from Table 4 (paper reports 0 to 1, scaled by 100), with Easy/Medium/Hard tier averages in parts and Planning/Execution/Outcome breakdowns plus Table 18 token and runtime totals in stats.',
  parts: {
    easyAvg: { name: 'Easy Tier Average', group: 'Difficulty Tier' },
    mediumAvg: { name: 'Medium Tier Average', group: 'Difficulty Tier' },
    hardAvg: { name: 'Hard Tier Average', group: 'Difficulty Tier' },
  },
  stats: {
    easyPlan: { name: 'Easy Planning', unit: '%', better: 'higher' },
    easyExec: { name: 'Easy Execution', unit: '%', better: 'higher' },
    easyOutcome: { name: 'Easy Outcome', unit: '%', better: 'higher' },
    mediumPlan: { name: 'Medium Planning', unit: '%', better: 'higher' },
    mediumExec: { name: 'Medium Execution', unit: '%', better: 'higher' },
    mediumOutcome: { name: 'Medium Outcome', unit: '%', better: 'higher' },
    hardPlan: { name: 'Hard Planning', unit: '%', better: 'higher' },
    hardExec: { name: 'Hard Execution', unit: '%', better: 'higher' },
    hardOutcome: { name: 'Hard Outcome', unit: '%', better: 'higher' },
    singleLesionSubmitted: {
      name: 'Single-lesion tasks with a submission', unit: '%', better: 'higher',
      note: 'Table 17 counts any submission on 90 single new-lesion longitudinal tasks.',
    },
    totalTokensM: { name: 'Total Tokens (Millions)', unit: 'millions', better: 'lower' },
    runtimeHours: { name: 'Serialized Runtime', unit: 'hours', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t4 = tables.find(
      (t) => /Table 4\b/i.test(t.caption) && /ABRA evaluation across difficulty tiers/i.test(t.caption),
    );
    const t18 = tables.find(
      (t) => /Table 18\b/i.test(t.caption) && /token consumption/i.test(t.caption),
    );
    if (!t4 || !t18) throw new Error('abra-radiology: Table 4 or Table 18 not found');

    const t17 = tables.find((t) => /Table 17\b/i.test(t.caption) && /single new-lesion/i.test(t.caption));
    if (!t17 || !/^Submitted %/.test(t17.rows[0][2])) throw new Error('abra-radiology: Table 17 changed');
    const submitted = new Map<string, number>();
    for (const [model, n, rate] of t17.rows.slice(2)) {
      if (n !== '90' || !/^\d+(?:\.\d+)?$/.test(rate) || Number(rate) > 100 || submitted.has(model))
        throw new Error('abra-radiology: unexpected single-lesion submission row');
      submitted.set(model, Number(rate));
    }

    const usageByModel = new Map<string, { tokensM?: number; hours?: number }>();
    for (const r of t18.rows.slice(2)) {
      const m = (r[0] ?? '').trim();
      if (!m) continue;
      usageByModel.set(m, { tokensM: firstNum(r[4]), hours: firstNum(r[5]) });
    }

    const pctCols = [
      [1, 'easyPlan'],
      [2, 'easyExec'],
      [3, 'easyOutcome'],
      [4, 'easyAvg'],
      [5, 'mediumPlan'],
      [6, 'mediumExec'],
      [7, 'mediumOutcome'],
      [8, 'mediumAvg'],
      [9, 'hardPlan'],
      [10, 'hardExec'],
      [11, 'hardOutcome'],
      [12, 'hardAvg'],
    ] as const;

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^API snapshots:/i.test(raw)) continue;

      const overall = firstNum(r[13]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      for (const [idx, key] of pctCols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[key] = round(v * 100, 2);
      }
      const rate = submitted.get(raw);
      if (rate === undefined) throw new Error('abra-radiology: missing Table 17 model ' + raw);
      metrics.singleLesionSubmitted = rate;
      const usage = usageByModel.get(raw);
      if (usage?.tokensM !== undefined) metrics.totalTokensM = round(usage.tokensM, 2);
      if (usage?.hours !== undefined) metrics.runtimeHours = round(usage.hours, 2);

      rows.push({
        model: MODEL_MAP[raw] ?? raw,
        score: round(overall * 100, 2),
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`abra-radiology: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
