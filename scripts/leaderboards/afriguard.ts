import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2610.26474';

export default {
  benchmark: 'afriguard',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AfriGuard (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline:
    'Unweighted mean LLM-judge response score (%) across Safety and Risk, Cultural, and Linguistic criteria on native African-language prompts from Table 2, matching the paper headline average, with all native and English criteria plus English mean in parts.',
  parts: {
    safetyNat: { name: 'Safety and Risk (Native)', group: 'Native' },
    culturalNat: { name: 'Cultural (Native)', group: 'Native' },
    linguisticNat: { name: 'Linguistic (Native)', group: 'Native' },
    safetyEng: { name: 'Safety and Risk (English)', group: 'English' },
    culturalEng: { name: 'Cultural (English)', group: 'English' },
    linguisticEng: { name: 'Linguistic (English)', group: 'English' },
    engAvg: { name: 'English Mean', group: 'English' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /LLM-judge evaluation/i.test(x.caption),
    );
    if (!t2) throw new Error('afriguard: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const safetyNat = firstNum(r[1]);
      const safetyEng = firstNum(r[2]);
      const culturalNat = firstNum(r[3]);
      const culturalEng = firstNum(r[4]);
      const linguisticNat = firstNum(r[5]);
      const linguisticEng = firstNum(r[6]);
      if (
        safetyNat === undefined ||
        safetyEng === undefined ||
        culturalNat === undefined ||
        culturalEng === undefined ||
        linguisticNat === undefined ||
        linguisticEng === undefined
      ) {
        continue;
      }

      const model = guardSnapshot(raw, { postAug2026: true });
      const score = round((safetyNat + culturalNat + linguisticNat) / 3, 2);
      const engAvg = round((safetyEng + culturalEng + linguisticEng) / 3, 2);

      rows.push({
        model,
        score,
        metrics: {
          safetyNat: round(safetyNat, 2),
          culturalNat: round(culturalNat, 2),
          linguisticNat: round(linguisticNat, 2),
          safetyEng: round(safetyEng, 2),
          culturalEng: round(culturalEng, 2),
          linguisticEng: round(linguisticEng, 2),
          engAvg,
        },
      });
    }

    if (rows.length < 10) throw new Error(`afriguard: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
