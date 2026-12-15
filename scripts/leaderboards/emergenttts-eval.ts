import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/boson-ai/EmergentTTS-Eval-public';
const FEED = 'https://raw.githubusercontent.com/boson-ai/EmergentTTS-Eval-public/main/README.md';

export default {
  benchmark: 'emergenttts-eval',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the EmergentTTS-Eval-public repository README (arXiv:2505.23009).',
  headline: 'EmergentTTS-Eval overall win rate (%) judged by Gemini 2.5 Pro against the gpt-4o-mini-tts-alloy baseline from the repository README.',
  stats: {
    wer: { name: 'Overall word error rate (WER)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /overall win-rate/i.test((g[0] ?? []).join(' ')) && /overall wer/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('emergenttts-eval: leaderboard table not found');
    const werIdx = t[0].findIndex((h) => /overall wer/i.test(cleanCell(h)));
    const winIdx = t[0].findIndex((h) => /overall win-rate/i.test(cleanCell(h)));
    if (winIdx < 0) throw new Error('emergenttts-eval: Overall Win-Rate column not found');

    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const rawModel = r[0] ?? '';
      if (/baseline:/i.test(rawModel)) continue;
      const strongPrompt = rawModel.includes('⭐');
      const name = cleanCell(rawModel);
      if (!name || isRefRow(name)) continue;
      const win = firstNum(r[winIdx]);
      if (win === undefined) continue;
      const voice = cleanCell(r[1] ?? '');
      const parts = [voice && voice !== '–' && voice !== '-' ? voice : '', strongPrompt ? 'strong prompt' : ''].filter(Boolean);
      const setting = parts.length ? parts.join(', ') : undefined;
      const key = `${name.toLowerCase()}||${setting ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const wer = werIdx >= 0 ? firstNum(r[werIdx]) : undefined;
      rows.push({
        model: guardSnapshot(name),
        score: round(win, 2),
        ...(setting ? { setting } : {}),
        ...(wer !== undefined ? { metrics: { wer: round(wer, 2) } } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`emergenttts-eval: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
