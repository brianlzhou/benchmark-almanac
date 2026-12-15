// CVTG-2K: complex visual text generation benchmark (2,000 prompts) from the TextCrafter paper (arXiv:2503.23461).
// Parses Table 11: Word Accuracy (0–1) as headline, with NED, CLIPScore, VQAScore, and Aesthetics in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://arxiv.org/abs/2503.23461';
const FEED = 'https://arxiv.org/html/2503.23461';

const board: Leaderboard = {
  benchmark: 'cvtg-2k',
  static: 'paper',
  url: PAGE,
  feed: `${FEED} (Table 11)`,
  headline: 'Word Accuracy (0–1)',
  terms: 'Published in the TextCrafter paper on arXiv (2503.23461); paper license and citation terms apply.',
  aliases: {
    'SD3.5 Large': 'stable-diffusion-3-5-large',
  },
  stats: {
    ned: { name: 'Normalized Edit Distance (NED)', unit: 'score', better: 'higher' },
    clipScore: { name: 'CLIPScore', unit: 'score', better: 'higher' },
    vqaScore: { name: 'VQAScore', unit: 'score', better: 'higher' },
    aesthetics: { name: 'Aesthetics score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const t = tables(html).find(
      (tbl) =>
        tbl[0]?.[0]?.text === 'Model' &&
        tbl[0]?.some((c) => /Word Accuracy/i.test(c.text)) &&
        tbl[0]?.some((c) => /CLIPScore/i.test(c.text)) &&
        tbl[0]?.some((c) => /Aesthetics/i.test(c.text)),
    );
    if (!t) throw new Error('CVTG-2K Table 11 not found in arXiv:2503.23461');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 6) continue;
      // Preserve effort/tier brackets like "[High]" while stripping trailing citation brackets like "[OpenAI 2025] *".
      const raw = r[0].text.replace(/\s*\*+\s*$/, '').trim();
      const model = raw.replace(/\s*\[[^\]]*\d{4}[^\]]*\]\s*$/, '').trim();
      const settingMatch = model.match(/\s*\[(High|Medium|Low)\]\s*$/i);
      const cleanModel = settingMatch ? model.replace(/\s*\[(High|Medium|Low)\]\s*$/i, '').trim() : model;
      const score = num(r[1]?.text);
      if (!cleanModel || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const ned = num(r[2]?.text);
      const clipScore = num(r[3]?.text);
      const vqaScore = num(r[4]?.text);
      const aesthetics = num(r[5]?.text);
      if (ned !== undefined) metrics.ned = ned;
      if (clipScore !== undefined) metrics.clipScore = clipScore;
      if (vqaScore !== undefined) metrics.vqaScore = vqaScore;
      if (aesthetics !== undefined) metrics.aesthetics = aesthetics;
      rows.push({
        model: cleanModel,
        score,
        setting: settingMatch ? settingMatch[1].toLowerCase() : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checked(rows, 14);
  },
};

export default board;
