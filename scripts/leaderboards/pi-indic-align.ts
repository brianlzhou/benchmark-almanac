import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.10205';

function decNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const s = raw.trim();
  if (/^[-–—]+$/.test(s)) return undefined;
  const m = s.match(/^(0?\.\d+|1(?:\.0+)?)/);
  if (!m) return firstNum(s);
  const v = Number(m[1]);
  return Number.isFinite(v) ? v : undefined;
}

function canonModel(raw: string): string {
  const s = raw.trim();
  if (/^(E5-Large-Instr\.|multilingual-e5-large-instruct)$/i.test(s)) return 'multilingual-e5-large-instruct';
  if (/^BGE-M3$/i.test(s)) return 'BGE-M3';
  if (/^(Indic-SBERT-NLI|indic-sentence-bert-nli)$/i.test(s)) return 'indic-sentence-bert-nli';
  if (/^(Indic-SBERT|indic-sentence-similarity-sbert)$/i.test(s)) return 'indic-sentence-similarity-sbert';
  if (/^Para-MPNet$/i.test(s)) return 'Para-MPNet';
  if (/^Para-XLM-R$/i.test(s)) return 'Para-XLM-R';
  if (/^LaBSE$/i.test(s)) return 'LaBSE';
  if (/^(DistilUSE|DistilUSE-Multi)$/i.test(s)) return 'DistilUSE-Multi';
  return s;
}

