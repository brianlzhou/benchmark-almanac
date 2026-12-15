import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseAllHtmlTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.26535';

export default {
  benchmark: 'crisp-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CRISP-Bench (arXiv:${ARXIV}) HTML Tables 1 and 2, licensed under CC BY 4.0.`,
  headline:
    'Spatial QA accuracy (%) on CRISP-Bench from Table 1, with 3D Scene Graph Construction (SGC, metric estimation, relational grounding) and perception-reasoning consistency in parts and blind-test scores from Table 2 in stats.',
  parts: {
    sgc: { name: 'Scene Graph Construction (SGC)', group: 'Diagnostic' },
    sEst: { name: 'Metric Estimation (S_est)', group: 'Diagnostic' },
    sRel: { name: 'Relational Grounding (S_rel)', group: 'Diagnostic' },
    consistency: { name: 'Perception-Reasoning Consistency', group: 'Diagnostic' },
  },
  stats: {
    blindQa: { name: 'Blind Test QA Accuracy', unit: '%', better: 'lower' },
    blindSgc: { name: 'Blind Test SGC Score', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);

    const t1 = tables.find(
      (t) =>
        t.rows.length >= 12 &&
        /^Model$/i.test(t.rows[0]?.[0] ?? '') &&
        /^QA$/i.test(t.rows[0]?.[1] ?? '') &&
        t.rows[0]?.length >= 6,
    );
    if (!t1) throw new Error('crisp-bench: Table 1 not found');

    const t2 = tables.find(
      (t) =>
        t.rows.length >= 10 &&
        /^Model$/i.test(t.rows[0]?.[0] ?? '') &&
        /^QA$/i.test(t.rows[0]?.[1] ?? '') &&
        /^SGC$/i.test(t.rows[0]?.[2] ?? ''),
    );

    const blindMap = new Map<string, { qa?: number; sgc?: number }>();
    if (t2) {
      for (const r of t2.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        blindMap.set(raw, { qa: firstNum(r[1]), sgc: firstNum(r[2]) });
      }
    }

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t1.rows.slice(1)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-source Models$/i.test(heading)) open = true;
        else if (/^Proprietary Models$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Specialized Baselines/i.test(raw)) continue;
      const qa = firstNum(r[1]);
      const sEst = firstNum(r[2]);
      const sRel = firstNum(r[3]);
      const sgc = firstNum(r[4]);
      const con = firstNum(r[5]);
      if (qa === undefined) continue;

      const model = guardSnapshot(raw);
      const metrics: Record<string, number> = {};
      if (sgc !== undefined) metrics.sgc = round(sgc, 2);
      if (sEst !== undefined) metrics.sEst = round(sEst, 2);
      if (sRel !== undefined) metrics.sRel = round(sRel, 2);
      if (con !== undefined) metrics.consistency = round(con, 2);
      const b = blindMap.get(raw);
      if (b?.qa !== undefined) metrics.blindQa = round(b.qa, 2);
      if (b?.sgc !== undefined) metrics.blindSgc = round(b.sgc, 2);

      rows.push({
        ...(open !== undefined ? { open } : {}),
        model,
        score: round(qa, 2),
        metrics,
      });
    }

    if (rows.length < 13) throw new Error(`crisp-bench: expected >=13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
