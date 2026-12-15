import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2611.31578';
const pct = (v: number) => Math.round(v * 1000) / 10;

export default {
  benchmark: 'pazabench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 8 of arXiv:2611.31578 (PazaBench, 2026).',
  headline: 'Median character error rate (CER, %, lower is better) across 39 African languages for all 52 ASR models from Table 8 of arXiv:2611.31578, with median WER and inference speed (RTFx) in stats.',
  aliases: {
    'Phi-4-MM': 'phi-4-multimodal',
    'Qwen2-Audio-7B-Instruct': 'qwen2-audio-7b-instruct',
    'whisper-large-v3-turbo': 'whisper-large-v3-turbo',
    'whisper-large-v3': 'whisper-large-v3',
  },
  stats: {
    wer: { name: 'Median word error rate (WER)', unit: '%', better: 'lower' },
    rtfx: { name: 'Inference speed (RTFx)', unit: 'speedup', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 50 && /^Model$/i.test(g[0]?.[0] ?? '') && /^CER$/i.test(g[0]?.[3] ?? '') && /^RTFx$/i.test(g[0]?.[5] ?? ''),
    );
    if (!t) throw new Error('pazabench: Table 8 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!model || /Multilingual models|English-only models/i.test(model)) continue;
      const cer = num(r[3]);
      if (cer === undefined) continue;
      const metrics: Record<string, number> = {};
      const wer = num(r[4]); if (wer !== undefined) metrics.wer = pct(wer);
      const rtfx = num(r[5]); if (rtfx !== undefined) metrics.rtfx = rtfx;
      rows.push({ model, score: pct(cer), metrics });
    }
    if (rows.length < 50) throw new Error(`pazabench: expected >=50 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
