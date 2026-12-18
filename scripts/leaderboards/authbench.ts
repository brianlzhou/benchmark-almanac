import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.06771';

export default {
  benchmark: 'authbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AuthBench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: 'AuthBench zero-shot authorship verification ROC-AUC (%) on the test split from Table 3 (reported proportions scaled to percent), with retrieval metrics and verification EER in stats.',
  stats: {
    sAt5: { name: 'Retrieval S@5', unit: '%', better: 'higher' },
    rAt5: { name: 'Retrieval R@5', unit: '%', better: 'higher' },
    ndcgAt5: { name: 'Retrieval nDCG@5', unit: '%', better: 'higher' },
    mrr: { name: 'Retrieval MRR', unit: '%', better: 'higher' },
    eer: { name: 'Verification EER', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /ROC-AUC/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('authbench: Table 3 not found');

    const columns = ['Model', 'Model Size', 'S@5 ↑', 'R@5 ↑', 'nDCG@5 ↑', 'MRR ↑', 'ROC-AUC ↑', 'EER ↓'];
    if (t.rows[0].join('|') !== columns.join('|')) throw new Error('authbench: Table 3 columns changed');

    const toPct = (text: string) => {
      if (!/^(?:0\.\d{3}|1\.000)$/.test(text)) throw new Error('authbench: invalid Table 3 proportion');
      return round(Number(text) * 100, 1);
    };
    const rows: LeaderboardRow[] = [];
    let inBaseLlm = false;
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name) continue;
      if (/^Lexical\s*\/\s*non-neural/i.test(name)) break;
      if (/^LLMs\s*\(base\)/i.test(name)) { inBaseLlm = true; continue; }
      if (/^(?:LLMs|Embedding models)/i.test(name)) { inBaseLlm = false; continue; }
      if (isRefRow(name)) continue;
      if (r.length !== columns.length) throw new Error('authbench: incomplete Table 3 row');
      const [sAt5, rAt5, ndcgAt5, mrr, score, eer] = r.slice(2).map(toPct);
      const modelName = inBaseLlm && !/-base$/i.test(name) ? `${name}-Base` : name;
      const size = /^(\d+(?:\.\d+)?)\s*([BM])$/.exec(r[1] ?? '');
      if (!size) throw new Error('authbench: invalid Table 3 model size');
      const params = Number(size[1]) / (size[2] === 'M' ? 1000 : 1);
      rows.push({
        model: guardSnapshot(modelName),
        score,
        params,
        metrics: { sAt5, rAt5, ndcgAt5, mrr, eer },
      });
    }
    if (rows.length !== 14 || new Set(rows.map((row) => row.model)).size !== 14) {
      throw new Error('authbench: expected 14 distinct neural models in Table 3');
    }
    return rows;
  },
} satisfies Leaderboard;
