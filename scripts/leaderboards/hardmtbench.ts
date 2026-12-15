import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.28315';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  const isNoThink = /\bnothink$/i.test(s);
  let base = s.replace(/\s+nothink$/i, '').trim();
  base = base.replace(/^Gemma4-/i, 'Gemma 4 ');
  return {
    model: guardSnapshot(base),
    ...(isNoThink ? { setting: 'no-thinking' } : {}),
  };
}

const board: Leaderboard = {
  benchmark: 'hardmtbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 3 bidirectional Chinese-English translation quality scores (GEMBA-DA % and xCOMET-XXL %) across 20,000 HardMTBench directional test items.',
  headline: 'Unweighted mean of Table 3 HardMT zh-en and en-zh GEMBA-DA scores (%).',
  parts: {
    zhEn: { name: 'HardMT zh-en (GEMBA-DA)', unit: '%', better: 'higher' },
    enZh: { name: 'HardMT en-zh (GEMBA-DA)', unit: '%', better: 'higher' },
  },
  stats: {
    xcometZhEn: { name: 'xCOMET-XXL zh-en', unit: '%', better: 'higher' },
    xcometEnZh: { name: 'xCOMET-XXL en-zh', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /^Table\s*3\b/i.test(t.caption.trim()));
    if (!t3) throw new Error('hardmtbench: Table 3 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:Std\.?\s*dev\.?|Range)$/i.test(raw)) continue;
      const zhEn = firstNum(r[7]);
      const enZh = firstNum(r[9]);
      if (zhEn === undefined || enZh === undefined) continue;

      const { model, setting } = mapModel(raw);
      const score = round((zhEn + enZh) / 2, 2);
      const metrics: Record<string, number> = { zhEn, enZh };
      const xZhEn = firstNum(r[8]);
      const xEnZh = firstNum(r[10]);
      if (xZhEn !== undefined) metrics.xcometZhEn = xZhEn;
      if (xEnZh !== undefined) metrics.xcometEnZh = xEnZh;

      out.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        metrics,
      });
    }
    return out;
  },
};

export default board;
