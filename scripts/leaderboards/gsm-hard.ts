// GSM-Hard (introduced in PAL: Program-aided Language Models, ICML 2023, arXiv:2211.10435).
// Reads GSM-Hard solve rates (%) from Table 1 and three-run standard deviations from Table 7 via paperHtml.
// Table 7 caption: "Standard deviations for three runs for the math reasoning datasets."
// Verbatim three-run standard deviations are stored in `metrics.std` with `trials: 3`.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2211.10435';

const board: Leaderboard = {
  benchmark: 'gsm-hard',
  static: 'paper',
  url: 'https://arxiv.org/abs/2211.10435',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Problem solve rate (%) on 1,319 GSM-Hard arithmetic word problems (Table 1).',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig1 = figs.find((f) => /Problem solve rate \(%\) on mathematical reasoning/i.test(text(f)));
    if (!fig1) throw new Error('GSM-Hard Table 1 missing');

    // Optional Table 7 three-run standard deviations for CoT and PaL on gsm-hard
    let cotStd: number | undefined;
    let palStd: number | undefined;
    const fig7 = figs.find((f) => /Standard deviations for three runs/i.test(text(f)));
    if (fig7) {
      for (const tr of fig7.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
        const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
        if (c.length >= 5 && /^gsm-hard$/i.test(c[0].trim())) {
          cotStd = num(c[2]);
          palStd = num(c[4]);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const tr of fig1.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length < 3 || /gsm-hard/i.test(c[2])) continue;
      const score = num(c[2]);
      if (score === undefined) continue;
      const label = c[0].replace(/\{\}_\{[^}]+\}/g, '').replace(/\s+/g, ' ').trim();
      let setting: string;
      let std: number | undefined;
      if (/^Direct/i.test(label)) {
        setting = 'Direct prompting';
      } else if (/^CoT/i.test(label)) {
        setting = 'Chain-of-thought prompting';
        std = cotStd;
      } else {
        setting = 'PAL (Python interpreter)';
        std = palStd;
      }
      rows.push({
        model: 'code-davinci-002',
        score,
        setting,
        trials: std !== undefined ? 3 : undefined,
        metrics: std !== undefined ? { std } : undefined,
      });
    }
    if (rows.length < 3) throw new Error(`GSM-Hard expected 3 Codex rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
