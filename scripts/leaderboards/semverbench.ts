import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

// Exact identifiers from Section III-F: claude-opus-4-6, claude-sonnet-4-6, gpt-5.1, gpt-4o, gpt-4.1, gemini-2.5-pro
const CHECKPOINTS: Record<string, string> = {
  'Claude-Opus': 'Claude Opus 4.6',
  'Claude-Sonnet': 'Claude Sonnet 4.6',
};

const board: Leaderboard = {
  benchmark: 'semverbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.11180',
  feed: 'https://arxiv.org/html/2609.11180',
  terms: 'Tables I and IV from the SemVerBench paper (arXiv:2609.11180, CC BY 4.0).',
  headline: 'Overall 3-run mean semantic version resolution accuracy across 240 oracle-verified items covering npm, PEP 440, and Cargo.',
  parts: {
    ownLlm: { name: 'Own LLM family', group: 'Item source', unit: '%', note: 'Three-run pooled accuracy on items from the same vendor family.' },
    otherLlm: { name: 'Other LLM families', group: 'Item source', unit: '%', note: 'Three-run pooled accuracy on other families’ items, excluding official suites.' },
    officialSuite: { name: 'Official test suites', group: 'Item source', unit: '%', note: 'Three-run pooled accuracy on official test-suite items.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.11180');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /TABLE\s+I\b/i.test(t.caption) && /Overall accuracy/i.test(t.caption));
    if (!tbl) throw new Error('SemVerBench Table I not found');
    const sources = tables.find((t) => /^TABLE IV:/.test(t.caption)
      && t.rows[0]?.join('|') === 'Model|own-LLM|other-LLM|official-suite');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const acc = firstNum(r[1]);
      if (acc === undefined) continue;
      const ci = (r[2] ?? '').match(/\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]/);
      const name = CHECKPOINTS[raw] ?? raw;
      const source = sources?.rows.find((v) => v[0] === raw);
      const metrics: Record<string, number> = {};
      if (source) {
        ['ownLlm', 'otherLlm', 'officialSuite'].forEach((key, i) => {
          const value = firstNum(source[i + 1]);
          if (value !== undefined) metrics[key] = value;
        });
      }
      rows.push({
        metrics,
        model: guardSnapshot(name),
        score: acc,
        trials: 3,
        ...(ci ? { low: Number(ci[1]), high: Number(ci[2]) } : {}),
      });
    }
    return rows;
  },
};

export default board;
