import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.07061';

// Appendix C confirms exact model API endpoints: Seedance 2.0 (doubao-seedance-2-0-260128),
// Kling 3.0 Omni (kling-v3-omni Pro tier), Veo 3.1 (veo-3.1-fast-generate-001 with audio on),
// and LTX-2.3.
export default {
  benchmark: 'av-phys-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AV-Phys Bench (arXiv:${ARXIV}) HTML Tables 2, 3, 8 and 16 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Human-evaluated strict Physical Commonsense (Overall PC, 0 to 1 scale) pass rate with 95% bootstrap confidence intervals across 268 audio-video physics prompts from Tables 3 and 8, with scene-category PC scores and Table 2 per-dimension pass rates in parts and Overall SA, Both, and Partial PC in stats.',
  aliases: {
    'Seedance 2.0': 'dreamina-seedance-2-0',
    'Kling 3.0 Omni': 'kling-o3-pro',
    'Veo 3.1': 'veo-3-1-fast-audio',
    'LTX-2.3': 'ltx-2-3',
  },
  parts: {
    c1Pc: { name: 'C1: Steady State PC', group: 'Scene Category' },
    c2Pc: { name: 'C2: Event Transition PC', group: 'Scene Category' },
    c3Pc: { name: 'C3: Environment Transition PC', group: 'Scene Category' },
    vSa: { name: 'Visual Semantic Adherence (V-SA)', group: 'Dimension' },
    aSa: { name: 'Audio Semantic Adherence (A-SA)', group: 'Dimension' },
    vPc: { name: 'Visual Physical Commonsense (V-PC)', group: 'Dimension' },
    aPc: { name: 'Audio Physical Commonsense (A-PC)', group: 'Dimension' },
    avPc: { name: 'Cross-Modal Audio-Visual PC (AV-PC)', group: 'Dimension' },
  },
  stats: {
    antiAgentPc: {
      name: 'Anti-AV-Physics PC (AV-Phys Agent)', unit: 'score', better: 'higher',
      note: 'Table 16 reports the fraction passing the agent evaluation on 53 counterfactual prompts for the three proprietary models.',
    },
    antiHumanPc: {
      name: 'Anti-AV-Physics PC (human panel)', unit: 'score', better: 'higher',
      note: 'Table 16 reports the fraction passing the human evaluation on the same 53 counterfactual prompts.',
    },
    overallSa: { name: 'Overall Semantic Adherence (SA)', unit: 'score', better: 'higher' },
    overallBoth: { name: 'Overall SA and PC Conjunction (Both)', unit: 'score', better: 'higher' },
    partialPc: { name: 'Partial Physical Commonsense', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t3 = tables.find(
      (x) => /Table 3\b/i.test(x.caption) && /three scene categories/i.test(x.caption),
    );
    if (!t3) throw new Error('av-phys-bench: Table 3 not found');

    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /per-dimension scores/i.test(x.caption),
    );
    const dimMap = new Map<string, Record<string, number>>();
    if (t2) {
      for (const r of t2.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const vSa = firstNum(r[1]);
        if (vSa === undefined) continue;
        const entry: Record<string, number> = {};
        const dCols: [string, number][] = [
          ['vSa', 1], ['aSa', 2], ['vPc', 3], ['aPc', 4], ['avPc', 5],
        ];
        for (const [k, idx] of dCols) {
          const v = firstNum(r[idx]);
          if (v !== undefined) entry[k] = round(v, 3);
        }
        dimMap.set(raw, entry);
      }
    }

    const t8 = tables.find(
      (x) => /Table 8\b/i.test(x.caption) && /prompt resampling/i.test(x.caption),
    );
    const ciMap = new Map<string, { low?: number; high?: number; partialPc?: number }>();
    if (t8) {
      for (const r of t8.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const ciCell = r[5] ?? '';
        const m = ciCell.match(/\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/);
        const partial = firstNum(r[6]);
        ciMap.set(raw, {
          low: m ? round(Number(m[1]), 3) : undefined,
          high: m ? round(Number(m[2]), 3) : undefined,
          partialPc: partial !== undefined ? round(partial, 3) : undefined,
        });
      }
    }

    const t16 = tables.find((x) => /Table 16\b/i.test(x.caption) && x.rows[0][2] === 'AV-Phys Agent PC');
    if (!t16 || t16.rows[0][1] !== 'Human PC') throw new Error('av-phys-bench: Table 16 changed');
    const controls = new Map<string, Record<string, number>>();
    for (const [model, human, agent] of t16.rows.slice(1)) {
      if (controls.has(model) || ![human, agent].every((v) => /^(?:0\.\d+|1\.0+)$/.test(v)))
        throw new Error('av-phys-bench: unexpected control row for ' + model);
      controls.set(model, { antiHumanPc: Number(human), antiAgentPc: Number(agent) });
    }

    // Table 3 groups these generators. Appendix C confirms the open group released weights.
    let open: boolean | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (raw === 'Proprietary Models' || raw === 'Open-source Models') {
        open = raw === 'Open-source Models';
        continue;
      }
      if (!raw || isRefRow(raw)) continue;
      const pc = firstNum(r[11]);
      if (pc === undefined) continue;

      const metrics: Record<string, number> = {};
      const c1 = firstNum(r[2]);
      const c2 = firstNum(r[5]);
      const c3 = firstNum(r[8]);
      const sa = firstNum(r[10]);
      const both = firstNum(r[12]);
      if (c1 !== undefined) metrics.c1Pc = round(c1, 3);
      if (c2 !== undefined) metrics.c2Pc = round(c2, 3);
      if (c3 !== undefined) metrics.c3Pc = round(c3, 3);
      if (sa !== undefined) metrics.overallSa = round(sa, 3);
      if (both !== undefined) metrics.overallBoth = round(both, 3);

      const control = controls.get(raw);
      if (open === undefined || (!open && !control)) throw new Error('av-phys-bench: check model group for ' + raw);
      if (control) Object.assign(metrics, control);
      const dims = dimMap.get(raw);
      if (dims) Object.assign(metrics, dims);

      const ci = ciMap.get(raw);
      if (ci?.partialPc !== undefined) metrics.partialPc = ci.partialPc;

      const row: LeaderboardRow = {
        model: raw,
        open,
        score: round(pc, 3),
        metrics,
      };
      if (ci?.low !== undefined && ci?.high !== undefined) {
        row.low = ci.low;
        row.high = ci.high;
      }
      rows.push(row);
    }

    if (rows.length < 7) throw new Error(`av-phys-bench: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
