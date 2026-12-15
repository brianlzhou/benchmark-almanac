import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.25973';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'Gemini-2.5 Flash') return 'Gemini 2.5 Flash (snapshot unspecified)';
  if (s === 'Gemini-2.5 Pro') return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (s === 'Claude-4 Opus') return 'Claude Opus 4';
  if (s === 'Claude-4 Sonnet') return 'Claude Sonnet 4';
  return guardSnapshot(s);
}

function normDomain(raw: string): string {
  const s = cleanText(raw).replace(/\s+0\s+/g, ' ');
  if (/Books/i.test(s)) return 'books';
  if (/Electronics/i.test(s)) return 'electronics';
  if (/Home/i.test(s)) return 'homeKitchen';
  if (/Personal/i.test(s)) return 'personalCare';
  return '';
}

const board: Leaderboard = {
  benchmark: 'memorycd',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Single-domain long-context memory prompting results across four Amazon Reviews domains (Table 3) in MemoryCD (arXiv:2603.25973, CC BY 4.0).',
  headline: 'Mean item-ranking NDCG@3 (%) across four single-domain long-context memory datasets (Books, Electronics, Home & Kitchen, and Personal Care), with summarization, generation, and rating-error metrics.',
  parts: {
    books: { name: 'Books NDCG@3', unit: '%', better: 'higher', note: 'Item ranking NDCG@3 scaled to % on Books (Table 3).' },
    electronics: { name: 'Electronics NDCG@3', unit: '%', better: 'higher', note: 'Item ranking NDCG@3 scaled to % on Electronics (Table 3).' },
    homeKitchen: { name: 'Home & Kitchen NDCG@3', unit: '%', better: 'higher', note: 'Item ranking NDCG@3 scaled to % on Home & Kitchen (Table 3).' },
    personalCare: { name: 'Personal Care NDCG@3', unit: '%', better: 'higher', note: 'Item ranking NDCG@3 scaled to % on Personal Care (Table 3).' },
    ndcg1: { name: 'Ranking NDCG@1', unit: '%', better: 'higher', note: 'Four-domain mean item-ranking NDCG@1 scaled to % (Table 3).' },
    sumRougeL: { name: 'Summarization ROUGE-L', unit: '%', better: 'higher', note: 'Four-domain mean review summarization ROUGE-L scaled to % (Table 3).' },
    sumBleu1: { name: 'Summarization BLEU-1', unit: '%', better: 'higher', note: 'Four-domain mean review summarization BLEU-1 scaled to % (Table 3).' },
    genRougeL: { name: 'Generation ROUGE-L', unit: '%', better: 'higher', note: 'Four-domain mean review generation ROUGE-L scaled to % (Table 3).' },
    genBleu1: { name: 'Generation BLEU-1', unit: '%', better: 'higher', note: 'Four-domain mean review generation BLEU-1 scaled to % (Table 3).' },
  },
  stats: {
    ratingMae: { name: 'Rating MAE', unit: 'score', better: 'lower', note: 'Four-domain mean rating prediction MAE on the 1 to 5 scale (Table 3, lower is better).' },
    ratingRmse: { name: 'Rating RMSE', unit: 'score', better: 'lower', note: 'Four-domain mean rating prediction RMSE on the 1 to 5 scale (Table 3, lower is better).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t3 = findTable(html, /Table\s+3\s*:.*Performance comparison of frontier LLMs in single-domain/i);
    const acc = new Map<string, {
      domains: Record<string, number>;
      mae: number[]; rmse: number[]; n1: number[]; n3: number[];
      sr: number[]; sb: number[]; gr: number[]; gb: number[];
    }>();

    let curDomain = '';
    for (const r of t3.rows) {
      if (r.length < 10) continue;
      const d = normDomain(r[0] || '');
      if (d) curDomain = d;
      const rawModel = cleanText(r[1] || '');
      if (!curDomain || !rawModel || /^Model$/i.test(rawModel)) continue;
      const mae = num(r[2]), rmse = num(r[3]);
      const n1 = num(r[4]), n3 = num(r[5]);
      const sr = num(r[6]), sb = num(r[7]);
      const gr = num(r[8]), gb = num(r[9]);
      if (n3 == null) continue;

      const model = normModel(rawModel);
      const cur = acc.get(model) ?? { domains: {}, mae: [], rmse: [], n1: [], n3: [], sr: [], sb: [], gr: [], gb: [] };
      cur.domains[curDomain] = Math.round(n3 * 10000) / 100;
      if (mae != null) cur.mae.push(mae);
      if (rmse != null) cur.rmse.push(rmse);
      if (n1 != null) cur.n1.push(n1 * 100);
      cur.n3.push(n3 * 100);
      if (sr != null) cur.sr.push(sr * 100);
      if (sb != null) cur.sb.push(sb * 100);
      if (gr != null) cur.gr.push(gr * 100);
      if (gb != null) cur.gb.push(gb * 100);
      acc.set(model, cur);
    }

    const avg = (xs: number[], dec = 2) => {
      const f = 10 ** dec;
      return Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * f) / f;
    };

    const entries: LeaderboardRow[] = [];
    for (const [model, d] of acc) {
      if (d.n3.length !== 4) continue;
      const metrics: Record<string, number> = { ...d.domains };
      if (d.n1.length === 4) metrics.ndcg1 = avg(d.n1);
      if (d.sr.length === 4) metrics.sumRougeL = avg(d.sr);
      if (d.sb.length === 4) metrics.sumBleu1 = avg(d.sb);
      if (d.gr.length === 4) metrics.genRougeL = avg(d.gr);
      if (d.gb.length === 4) metrics.genBleu1 = avg(d.gb);
      if (d.mae.length === 4) metrics.ratingMae = avg(d.mae, 3);
      if (d.rmse.length === 4) metrics.ratingRmse = avg(d.rmse, 3);
      entries.push({ model, score: avg(d.n3), metrics });
    }
    return entries;
  },
};

export default board;
