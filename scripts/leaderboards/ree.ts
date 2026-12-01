// REE (TokenWave Research): Scientific Research Entrance Exam for AI agents (100 problems across 23 domains).
// Reads the results table on the makers' project page (mean score 0 to 100, 95% CI, margin over experts, win rates).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text as htmlText } from '../lib/html.ts';

const URL = 'https://tokenwave-ai.github.io/REE/ree/';

const board: Leaderboard = {
  benchmark: 'ree',
  url: 'https://tokenwave-ai.github.io/REE/ree/#results',
  feed: URL,
  terms: 'Published on the public TokenWave-AI/REE GitHub Pages project site.',
  static: 'paper',
  reference: ['Claude Code', 'Codex'],
  stats: {
    marginOverExpert: { name: 'Margin over expert', unit: 'score', better: 'higher', note: 'Mean score difference relative to the expert baseline.' },
    winRate: { name: 'Win rate vs expert', unit: '%', better: 'higher', note: 'Share of problems where the agent outperformed the expert solution.' },
    winRate5: { name: 'Win rate by 5+ points', unit: '%', better: 'higher', note: 'Share of problems beating the expert solution by at least 5 points.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tblMatch = html.match(/<table\b[^>]*>[\s\S]*?<\/table>/i);
    if (!tblMatch) throw new Error('REE: missing results table');
    const trs = [...tblMatch[0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => m[1]);
    const rows: LeaderboardRow[] = [];
    for (const tr of trs.slice(1)) {
      const cells = [...tr.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => htmlText(m[1]));
      if (cells.length < 5) continue;
      const rawAgent = cells[0].trim();
      if (/expert baseline|human/i.test(rawAgent)) continue;
      let model = rawAgent;
      let harness: string | undefined;
      for (const h of ['Claude Code', 'Codex']) {
        if (rawAgent.endsWith(` ${h}`)) {
          model = rawAgent.slice(0, -(h.length + 1)).trim();
          harness = h;
          break;
        }
      }
      const sm = cells[1].match(/([\d.]+)\s*\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]/);
      if (!sm) continue;
      const score = Number(sm[1]);
      const low = Number(sm[2]);
      const high = Number(sm[3]);
      const metrics: Record<string, number> = {};
      const mm = cells[2].match(/([+-−]?\s*[\d.]+)/);
      if (mm) metrics.marginOverExpert = Number(mm[1].replace(/\s+/g, '').replace('−', '-'));
      const wm = cells[3].match(/([\d.]+)/);
      if (wm) metrics.winRate = Number(wm[1]);
      const w5m = cells[4].match(/([\d.]+)/);
      if (w5m) metrics.winRate5 = Number(w5m[1]);

      rows.push({
        model,
        ...(harness ? { harness } : {}),
        score,
        low,
        high,
        trials: 1,
        metrics,
      });
    }
    if (rows.length < 4) throw new Error(`REE: expected at least 4 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
