import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.09907';

function normalizeModel(raw: string): { model: string; setting?: string } {
  if (/^VideoLLaMA2-7B-16F$/i.test(raw)) return { model: 'VideoLLaMA2-7B', setting: '16 frames' };
  if (/^VideoLLaMA2-7B$/i.test(raw)) return { model: 'VideoLLaMA2-7B', setting: '8 frames' };
  if (/^GPT4o-mini$/i.test(raw)) return { model: guardSnapshot('GPT-4o-mini') };
  if (/^Gemini-1-5-Flash$/i.test(raw) || /^Gemini-1\.5-Flash$/i.test(raw)) return { model: guardSnapshot('Gemini 1.5 Flash') };
  if (/^Gemini-2-Flash$/i.test(raw)) return { model: guardSnapshot('Gemini 2.0 Flash') };
  if (/^IntVL2\.5-38B$/i.test(raw)) return { model: 'InternVL2.5-38B' };
  if (/^LLaVA-OV-72B$/i.test(raw)) return { model: 'LLaVA-OneVision-72B' };
  if (/^LLaVA-OV-7B$/i.test(raw)) return { model: 'LLaVA-OneVision-7B' };
  if (/^LLaVA-OV-0\.5B$/i.test(raw)) return { model: 'LLaVA-OneVision-0.5B' };
  if (/^MiniCPM-v$/i.test(raw)) return { model: 'MiniCPM-V (version unspecified)' };
  return { model: guardSnapshot(raw) };
}

export default {
  benchmark: 'visualactbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VisualActBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 3.`,
  headline: 'VisualActBench overall weighted matching F1 score (0 to 100 scale, %) across Dynamic Navigation, Home Service, Safety and Monitoring, and Human-Machine Interaction from Table 2, with overall precision, recall, and Table 3 Action Prioritization Scale Score (APL) in stats.',
  parts: {
    dn: 'Dynamic Navigation F1',
    hs: 'Home Service F1',
    sm: 'Safety and Monitoring F1',
    hmi: 'Human-Machine Interaction F1',
  },
  stats: {
    precision: { name: 'Overall Precision', unit: '%', better: 'higher' },
    recall: { name: 'Overall Recall', unit: '%', better: 'higher' },
    apl: { name: 'Action Prioritization Scale Score (APL)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Overall F1/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /Scale scores/i.test(x.caption));
    if (!t2) throw new Error('visualactbench: Table 2 not found');

    const aplMap = new Map<string, number>();
    if (t3) {
      for (const r of t3.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        const ov = firstNum(r[5]);
        if (!raw || ov === undefined) continue;
        const { model, setting } = normalizeModel(raw);
        aplMap.set(`${model}|${setting ?? ''}`, round(ov, 1));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const f1 = firstNum(r[15]);
      if (f1 === undefined) continue;
      const { model, setting } = normalizeModel(raw);
      const metrics: Record<string, number> = {};
      const dn = firstNum(r[3]); if (dn !== undefined) metrics.dn = round(dn, 1);
      const hs = firstNum(r[6]); if (hs !== undefined) metrics.hs = round(hs, 1);
      const sm = firstNum(r[9]); if (sm !== undefined) metrics.sm = round(sm, 1);
      const hmi = firstNum(r[12]); if (hmi !== undefined) metrics.hmi = round(hmi, 1);
      const prec = firstNum(r[13]); if (prec !== undefined) metrics.precision = round(prec, 1);
      const rec = firstNum(r[14]); if (rec !== undefined) metrics.recall = round(rec, 1);
      const apl = aplMap.get(`${model}|${setting ?? ''}`);
      if (apl !== undefined) metrics.apl = apl;
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(f1, 1),
        metrics,
      });
    }
    if (rows.length !== 29) throw new Error(`visualactbench: expected 29 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
