// HA-VLN evaluates vision-and-language navigation agents in continuous environments populated with moving humans.
// Reads Table 1 (HA-VLN-CE) from the arXiv HTML paper, reporting Test Success Rate (0 to 1, higher is better) per training setting.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2503.14229';

const board: Leaderboard = {
  benchmark: 'ha-vln-v1',
  url: 'https://arxiv.org/abs/2503.14229',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Test split Success Rate (SR, 0 to 1, higher is better) on HA-VLN-CE from Table 1, separated by zero-shot and retrained settings with Val Seen/Unseen SR in parts and Test NE, TCR, and CR in stats.',
  parts: {
    valSeenSr: 'Validation Seen SR',
    valUnseenSr: 'Validation Unseen SR',
    testSr: 'Test SR',
  },
  stats: {
    testNe: { name: 'Test Navigation Error (m)', unit: 'score', better: 'lower' },
    testTcr: { name: 'Test Total Collision Rate', unit: 'score', better: 'lower' },
    testCr: { name: 'Test Collision Rate', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Agent' && t[0]?.includes('Validation Seen') && t[0]?.includes('Test') && t[1]?.includes('Retrained'),
    );
    if (!table) throw new Error('HA-VLN Table 1 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(3)) {
      const model = (r[0] ?? '').replace(/\s*\([^)]*\d{4}[^)]*\)/g, '').replace(/[∗*]+/g, '').replace(/\s+/g, ' ').trim();
      if (!model) continue;
      // Retrained: ValSeen SR=4, ValUnseen SR=12, Test NE=17, TCR=18, CR=19, SR=20
      const retTestSr = num(r[20]);
      if (retTestSr !== undefined) {
        const metrics: Record<string, number> = { testSr: retTestSr };
        const vs = num(r[4]); if (vs !== undefined) metrics.valSeenSr = vs;
        const vu = num(r[12]); if (vu !== undefined) metrics.valUnseenSr = vu;
        const ne = num(r[17]); if (ne !== undefined) metrics.testNe = ne;
        const tcr = num(r[18]); if (tcr !== undefined) metrics.testTcr = tcr;
        const cr = num(r[19]); if (cr !== undefined) metrics.testCr = cr;
        rows.push({ model, setting: 'retrained', score: retTestSr, metrics });
      }
      // Zero-shot: ValSeen SR=8, ValUnseen SR=16, Test NE=21, TCR=22, CR=23, SR=24
      const zsTestSr = num(r[24]);
      if (zsTestSr !== undefined) {
        const metrics: Record<string, number> = { testSr: zsTestSr };
        const vs = num(r[8]); if (vs !== undefined) metrics.valSeenSr = vs;
        const vu = num(r[16]); if (vu !== undefined) metrics.valUnseenSr = vu;
        const ne = num(r[21]); if (ne !== undefined) metrics.testNe = ne;
        const tcr = num(r[22]); if (tcr !== undefined) metrics.testTcr = tcr;
        const cr = num(r[23]); if (cr !== undefined) metrics.testCr = cr;
        rows.push({ model, setting: 'zero-shot', score: zsTestSr, metrics });
      }
    }
    return checked(rows, 14);
  },
};

export default board;
