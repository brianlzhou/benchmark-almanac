import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.06771';

export default {
  benchmark: 'authbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AuthBench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: 'AuthBench zero-shot authorship verification ROC-AUC (%) on the test split from Table 3 (reported proportions scaled to percent), with retrieval S@5 and EER in stats.',
  stats: {
    sAt5: { name: 'Retrieval S@5', unit: '%', better: 'higher' },
    mrr: { name: 'Retrieval MRR', unit: '%', better: 'higher' },
    eer: { name: 'Verification EER', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /ROC-AUC/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('authbench: Table 3 not found');

    const toPct = (x: number) => round(x <= 1 ? x * 100 : x, 1);
    const rows: LeaderboardRow[] = [];
    let inBaseLlm = false;
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name) continue;
      if (/^Lexical\s*\/\s*non-neural/i.test(name)) break;
      if (/^LLMs\s*\(base\)/i.test(name)) { inBaseLlm = true; continue; }
      if (/^(?:LLMs|Embedding models)/i.test(name)) { inBaseLlm = false; continue; }
      if (isRefRow(name)) continue;
      const auc = firstNum(r[6]);
      if (auc === undefined) continue;
      const metrics: Record<string, number> = {};
      const s5 = firstNum(r[2]); if (s5 !== undefined) metrics.sAt5 = toPct(s5);
      const mrr = firstNum(r[5]); if (mrr !== undefined) metrics.mrr = toPct(mrr);
      const eer = firstNum(r[7]); if (eer !== undefined) metrics.eer = toPct(eer);
      const modelName = inBaseLlm && !/-base$/i.test(name) ? `${name}-Base` : name;
      const size = /^(\d+(?:\.\d+)?)\s*([BM])$/.exec(r[1] ?? '');
      const params = size ? Number(size[1]) / (size[2] === 'M' ? 1000 : 1) : undefined;
      rows.push({
        model: guardSnapshot(modelName),
        score: toPct(auc),
        ...(params !== undefined ? { params } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 12) throw new Error(`authbench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
