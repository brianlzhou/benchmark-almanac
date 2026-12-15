import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2511.21843';

function normalizeModel(raw: string): { model: string; setting?: string } {
  if (/^GPT 5$/i.test(raw)) return { model: 'GPT-5' };
  if (/^DeepSeek Reasoner v3\.1$/i.test(raw)) return { model: 'DeepSeek-V3.1', setting: 'thinking' };
  return { model: guardSnapshot(raw) };
}

export default {
  benchmark: 'flaws',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FLAWS (arXiv:${ARXIV}) HTML Tables 1, 5, 7(b), 8 and 15–17, licensed under CC BY 4.0.`,
  headline: 'FLAWS top-10 error identification accuracy (@k=10, %) across all 713 paper-error pairs from Table 1, with insertion-source @k=10 breakdowns from Table 5 in parts and @k=1, @k=3, @k=6 accuracy and logistic regression score beta in stats.',
  parts: {
    geminiInserted: { name: 'Gemini-Inserted Errors (@k=10)', group: 'Error Source' },
    gpt5Inserted: { name: 'GPT-5-Inserted Errors (@k=10)', group: 'Error Source' },
  },
  stats: {
    accAt1: { name: 'Accuracy @k=1', unit: '%', better: 'higher' },
    accAt3: { name: 'Accuracy @k=3', unit: '%', better: 'higher' },
    accAt6: { name: 'Accuracy @k=6', unit: '%', better: 'higher' },
    assumptionBeta: { name: 'Assumption error beta', unit: 'score', better: 'higher' },
    proofBeta: { name: 'Algorithm or proof error beta', unit: 'score', better: 'higher' },
    analysisBeta: { name: 'Incorrect or incomplete analysis beta', unit: 'score', better: 'higher' },
    geminiCandidates: { name: 'Mean candidates for Gemini insertions', unit: 'count', note: 'Table 8 also reports the median and standard deviation of the candidate count.' },
    gptCandidates: { name: 'Mean candidates for GPT-5 insertions', unit: 'count', note: 'Table 8 also reports the median and standard deviation of the candidate count.' },
    geminiCandidatesMedian: { name: 'Median candidates for Gemini insertions', unit: 'count' },
    gptCandidatesMedian: { name: 'Median candidates for GPT-5 insertions', unit: 'count' },
    beta: { name: 'Logistic Regression Score (beta)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /Ranking of LLM performance on FLAWS/i.test(x.caption));
    const t5 = tables.find((x) => /Table 5\b/i.test(x.caption) && /top k candidate/i.test(x.caption));
    if (!t1) throw new Error('flaws: Table 1 not found');

    const extra = new Map<string, { k1?: number; k6?: number; gem10?: number; gpt10?: number }>();
    for (const r of (t5?.rows ?? []).slice(1)) {
      const ins = (r[0] ?? '').trim();
      const idModel = (r[2] ?? '').trim().toLowerCase();
      if (!idModel) continue;
      const rec = extra.get(idModel) ?? {};
      if (/^Both$/i.test(ins)) {
        const k1 = firstNum(r[3]); if (k1 !== undefined) rec.k1 = round(k1 * 100, 1);
        const k6 = firstNum(r[5]); if (k6 !== undefined) rec.k6 = round(k6 * 100, 1);
      } else if (/^Gemini 2\.5 Pro$/i.test(ins)) {
        const k10 = firstNum(r[6]); if (k10 !== undefined) rec.gem10 = round(k10 * 100, 1);
      } else if (/^GPT 5$/i.test(ins)) {
        const k10 = firstNum(r[6]); if (k10 !== undefined) rec.gpt10 = round(k10 * 100, 1);
      }
      extra.set(idModel, rec);
    }

    // The intervals are on the logistic coefficients, never on accuracy.
    const diagnostics = new Map<string, Record<string, number>>();
    for (const [key, caption] of [
      ['beta', /^\(b\) Summary statistics/],
      ['assumptionBeta', /^Table 15\b/],
      ['proofBeta', /^Table 16\b/],
      ['analysisBeta', /^Table 17\b/],
    ] as const) {
      const table = tables.find((x) => caption.test(x.caption) && x.rows[0][2] === '95% CI');
      if (!table) throw new Error('flaws: missing interval for ' + key);
      for (const [model, value, ci] of table.rows.slice(1)) {
        const m = ci.replace(/\s/g, '').match(/^\[(-?\d+\.\d+),(-?\d+\.\d+)\]$/);
        const stats = diagnostics.get(model) ?? {};
        if (!m || key in stats || !/^-?\d+\.\d+$/.test(value)) throw new Error('flaws: check ' + key);
        stats[key] = Number(value);
        stats[key + 'Low'] = Number(m[1]);
        stats[key + 'High'] = Number(m[2]);
        diagnostics.set(model, stats);
      }
    }
    const t8 = tables.find((x) => /^Table 8\b/.test(x.caption) && x.rows[1][4] === 'Std');
    if (!t8) throw new Error('flaws: Table 8 not found');
    for (const [insert, label, median, mean, sd] of t8.rows.slice(2)) {
      const model = label.replace(/ \(insertion model\)$/, '');
      const stats = diagnostics.get(model);
      const key = insert === 'Gemini 2.5 Pro' ? 'geminiCandidates' : insert === 'GPT 5' ? 'gptCandidates' : '';
      if (!stats || !key || key in stats || ![median, mean, sd].every((v) => /^\d+(?:\.\d+)?$/.test(v)))
        throw new Error('flaws: check Table 8 candidate counts');
      stats[key] = Number(mean);
      stats[key + 'Median'] = Number(median);
      stats[key + 'Std'] = Number(sd);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const beta = firstNum(r[2]);
      const k3 = firstNum(r[3]);
      const k10 = firstNum(r[4]);
      if (k10 === undefined) continue;
      const ex = extra.get(raw.toLowerCase()) ?? {};
      const metrics: Record<string, number> = {};
      if (ex.k1 !== undefined) metrics.accAt1 = ex.k1;
      if (k3 !== undefined) metrics.accAt3 = round(k3, 1);
      if (ex.k6 !== undefined) metrics.accAt6 = ex.k6;
      if (beta !== undefined) metrics.beta = round(beta, 2);
      if (ex.gem10 !== undefined) metrics.geminiInserted = ex.gem10;
      if (ex.gpt10 !== undefined) metrics.gpt5Inserted = ex.gpt10;
      const stats = diagnostics.get(raw);
      if (!stats || stats.beta !== metrics.beta || Object.keys(stats).length !== 18)
        throw new Error('flaws: check model and Table 7(b) coefficient ' + raw);
      Object.assign(metrics, stats);
      const nm = normalizeModel(raw);
      rows.push({
        model: nm.model,
        ...(nm.setting ? { setting: nm.setting } : {}),
        score: round(k10, 1),
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`flaws: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
