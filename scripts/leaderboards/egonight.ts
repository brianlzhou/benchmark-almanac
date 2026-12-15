import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.06218';

const MODEL_MAP: Record<string, string> = {
  'Qwen2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen2.5-VL-3B': 'Qwen2.5-VL-3B-Instruct',
};

export default {
  benchmark: 'egonight',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EgoNight (arXiv:${ARXIV}) HTML Table 1, licensed under CC BY-NC-ND 4.0.`,
  headline: 'Overall nighttime egocentric OpenQA accuracy (%) on EgoNight-VQA from Table 1, with Synthetic, Sofia, and Oxford difficulty split accuracies in parts.',
  parts: {
    synEasy: { name: 'Synthetic Easy', group: 'EgoNight-Synthetic' },
    synMedium: { name: 'Synthetic Medium', group: 'EgoNight-Synthetic' },
    synHard: { name: 'Synthetic Hard', group: 'EgoNight-Synthetic' },
    sofiaEasy: { name: 'Sofia Easy', group: 'EgoNight-Sofia' },
    sofiaMedium: { name: 'Sofia Medium', group: 'EgoNight-Sofia' },
    sofiaHard: { name: 'Sofia Hard', group: 'EgoNight-Sofia' },
    oxfordEasy: { name: 'Oxford Easy', group: 'EgoNight-Oxford' },
    oxfordMedium: { name: 'Oxford Medium', group: 'EgoNight-Oxford' },
    oxfordHard: { name: 'Oxford Hard', group: 'EgoNight-Oxford' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1:/i.test(x.caption) && /EgoNight-VQA/i.test(x.caption));
    if (!t) throw new Error('egonight: Table 1 not found');

    const keys = [
      'synEasy', 'synMedium', 'synHard',
      'sofiaEasy', 'sofiaMedium', 'sofiaHard',
      'oxfordEasy', 'oxfordMedium', 'oxfordHard',
    ];
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (/^Open-source MLLMs$/i.test(raw)) {
        open = true;
        continue;
      }
      if (/^Closed-Source MLLMs$/i.test(raw)) {
        open = false;
        continue;
      }
      if (/^Egocentric MLLMs$/i.test(raw)) {
        open = undefined;
        continue;
      }
      if (!raw || isRefRow(raw) || /^(?:Closed-Source|Open-source|Egocentric)/i.test(raw)) continue;
      const avg = firstNum(r[10]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[keys[i]] = round(v, 2);
      }
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw), ...(open !== undefined ? { open } : {}),
        score: round(avg, 2),
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`egonight: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
