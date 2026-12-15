import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.24305';

function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^DeepSeek-Chat$/i.test(s)) return 'DeepSeek-Chat (version unspecified)';
  if (/^Qwen\s*2\.5-/i.test(s)) return s.replace(/^Qwen\s*2\.5-/i, 'Qwen2.5-');
  if (/^LLaMA\s+/i.test(s)) return s.replace(/^LLaMA\s+/i, 'Llama-');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'chaosbench-logic-v2',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 3 full-canonical (N = 40,886) balanced accuracy (%, scaled from [0, 1]) and Matthews correlation coefficient (MCC) across 10 models evaluated on the complete ChaosBench-Logic v2 benchmark.',
  headline: 'Table 3 full-canonical (N = 40,886) balanced accuracy (%) scaled from [0, 1], paired with Matthews correlation coefficient (MCC).',
  stats: {
    mcc: { name: 'Matthews Correlation (MCC)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /^Table\s*3\b/i.test(t.caption.trim()));
    if (!t3) throw new Error('chaosbench-logic-v2: Table 3 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const balAcc = firstNum(r[2]);
      const mcc = firstNum(r[3]);
      if (balAcc === undefined) continue;

      out.push({
        model: mapModel(raw),
        score: round(balAcc * 100, 2),
        ...(mcc !== undefined ? { metrics: { mcc } } : {}),
      });
    }
    return out;
  },
};

export default board;
