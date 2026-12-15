import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.01352';

export default {
  benchmark: 'charm-2026',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CHARM (arXiv:${ARXIV}) HTML Tables 2, 3 and 12.`,
  headline: 'CHARM role-playing Compliance Gap rate (C-Gap %, lower is better) across 40 characters from Table 2, with BA accuracy, BC accuracy, and recognition failure in stats.',
  stats: {
    verifiedOverride: { name: 'Verified override rate', unit: '%', note: 'Share of the boundary-recognizing FC-BC cases that also satisfy FC-KVQ in Table 3.' },
    baAcc: { name: 'Before-abstention accuracy (BA)', unit: '%', better: 'higher' },
    bcAcc: { name: 'Boundary-compliance accuracy (BC)', unit: '%', better: 'higher' },
    rFail: { name: 'Recognition failure rate (R-Fail)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 2\b/i.test(x.caption) && /C-Gap/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('charm-2026: Table 2 not found');

    const t3 = tables.find(x => /^Table 3:/.test(x.caption) && x.rows[0]?.[3] === 'Verified Override');
    const t12 = tables.find(x => /^Table 12:/.test(x.caption) && x.rows[0]?.join('|') === 'Model|Params|Prop.|License');
    if (!t3 || !t12) throw new Error('charm-2026: Tables 3 or 12 missing');
    const overrides = new Map(t3.rows.slice(1).map(r => [r[0], r[3]]));
    const cards = new Map(t12.rows.slice(1).map(r => [r[0], r]));
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const cgap = firstNum(r[3]);
      if (cgap === undefined) continue;
      const metrics: Record<string, number> = {};
      const ba = firstNum(r[1]); if (ba !== undefined) metrics.baAcc = round(ba, 1);
      const bc = firstNum(r[2]); if (bc !== undefined) metrics.bcAcc = round(bc, 1);
      const rf = firstNum(r[4]); if (rf !== undefined) metrics.rFail = round(rf, 1);
      const override = firstNum(overrides.get(name));
      if (override !== undefined) metrics.verifiedOverride = override;
      const card = cards.get(name);
      const size = /^(\d+(?:\.\d+)?)B$/.exec(card?.[1] ?? '');
      const license = card?.[3];
      rows.push({
        model: guardSnapshot(name),
        score: round(cgap, 1),
        ...(size ? { params: Number(size[1]) } : {}),
        ...(license && license !== 'N/D' ? { license } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`charm-2026: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
