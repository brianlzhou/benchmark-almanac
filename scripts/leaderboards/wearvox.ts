import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.02391';

function normalizeModel(raw: string): { model: string; models?: string[] } {
  if (/^GPT-5 w\/ Whisper$/i.test(raw)) {
    return { model: 'GPT-5 + Whisper', models: ['GPT-5', 'Whisper'] };
  }
  if (/^Gemma 3n$/i.test(raw)) return { model: 'Gemma 3n (variant unspecified)' };
  if (/^Qwen2\.5-Omni$/i.test(raw)) return { model: 'Qwen2.5-Omni (size unspecified)' };
  if (/^GPT-4o Audio$/i.test(raw)) return { model: 'GPT-4o Audio (snapshot unspecified)' };
  return { model: guardSnapshot(raw) };
}

export default {
  benchmark: 'wearvox',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from WearVox (arXiv:${ARXIV}) HTML Tables 2 and 4, licensed under CC BY-NC-SA 4.0.`,
  headline: 'WearVox turn-based micro-average accuracy (%) across Search Grounded QA, Closed-Book QA, Tool Calling, and Side-Talk Rejection from Tables 2 and 4, with per-task accuracy and session-based Speech Translation in parts.',
  parts: {
    searchQa: { name: 'Search Grounded QA', group: 'Turn-Based Task' },
    closedbookQa: { name: 'Closed-Book QA', group: 'Turn-Based Task' },
    toolCalling: { name: 'Tool Calling', group: 'Turn-Based Task' },
    sideTalkRejection: { name: 'Side-Talk Rejection', group: 'Turn-Based Task' },
    speechTranslation: { name: 'Speech Translation', group: 'Session Task', note: 'Open models truncate audio at 30s and GPT-5 + Whisper uses ground-truth diarization.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table 2\b/i.test(t.caption) && /turn-based tasks/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4\b/i.test(t.caption) && /Wearllama/i.test(t.caption));
    if (!t2) throw new Error('wearvox: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const tbl of [t2, ...(t4 ? [t4] : [])]) {
      for (const r of tbl.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const avg = firstNum(r[5]);
        if (avg === undefined) continue;
        const metrics: Record<string, number> = {};
        const sq = firstNum(r[1]); if (sq !== undefined) metrics.searchQa = round(sq, 1);
        const cq = firstNum(r[2]); if (cq !== undefined) metrics.closedbookQa = round(cq, 1);
        const tc = firstNum(r[3]); if (tc !== undefined) metrics.toolCalling = round(tc, 1);
        const st = firstNum(r[4]); if (st !== undefined) metrics.sideTalkRejection = round(st, 1);
        const tr = firstNum(r[6]); if (tr !== undefined) metrics.speechTranslation = round(tr, 1);
        const info = normalizeModel(raw);
        rows.push({
          model: info.model,
          ...(info.models ? { models: info.models } : {}),
          score: round(avg, 1),
          metrics,
        });
      }
    }
    if (rows.length < 7) throw new Error(`wearvox: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
