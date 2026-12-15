import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

function mapCineModel(raw: string): { model: string; harness?: string } {
  const s = raw.trim();
  if (/^Claude$/i.test(s)) return { model: 'Claude 3.7 Sonnet' };
  if (/^Gemini$/i.test(s)) return { model: guardSnapshot('Gemini-2.5-Pro') };
  if (/^Ours\s*\(CineAgents\)$/i.test(s)) return { model: guardSnapshot('Gemini-2.5-Pro'), harness: 'CineAgents' };
  return { model: s };
}

const board: Leaderboard = {
  benchmark: 'cinebench-video-compilation',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.10456',
  feed: 'https://arxiv.org/html/2604.10456',
  harnesses: 'system',
  terms: 'Table 1 from the CineBench / CineAgents paper (arXiv:2604.10456, CC BY 4.0).',
  headline: 'Compiled Quality (CQ, 1 to 10 VLM score scaled x10 to %) on instruction-driven cinematic video compilation.',
  parts: {
    f1: 'Retrieval F1',
    tcs: 'Temporal Correctness Score (TCS)',
    esr: 'Execution Success Rate (ESR)',
    arr: 'Adversarial Rejection Rate (ARR)',
  },
  stats: {
    cqRaw: { name: 'Compiled Quality (raw 1 to 10)', unit: 'score', better: 'higher' },
    precision: { name: 'Shot Retrieval Precision', unit: '%', better: 'higher' },
    recall: { name: 'Shot Retrieval Recall', unit: '%', better: 'higher' },
    nl: { name: 'Narrative Logic (raw 1 to 10)', unit: 'score', better: 'higher' },
    pa: { name: 'Prompt Adherence (raw 1 to 10)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.10456');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+1\b/i.test(x.caption) && /Quantitative experiment results/i.test(x.caption));
    if (!t) throw new Error('CineBench Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = r[0]?.trim() ?? '';
      if (!name) continue;
      if (/^Ablation study$/i.test(name)) break;
      if (/^Comparison with state-of-the-art/i.test(name) || isRefRow(name)) continue;
      const precision = firstNum(r[3]);
      const recall = firstNum(r[4]);
      const f1 = firstNum(r[5]);
      const tcs = firstNum(r[6]);
      const nl = firstNum(r[7]);
      const pa = firstNum(r[8]);
      const esr = firstNum(r[9]);
      const arr = firstNum(r[10]);
      const cq = firstNum(r[11]);
      if (cq === undefined) continue;
      const { model, harness } = mapCineModel(name);
      rows.push({
        model,
        ...(harness ? { harness } : {}),
        score: round(cq * 10, 1),
        metrics: {
          ...(f1 !== undefined ? { f1 } : {}),
          ...(tcs !== undefined ? { tcs } : {}),
          ...(esr !== undefined ? { esr } : {}),
          ...(arr !== undefined ? { arr } : {}),
          cqRaw: cq,
          ...(precision !== undefined ? { precision } : {}),
          ...(recall !== undefined ? { recall } : {}),
          ...(nl !== undefined ? { nl } : {}),
          ...(pa !== undefined ? { pa } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
