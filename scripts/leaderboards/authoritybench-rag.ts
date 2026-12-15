import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.25092';

function normModel(raw: string): string {
  const s = cleanText(raw).replace(/\s*-\s*/g, '-');
  if (s === 'Llama-3-8B') return 'Llama-3-8B-Instruct';
  if (s === 'Llama-3.1-8B') return 'Llama-3.1-8B-Instruct';
  return s;
}

const JUDGES: { slug: string; rhoCol: number; tauCol: number }[] = [
  { slug: 'pairjudge-pointscore', rhoCol: 10, tauCol: 11 },
  { slug: 'listjudge-pointscore', rhoCol: 6, tauCol: 7 },
  { slug: 'pointjudge', rhoCol: 2, tauCol: 3 },
  { slug: 'listjudge-listrank', rhoCol: 4, tauCol: 5 },
  { slug: 'pairjudge-pairrank', rhoCol: 8, tauCol: 9 },
];

const board: Leaderboard = {
  benchmark: 'authoritybench-rag',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Fine-grained DomainAuth, EntityAuth, and RAGAuth authority perception results (Tables 1, 4, and 5) in AuthorityBench (arXiv:2603.25092, CC BY 4.0).',
  headline: 'Fine-grained DomainAuth Spearman rank correlation (%) with PageRank authority without webpage text across five judging protocols, paired with EntityAuth correlation and RAGAuth downstream accuracy.',
  parts: {
    kendallTau: { name: 'DomainAuth Kendall Tau', unit: '%', better: 'higher', note: 'Fine-grained DomainAuth Kendall tau correlation (%, Table 1, w/o context).' },
    entityAuthRho: { name: 'EntityAuth Spearman Rho', unit: '%', better: 'higher', note: 'Mean fine-grained EntityAuth Spearman rho (%) across Basketball, Movies, and Songs (Table 4).' },
    ragAuthNoFilter: { name: 'RAGAuth No Filter', unit: '%', better: 'higher', note: 'Downstream RAGAuth answer accuracy (%) without authority filtering (Table 5).' },
    ragAuthAuthorityTop3: { name: 'RAGAuth Authority Top-3', unit: '%', better: 'higher', note: 'Downstream RAGAuth answer accuracy (%) with top-3 authority filtering (Table 5).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t1 = findTable(html, /Table\s+1\s*:.*Results on DomainAuth\s*\(fine-grained/i);
    const t4 = findTable(html, /Table\s+4\s*:.*Results on EntityAuth\s*\(fine-grained/i);
    const t5 = findTable(html, /Table\s+5\s*:.*Answer accuracy.*on RAGAuth/i);

    // Aggregate EntityAuth across Basketball/Movies/Songs per (model, judgeSlug)
    const entAcc = new Map<string, number[]>();
    for (const r of t4.rows) {
      if (r.length < 12) continue;
      const dom = cleanText(r[0]);
      if (!/^(Basketball|Movies|Songs)$/i.test(dom)) continue;
      const model = normModel(r[1]);
      for (const j of JUDGES) {
        const v = num(r[j.rhoCol]);
        if (v != null) {
          const k = `${model}::${j.slug}`;
          const arr = entAcc.get(k) ?? [];
          arr.push(v);
          entAcc.set(k, arr);
        }
      }
    }

    // Parse RAGAuth no-filter and Authority k=3 per model
    const ragMap = new Map<string, { noFilter?: number; authTop3?: number }>();
    for (const r of t5.rows) {
      if (r.length < 3) continue;
      const mRaw = cleanText(r[0]);
      if (!mRaw || /^Model$/i.test(mRaw)) continue;
      const model = normModel(mRaw);
      const kCol = cleanText(r[1]);
      const cur = ragMap.get(model) ?? {};
      if (kCol === '-') {
        const m = cleanText(r[2]).match(/([0-9]+(?:\.[0-9]+)?)/);
        if (m) cur.noFilter = Number(m[1]);
      } else if (kCol === '3' && r.length >= 5) {
        const v = num(r[4]);
        if (v != null) cur.authTop3 = v;
      }
      ragMap.set(model, cur);
    }

    const entries: LeaderboardRow[] = [];
    for (const r of t1.rows) {
      if (r.length < 12) continue;
      const mRaw = cleanText(r[0]);
      const ctx = cleanText(r[1]);
      if (!mRaw || /^Model$/i.test(mRaw) || ctx !== 'w/o') continue;
      const model = normModel(mRaw);
      const rag = ragMap.get(model);

      for (const j of JUDGES) {
        const rho = num(r[j.rhoCol]);
        if (rho == null) continue;
        const metrics: Record<string, number> = {};
        const tau = num(r[j.tauCol]);
        if (tau != null) metrics.kendallTau = tau;
        const eVals = entAcc.get(`${model}::${j.slug}`);
        if (eVals && eVals.length === 3) {
          metrics.entityAuthRho = Math.round((eVals.reduce((a, b) => a + b, 0) / 3) * 100) / 100;
        }
        if (j.slug === 'pairjudge-pointscore') {
          if (rag?.noFilter != null) metrics.ragAuthNoFilter = rag.noFilter;
          if (rag?.authTop3 != null) metrics.ragAuthAuthorityTop3 = rag.authTop3;
        }
        entries.push({ model, setting: j.slug, score: rho, metrics });
      }
    }
    return entries;
  },
};

export default board;
