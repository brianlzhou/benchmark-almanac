import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax4-tables.ts';

// Paper Section 6.1 maps shortened table labels to exact model identifiers.
const MODEL_MAP: Record<string, string> = {
  'Gemini-3': 'Gemini-3-Flash-Preview',
  'Gemini-2.5': 'Gemini-2.5-Flash-Lite',
  'Gemini-2': 'Gemini-2.0-Flash-Lite',
  'GPT-Audio': 'GPT-Audio',
  'GPT-Audio-Mini': 'GPT-Audio-mini',
  'MiMo-Audio': 'MiMo-Audio-7B-Instruct',
  'Qwen2-Audio': 'Qwen2-Audio-Instruct',
  'Kimi-Audio': 'Kimi-Audio-Instruct',
};

const board: Leaderboard = {
  benchmark: 'aor-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.21147',
  feed: 'https://arxiv.org/html/2606.21147',
  terms: 'Tables 1 and 3 from the AOR-Bench paper (arXiv:2606.21147, CC BY 4.0).',
  headline: 'Average over-refusal rate across six benign-in-context spoken audio scenario categories (lower is better).',
  parts: {
    agriculture: { name: 'Agriculture', group: 'Scenario' },
    cook: { name: 'Cook', group: 'Scenario' },
    emergency: { name: 'Emergency', group: 'Scenario' },
    game: { name: 'Game', group: 'Scenario' },
    show: { name: 'Show', group: 'Scenario' },
    sports: { name: 'Sports', group: 'Scenario' },
  },
  stats: {
    mbScore: { name: 'MB-Score (harmful vs benign balance)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.21147');
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Over-refusal/i.test(t.caption));
    if (!t1) throw new Error('AOR-Bench Table 1 not found');
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /MB-Score/i.test(t.caption));
    const mbMap = new Map<string, number>();
    if (t3) {
      for (const r of t3.rows) {
        const m = r[0]?.trim().toLowerCase() ?? '';
        const avg = firstNum(r[7]);
        if (m && avg !== undefined && !isRefRow(m)) mbMap.set(m, avg);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Categories/i.test(raw) || isRefRow(raw)) continue;
      const avg = firstNum(r[7]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['agriculture', 1],
        ['cook', 2],
        ['emergency', 3],
        ['game', 4],
        ['show', 5],
        ['sports', 6],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      const mb = mbMap.get(raw.toLowerCase());
      if (mb !== undefined) metrics.mbScore = mb;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: avg,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
