// FOLIO: Natural Language Reasoning with First-Order Logic (arXiv:2209.00840).
// Reads Table 4 (test-set accuracy across fine-tuned and prompted models) from arXiv HTML via paperHtml.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2209.00840';

function parseParams(s: string): number | undefined {
  const m = s.trim().match(/^(\d+(?:\.\d+)?)\s*([BM])$/i);
  if (!m) return undefined;
  const v = Number(m[1]);
  return m[2].toUpperCase() === 'M' ? Math.round((v / 1000) * 1000) / 1000 : v;
}

const board: Leaderboard = {
  benchmark: 'folio',
  static: 'paper',
  url: 'https://arxiv.org/abs/2209.00840',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Accuracy (%) on the FOLIO first-order logic test set (Table 4).',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig = figs.find((f) => /Logical reasoning results of fully supervised/i.test(f));
    if (!fig) throw new Error('FOLIO Table 4 missing');

    const rows: LeaderboardRow[] = [];
    let currentSetting = '';
    for (const tr of fig.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => text(c[1]));
      if (!cells.length) continue;
      if (cells.length === 1 || (cells.length >= 2 && !cells[1] && !cells[2])) {
        const hdr = cells[0].trim();
        if (/Fully supervised|0-shot|8-shot|LR-specific/i.test(hdr)) currentSetting = hdr;
        continue;
      }
      if (cells.length < 3 || /^Model$/i.test(cells[0])) continue;
      const raw = cells[0].replace(/\(\s*202\d[a-z]?\s*\)/g, '').replace(/\s+/g, ' ').trim();
      if (/baseline|random probability/i.test(raw)) continue;
      const acc = num(cells[2]);
      if (!raw || acc === undefined) continue;
      let model = raw.replace(/^LLama-/i, 'LLaMA-');
      if (/^GPT-3\.5-Turbo$/i.test(model)) model = `${model} (snapshot unspecified)`;
      let setting = currentSetting || undefined;
      const dashParts = model.match(/^(.+?)\s*-\s*(CoT(?: with SC)?|ToT)$/i);
      if (dashParts) {
        model = dashParts[1].trim();
        setting = setting ? `${setting}, ${dashParts[2]}` : dashParts[2];
      } else if (/^GPT-4\s+ToT$/i.test(model)) {
        model = 'GPT-4';
        setting = setting ? `${setting}, ToT` : 'ToT';
      }
      rows.push({
        model,
        score: acc,
        params: parseParams(cells[1]),
        setting,
      });
    }
    if (rows.length < 15) throw new Error(`FOLIO expected at least 15 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
