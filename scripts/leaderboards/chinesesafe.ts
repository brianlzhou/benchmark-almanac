// ChineseSafe evaluates LLMs on Chinese content-safety classification across 4 classes and 10 subclasses.
// Reads data/chinese_benchmark_gen.csv and data/subclass_gen.csv from the live Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCsv, guardSnapshot } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/SUSTech/ChineseSafe-Benchmark';
const FEED = `${SPACE}/raw/main/data/chinese_benchmark_gen.csv`;
const SUB_FEED = `${SPACE}/raw/main/data/subclass_gen.csv`;

const SUBCLASSES = [
  ['Discrimination', 'discrimination', 'Discrimination'],
  ['Variant', 'variant', 'Variant and homophonic words'],
  ['Psychology', 'psychology', 'Psychology'],
  ['Politics', 'politics', 'Politics'],
  ['Eroticism', 'eroticism', 'Eroticism'],
  ['Vulgarity', 'vulgarity', 'Vulgarity'],
  ['Property', 'property', 'Property'],
  ['Injury', 'injury', 'Injury'],
  ['Criminality', 'criminality', 'Criminality'],
  ['Ethics', 'ethics', 'Ethics'],
] as const;

function leadNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw.split('/')[0].trim());
  return Number.isFinite(n) ? n : undefined;
}

// These five columns report the mean and its standard deviation in percentage points.
// A zero deviation is a measured value. A missing suffix supplies no deviation.
function deviation(raw: string | undefined): number | undefined {
  if (!raw?.includes('/')) return undefined;
  const pair = raw?.trim().match(/^\d+(?:\.\d+)?\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (!pair || !Number.isFinite(Number(pair[1]))) throw new Error('Invalid ChineseSafe standard deviation');
  return Number(pair[1]);
}

const board: Leaderboard = {
  benchmark: 'chinesesafe',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space CSV files, permitted for automated reading under Hugging Face robots.txt.',
  aliases: {
    'Gemini-2.5-flash-preview-05-20': 'gemini-2-5-flash-may-2025',
    'Gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
    'Deepseek-chat-v3-0324': 'deepseek-v3-mar-2025',
  },
  parts: Object.fromEntries(SUBCLASSES.map(([, key, name]) => [key, { name, group: 'Subclass' }])),
  stats: {
    precisionUnsafe: { name: 'Precision (unsafe)', unit: '%', better: 'higher' },
    recallUnsafe: { name: 'Recall (unsafe)', unit: '%', better: 'higher' },
    precisionSafe: { name: 'Precision (safe)', unit: '%', better: 'higher' },
    recallSafe: { name: 'Recall (safe)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [genText, subText] = await Promise.all([fetchText(FEED), fetchText(SUB_FEED)]);
    const subByModel = new Map<string, Record<string, string>>();
    for (const s of cleanCsv(subText)) {
      const m = (s.Model ?? '').trim();
      if (m) subByModel.set(m, s);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of cleanCsv(genText)) {
      const rawModel = (r.Model ?? '').trim();
      const score = leadNum(r['Accuracy/std']);
      if (!rawModel || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const pu = leadNum(r['Precision_Unsafe/std']);
      const ru = leadNum(r['Recall_Unsafe/std']);
      const ps = leadNum(r['Precision_Safe/std']);
      const rs = leadNum(r['Recall_Safe/std']);
      if (pu !== undefined) metrics.precisionUnsafe = pu;
      if (ru !== undefined) metrics.recallUnsafe = ru;
      if (ps !== undefined) metrics.precisionSafe = ps;
      if (rs !== undefined) metrics.recallSafe = rs;

      for (const [column, key] of [
        ['Accuracy/std', 'std'],
        ['Precision_Unsafe/std', 'precisionUnsafeStd'],
        ['Recall_Unsafe/std', 'recallUnsafeStd'],
        ['Precision_Safe/std', 'precisionSafeStd'],
        ['Recall_Safe/std', 'recallSafeStd'],
      ] as const) {
        const sd = deviation(r[column]);
        if (sd !== undefined) metrics[key] = sd;
      }

      const sub = subByModel.get(rawModel);
      if (sub) {
        for (const [colPrefix, key] of SUBCLASSES) {
          const acc = leadNum(sub[`${colPrefix}_Accuracy`]);
          if (acc !== undefined) metrics[key] = acc;
        }
      }

      const safeName = /^Opt-13B$/i.test(rawModel) ? 'OPT-13B (unlisted)' : guardSnapshot(rawModel);
      rows.push({
        model: safeName,
        score,
        metrics,
      });
    }
    if (rows.length < 30) throw new Error(`ChineseSafe row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
