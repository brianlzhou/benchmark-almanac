// Fundus-MMBench evaluates multimodal models on retinal structure identification, disease classification, and severity grading across 31 ophthalmology tasks.
// Table 1 of the benchmark-introducing paper publishes Fundus-MMBench accuracy (%) for 14 specialist, generalist, and fine-tuned models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2507.17539';

const cleanModel = (raw: string, params: string): string => {
  const ft = raw.includes('*');
  let base = raw.replace(/\[[^\]]*\]/g, '').replace(/[*†‡]/g, '').replace(/\s+/g, ' ').trim();
  if (/^GPT-4o$/i.test(base)) base = 'GPT-4o (snapshot unspecified)';
  else if (/^Gemini-2\.0-pro$/i.test(base)) base = 'Gemini 2.0 Pro (snapshot unspecified)';
  else if (/^LLaVA-v1\.5$/i.test(base) && params === '7B') base = ft ? 'LLaVA-1.5-7B-FundusGen' : 'LLaVA-v1.5-7B';
  else if (/^Qwen2-VL$/i.test(base) && params === '7B') base = ft ? 'Qwen2-VL-7B-Instruct-FundusGen' : 'Qwen2-VL-7B';
  else if (/^Qwen2\.5-VL$/i.test(base) && params === '7B') base = ft ? 'Qwen2.5-VL-7B-FundusGen' : 'Qwen2.5-VL-7B';
  else if (/^InternVL2\.5$/i.test(base) && params === '8B') base = ft ? 'InternVL2.5-8B-FundusGen' : 'InternVL2.5-8B';
  else if (ft) base = base + '-FundusGen';
  return base;
};

const board: Leaderboard = {
  benchmark: 'fundus-mmbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2507.17539',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2507.17539 with robots.txt allowing HTML access.',
  headline: 'Overall Fundus-MMBench accuracy (%) across 31 retinal VQA tasks (Table 1).',
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const t = tables.find((tbl) => tbl[0]?.includes('Fundus-MMBench') && tbl[0]?.includes('Model'));
    if (!t) throw new Error('Fundus-MMBench Table 1 not found');

    const col = t[0].indexOf('Fundus-MMBench');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const rawModel = (r[1] ?? '').trim();
      const params = (r[2] ?? '').trim();
      const cell = (r[col] ?? '').replace(/\([^)]*\)/g, '').trim();
      const score = num(cell);
      if (!rawModel || score === undefined) continue;
      rows.push({ model: cleanModel(rawModel, params), score });
    }
    return checked(rows);
  },
};

export default board;