const board: Leaderboard = {
  benchmark: 'pi-indic-align',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY 4.0 (arXiv:2601.10205)',
  headline: 'Monolingual persona-to-instruction retrieval MRR@10 (0 to 1 score, averaged over each model supported Indic languages, Tables 3 to 7)',
  parts: {
    t1R1: { name: 'T1 Monolingual R@1', group: 'Monolingual Forward (T1)', unit: '%', better: 'higher' },
    t1R5: { name: 'T1 Monolingual R@5', group: 'Monolingual Forward (T1)', unit: '%', better: 'higher' },
    t2Mrr: { name: 'T2 Cross-Lingual MRR@10', group: 'Cross-Lingual Forward (T2)', unit: 'score', better: 'higher' },
    t2R1: { name: 'T2 Cross-Lingual R@1', group: 'Cross-Lingual Forward (T2)', unit: '%', better: 'higher' },
    t3MonoMrr: { name: 'T3 Reverse Monolingual MRR@10', group: 'Reverse Retrieval (T3)', unit: 'score', better: 'higher' },
    t3MonoR1: { name: 'T3 Reverse Monolingual R@1', group: 'Reverse Retrieval (T3)', unit: '%', better: 'higher' },
    t3CrossMrr: { name: 'T3 Reverse Cross-Lingual MRR@10', group: 'Reverse Retrieval (T3)', unit: 'score', better: 'higher' },
    t3CrossR1: { name: 'T3 Reverse Cross-Lingual R@1', group: 'Reverse Retrieval (T3)', unit: '%', better: 'higher' },
    t4Auroc: { name: 'T4 Classification AUROC', group: 'Classification (T4)', unit: '%', better: 'higher' },
    t4Acc: { name: 'T4 Classification Accuracy', group: 'Classification (T4)', unit: '%', better: 'higher' },
  },
  stats: {
    t4Ece: { name: 'T4 Calibrated ECE', unit: 'score', better: 'lower' },
  },
  aliases: {
    'BGE-M3': 'bge-m3',
    'LaBSE': 'labse',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /Table 3:/i.test(t.caption) && /Monolingual persona/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4:/i.test(t.caption) && /Cross-lingual persona/i.test(t.caption));
    const t5 = tables.find((t) => /Table 5:/i.test(t.caption) && /Monolingual instruction/i.test(t.caption));
    const t6 = tables.find((t) => /Table 6:/i.test(t.caption) && /Cross-lingual instruction/i.test(t.caption));
    const t7 = tables.find((t) => /Table 7:/i.test(t.caption) && /compatibility classification/i.test(t.caption));
    if (!t3 || !t4 || !t5 || !t6 || !t7) throw new Error('PI-Indic-Align Tables 3 to 7 not found');

    const byModel = new Map<string, { score?: number; metrics: Record<string, number> }>();
    const ensure = (raw: string) => {
      const m = canonModel(raw);
      if (!byModel.has(m)) byModel.set(m, { metrics: {} });
      return byModel.get(m)!;
    };

    // Table 3: Monolingual T1 sections (Recall@1, Recall@5, MRR@10)
    let sec3 = '';
    for (const r of t3.rows) {
      const c0 = r[0]?.trim() ?? '';
      if (/^Recall@1/i.test(c0)) { sec3 = 'r1'; continue; }
      if (/^Recall@5/i.test(c0)) { sec3 = 'r5'; continue; }
      if (/^MRR@10/i.test(c0)) { sec3 = 'mrr'; continue; }
      if (!c0 || /^Model$/i.test(c0) || !sec3) continue;
      const avg = decNum(r[13]);
      if (avg === undefined) continue;
      const entry = ensure(c0);
      if (sec3 === 'r1') entry.metrics.t1R1 = avg;
      else if (sec3 === 'r5') entry.metrics.t1R5 = avg;
      else if (sec3 === 'mrr') entry.score = avg;
    }

    // Table 4: Cross-lingual T2
    for (const r of t4.rows) {
      const c0 = r[0]?.trim() ?? '';
      if (!c0 || /^Model$/i.test(c0)) continue;
      const r1 = firstNum(r[1]);
      const mrr = decNum(r[4]);
      if (r1 === undefined || mrr === undefined) continue;
      const entry = ensure(c0);
      entry.metrics.t2R1 = r1;
      entry.metrics.t2Mrr = mrr;
    }

    // Table 5: Monolingual T3
    let sec5 = '';
    for (const r of t5.rows) {
      const c0 = r[0]?.trim() ?? '';
      if (/^Recall@1/i.test(c0)) { sec5 = 'r1'; continue; }
      if (/^Recall@5/i.test(c0)) { sec5 = 'r5'; continue; }
      if (/^MRR@10/i.test(c0)) { sec5 = 'mrr'; continue; }
      if (!c0 || /^Model$/i.test(c0) || !sec5) continue;
      const avg = decNum(r[13]);
      if (avg === undefined) continue;
      const entry = ensure(c0);
      if (sec5 === 'r1') entry.metrics.t3MonoR1 = avg;
      else if (sec5 === 'mrr') entry.metrics.t3MonoMrr = avg;
    }

    // Table 6: Cross-lingual T3
    for (const r of t6.rows) {
      const c0 = r[0]?.trim() ?? '';
      if (!c0 || /^Model$/i.test(c0)) continue;
      const r1 = firstNum(r[1]);
      const mrr = decNum(r[4]);
      if (r1 === undefined || mrr === undefined) continue;
      const entry = ensure(c0);
      entry.metrics.t3CrossR1 = r1;
      entry.metrics.t3CrossMrr = mrr;
    }

    // Table 7: Classification T4 (Test Set columns 5..8)
    for (const r of t7.rows) {
      const c0 = r[0]?.trim() ?? '';
      if (!c0 || /^Model$/i.test(c0)) continue;
      const auroc = firstNum(r[5]);
      const acc = firstNum(r[7]);
      const ece = decNum(r[8]);
      if (auroc === undefined) continue;
      const entry = ensure(c0);
      entry.metrics.t4Auroc = auroc;
      if (acc !== undefined) entry.metrics.t4Acc = acc;
      if (ece !== undefined) entry.metrics.t4Ece = ece;
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, { score, metrics }] of byModel) {
      if (score === undefined) continue;
      rows.push({ model, score, metrics });
    }
    return rows;
  },
};

export default board;
