import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://voxparadox.github.io';

function cleanModel(raw: string): string {
  const s = raw.replace(/\s*\(Ours\)/gi, '').trim();
  // Keep fine-tuned PCLM / DPO checkpoints distinct from stock base models
  if (/\+\s*PCLM/i.test(s)) {
    return s.replace(/\s*\+\s*/g, '-').replace(/\s+/g, '-');
  }
  return guardUndated(s);
}

export default {
  benchmark: 'voxparadox',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper leaderboard table published on the official VoxParadox project website (voxparadox.github.io).',
  headline: 'Average acoustic ground-truth accuracy (%) on VoxParadox adversarial speech examples from the official project website, with adversarial label follow rate in stats.',
  aliases: {
    'MiMo-Audio': 'mimo-audio-7b-instruct',
    'Kimi-Audio': 'kimi-audio-7b-instruct',
    'Qwen2-Audio': 'qwen2-audio-7b-instruct',
    'Qwen3-Omni': 'qwen3-omni-30b-a3b',
    'Qwen2.5-Omni': 'qwen2-5-omni-7b',
  },
  stats: {
    advLabelRate: { name: 'Adversarial transcript follow rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = parseHtmlTables(html).find(
      (t) => /Avg\.\s*VoxParadox/i.test(t[0]?.[2] ?? ''),
    );
    if (!tbl) throw new Error('voxparadox: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[1] ?? '').trim();
      const score = num(r[2]);
      if (!raw || score === undefined) continue;
      const adv = num(r[3]);
      rows.push({
        model: cleanModel(raw),
        score,
        ...(adv !== undefined ? { metrics: { advLabelRate: adv } } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`voxparadox: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
