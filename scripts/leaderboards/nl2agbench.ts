import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Sonnet\s+4\.6$/i.test(s)) return 'Claude Sonnet 4.6';
  if (/^gpt-4o:8B$/i.test(s)) return 'GPT-4o-mini (snapshot unspecified)';
  if (/^qwen3:235B$/i.test(s)) return 'Qwen3-235B-A22B';
  if (/^Llama3\.1:70B$/i.test(s)) return 'Llama-3.1-70B-Instruct';
  if (/^Llama3\.2:3B$/i.test(s)) return 'Llama-3.2-3B-Instruct';
  if (/^Mistral:7B$/i.test(s)) return 'Mistral-7B (version unspecified)';
  if (/^nemotron-3-nano:4B$/i.test(s)) return 'Nemotron-3-Nano-4B';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'nl2agbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.28481',
  feed: 'https://arxiv.org/html/2608.28481',
  terms: 'Table I from the NL2AGBench paper (arXiv:2608.28481, CC BY 4.0).',
  headline: 'Zero-shot executable AlphaGeometry auto-formalization accuracy across closed-source and open-source models.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.28481');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /TABLE\s+I\b/i.test(t.caption) && /Model Performance/i.test(t.caption));
    if (!tbl) throw new Error('NL2AGBench Table I not found');
    const group = tbl.rows.find((r) => r[0] === 'Closed Source' && r[2] === 'Open Source');
    if (!group) throw new Error('NL2AGBench: missing source groups');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      for (const [mc, sc] of [[0, 1], [2, 3]] as const) {
        const raw = r[mc]?.trim() ?? '';
        if (!raw || /^(?:Model|Closed Source|Open Source)$/i.test(raw) || isRefRow(raw)) continue;
        const score = firstNum(r[sc]);
        if (score === undefined) continue;
        rows.push({
          model: normalizeModel(raw),
          open: group[mc] === 'Open Source',
          score,
        });
      }
    }
    return rows;
  },
};

export default board;
