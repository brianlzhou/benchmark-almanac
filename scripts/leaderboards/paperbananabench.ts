import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.23265';

const NANO_PRO = 'Gemini 3 Pro Image Preview (nano-banana-pro)';

export default {
  benchmark: 'paperbananabench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PaperBananaBench (arXiv:${ARXIV}, CC BY 4.0) HTML Table 1.`,
  headline: 'PaperBananaBench overall academic diagram generation win-rate score (%) across 292 NeurIPS 2025 methodology cases from Table 1, with faithfulness, conciseness, readability, and aesthetics in parts.',
  parts: {
    faithfulness: 'Faithfulness',
    conciseness: 'Conciseness',
    readability: 'Readability',
    aesthetic: 'Aesthetic',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /PaperBananaBench/i.test(x.caption));
    if (!t) throw new Error('paperbananabench: Table 1 not found');
    const rows: LeaderboardRow[] = [];
    let curAgent = '';
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[5]);
      if (overall === undefined) {
        if (/PaperBanana/i.test(raw)) curAgent = 'PaperBanana';
        else if (/Vanilla/i.test(raw) || /Agentic/i.test(raw)) curAgent = '';
        continue;
      }
      const metrics: Record<string, number> = {};
      const f = firstNum(r[1]); if (f !== undefined) metrics.faithfulness = round(f, 1);
      const c = firstNum(r[2]); if (c !== undefined) metrics.conciseness = round(c, 1);
      const rd = firstNum(r[3]); if (rd !== undefined) metrics.readability = round(rd, 1);
      const a = firstNum(r[4]); if (a !== undefined) metrics.aesthetic = round(a, 1);

      if (/^Few-shot\s+Nano-Banana-Pro$/i.test(raw)) {
        rows.push({ model: NANO_PRO, setting: 'few-shot', score: round(overall, 1), metrics });
      } else if (/^Paper2Any\s*\(w\/\s*Nano-Banana-Pro\)$/i.test(raw)) {
        rows.push({
          model: `Gemini 3 Pro + ${NANO_PRO}`,
          models: ['Gemini 3 Pro', NANO_PRO],
          harness: 'Paper2Any',
          score: round(overall, 1),
          metrics,
        });
      } else if (/^w\/\s*/i.test(raw) && curAgent) {
        const imgRaw = raw.replace(/^w\/\s*/i, '').trim();
        const imgModel = /^Nano-Banana-Pro$/i.test(imgRaw) ? NANO_PRO : guardSnapshot(imgRaw);
        rows.push({
          model: `Gemini 3 Pro + ${imgModel}`,
          models: ['Gemini 3 Pro', imgModel],
          harness: curAgent,
          score: round(overall, 1),
          metrics,
        });
      } else {
        const model = /^Nano-Banana-Pro$/i.test(raw) ? NANO_PRO : guardSnapshot(raw);
        rows.push({ model, score: round(overall, 1), metrics });
      }
    }
    if (rows.length < 6) throw new Error(`paperbananabench: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
