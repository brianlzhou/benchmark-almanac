// The source reports no overall score. The headline is the plain mean of the 2 language tracks (Chinese and English), computed by this importer.
// Reads the bilingual average F1 tables from the official CodeSimpleQA project page.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://codesimpleqa.github.io/';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'codesimpleqa',
  url: FEED,
  feed: FEED,
  terms: 'Public results published by the CodeSimpleQA authors at codesimpleqa.github.io.',
  aliases: {
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.2-1B-Instruct': 'llama-3-2-1b',
    'Llama-3.2-3B-Instruct': 'llama-3-2-3b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
  },
  headline: 'The leaderboard reports Chinese and English averages separately, so this is the plain mean of both language tracks for models scored on both.',
  parts: {
    chineseSE: { name: 'Software engineering (Chinese)', unit: '%', better: 'higher' },
    englishSE: { name: 'Software engineering (English)', unit: '%', better: 'higher' },
    chinese: 'Chinese',
    english: 'English',
  },
  stats: {
    reportedModelSize: { name: 'Parameters as printed', unit: 'billions', note: 'Both language tables list 7B for the model named Qwen3-1.7B.' },
    chineseParamsFirst: { name: 'Chinese table parameters (first figure)', unit: 'billions' },
    chineseParamsSecond: { name: 'Chinese table parameters (second figure)', unit: 'billions' },
    englishParamsFirst: { name: 'English table parameters (first figure)', unit: 'billions' },
    englishParamsSecond: { name: 'English table parameters (second figure)', unit: 'billions' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const selected = tables(await fetchText(FEED)).filter((t) => t[0]?.some((c) => c.text === 'Avg.') && t[0]?.some((c) => c.text === 'TOC'));
    if (selected.length !== 2) throw new Error('CodeSimpleQA bilingual tables missing');
    const byKey = new Map<string, { model: string; setting?: string; zh?: number; en?: number; sizes?: string[]; metrics?: Record<string, number> }>();
    selected.forEach((t, index) => {
      const head = t[0].map((c) => c.text);
      const avgIdx = head.indexOf('Avg.');
      for (const r of t.slice(1)) {
        const score = num(r[avgIdx]?.text);
        const raw = r[0]?.text.trim();
        if (!raw || score === undefined) continue;
        const thinking = /-thinking$/i.test(raw);
        const model = raw.replace(/-thinking$/i, '').trim();
        const setting = thinking ? 'thinking' : undefined;
        const k = `${model}|||${setting ?? ''}`;
        const cur = byKey.get(k) ?? { model, setting, sizes: [], metrics: {} };
        const size = r[head.indexOf('Params')]?.text;
        if (size) (cur.sizes ??= [])[index] = size;
        const se = num(r[head.indexOf('SE')]?.text);
        if (se !== undefined) (cur.metrics ??= {})[index === 0 ? 'chineseSE' : 'englishSE'] = se;
        if (index === 0) cur.zh = score;
        else cur.en = score;
        byKey.set(k, cur);
      }
    });
    const rows: LeaderboardRow[] = [];
    for (const e of byKey.values()) {
      if (e.zh === undefined || e.en === undefined) continue;
      // Preserve both displays for slash-separated sizes. The tracks disagree for GLM-4.5-Air.
      const sizes = e.sizes ?? [];
      const metrics: Record<string, number> = { chinese: e.zh, english: e.en, ...e.metrics };
      const single = sizes[0] === sizes[1] ? sizes[0]?.match(/^(\d+(?:\.\d+)?)B$/) : undefined;
      // Do not advertise a model size when it conflicts with the source label.
      const conflicting = e.model === 'Qwen3-1.7B' && single?.[1] === '7';
      if (conflicting) metrics.reportedModelSize = Number(single[1]);
      if (!single) sizes.forEach((raw, j) => {
        const pair = raw.match(/^(\d+(?:\.\d+)?)B(?:\/(\d+(?:\.\d+)?)B)?$/);
        if (!pair) return;
        const track = j === 0 ? 'chinese' : 'english';
        metrics[track + 'ParamsFirst'] = Number(pair[1]);
        if (pair[2]) metrics[track + 'ParamsSecond'] = Number(pair[2]);
      });
      rows.push({
        model: e.model,
        ...(e.setting ? { setting: e.setting } : {}),
        score: r2((e.zh + e.en) / 2),
        ...(single && !conflicting ? { params: Number(single[1]) } : {}),
        metrics,
      });
    }
    return checked(rows, 10);
  },
};

export default board;
