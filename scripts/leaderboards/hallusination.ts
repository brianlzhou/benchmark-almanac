import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2612.09668';

export default {
  benchmark: 'hallusination',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from HalluSination (arXiv:${ARXIV}) HTML Tables 1 and 2.`,
  headline: 'HalluSination overall human-verified Sinhala grounded QA accuracy (%) across answerable and unanswerable items from Table 1.',
  stats: {
    qaTokenF1: { name: 'Answerable QA token F1', unit: '%', better: 'higher', note: 'Table 1. The paper reports F1 for answerable questions in percent.' },
    mtTokenF1: { name: 'Translation token F1', unit: 'score', better: 'higher', note: 'Table 2. English-to-Sinhala translation token F1 on the original 0–1 scale.' },
    supported: { name: 'Answerable supported rate', unit: '%', better: 'higher' },
    correctRefusal: { name: 'Unanswerable correct refusal', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 1\b/i.test(x.caption) && /QA results/i.test(x.caption));
    if (!t) throw new Error('hallusination: Table 1 not found');

    const mt = tables.find((x) => /Table 2\b/i.test(x.caption) && /English-to-Sinhala MT results/i.test(x.caption));
    if (t.rows[1]?.[2] !== 'F1' || mt?.rows[1]?.[8] !== 'Token F1') throw new Error('HalluSination F1 columns changed');
    const mtF1 = new Map<string, number>();
    for (const r of mt.rows.slice(2)) {
      const name = r[0]?.trim();
      if (!name || !/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(r[8] ?? '')) continue;
      if (mtF1.has(name)) throw new Error('Duplicate translation result for ' + name);
      mtF1.set(name, Number(r[8]));
    }
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      if (r[0] === 'Closed-source' || r[0] === 'Open-weight') {
        open = r[0] === 'Open-weight';
        continue;
      }
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const acc = firstNum(r[11]);
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const qaF1 = firstNum(r[2]);
      if (qaF1 !== undefined) metrics.qaTokenF1 = qaF1;
      const mtScore = mtF1.get(name);
      if (mtScore !== undefined) metrics.mtTokenF1 = mtScore;
      const sup = firstNum(r[5]); if (sup !== undefined) metrics.supported = round(sup, 1);
      const cr = firstNum(r[9]); if (cr !== undefined) metrics.correctRefusal = round(cr, 1);
      rows.push({
        model: guardSnapshot(name),
        ...(open !== undefined ? { open } : {}),
        score: round(acc, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`hallusination: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
