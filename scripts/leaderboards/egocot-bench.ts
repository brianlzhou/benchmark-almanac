import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.19559';

function cleanName(raw: string): string {
  // Strip stray trailing open-source circle marker (e.g. "Qwen3.5-397B-A17B o").
  return guardSnapshot(raw.replace(/\s+o$/i, '').trim());
}

export default {
  benchmark: 'egocot-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EgoCoT-Bench (arXiv:${ARXIV}) HTML Tables 2 and 3, licensed under CC BY 4.0.`,
  headline: 'Overall answer accuracy (%) across four egocentric reasoning dimensions and 12 subtasks from Table 2, with all four dimension averages and 12 subtask accuracies in parts and mean Reasoning Score (0 to 5) and Spurious Correct Rate from Table 3 in stats.',
  aliases: {
    'GPT-5.1': 'gpt-5-1',
    'GPT-5.2': 'gpt-5-2',
    'Qwen3.5-Plus': 'qwen3-5-plus',
    'InternVL3.5-4B': 'internvl3-5-4b',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'InternVL3.5-14B': 'internvl3-5-14b',
    'Qwen3.5-27B': 'qwen3-5-27b',
    'Qwen3.5-122B-A10B': 'qwen3-5-122b-a10b',
    'Qwen3.5-397B-A17B': 'qwen3-5-397b-a17b',
  },
  parts: {
    egpMean: { name: 'Egocentric Grounding and Perception', group: 'Dimension' },
    strMean: { name: 'Spatio-Temporal Retrospection', group: 'Dimension' },
    pciMean: { name: 'Predictive and Causal Inference', group: 'Dimension' },
    hgrMean: { name: 'High-Level Grounded Reasoning', group: 'Dimension' },
    aog: { name: 'Active Object Grounding (AOG)', group: 'Egocentric Grounding' },
    hoa: { name: 'Hand-Object Association (HOA)', group: 'Egocentric Grounding' },
    msp: { name: 'Manipulation State Perception (MSP)', group: 'Egocentric Grounding' },
    sr: { name: 'State Retrospection (SR)', group: 'Spatio-Temporal Retrospection' },
    lvr: { name: 'Location and Visibility Retrospection (LVR)', group: 'Spatio-Temporal Retrospection' },
    hotr: { name: 'Hand-Object Temporal Retrospection (HOTR)', group: 'Spatio-Temporal Retrospection' },
    nsa: { name: 'Next State Anticipation (NSA)', group: 'Predictive and Causal' },
    naa: { name: 'Next Action Anticipation (NAA)', group: 'Predictive and Causal' },
    lcoi: { name: 'Local Cause-Outcome Inference (LCOI)', group: 'Predictive and Causal' },
    pr: { name: 'Progress Reasoning (PR)', group: 'High-Level Reasoning' },
    hgc: { name: 'Hand-Object Grounded CoT (HGC)', group: 'High-Level Reasoning' },
    got: { name: 'Goal-Oriented Object Tracking (GOT)', group: 'High-Level Reasoning' },
  },
  stats: {
    reasoningScore: { name: 'Reasoning Score (0 to 5)', unit: 'score', better: 'higher' },
    spuriousCorrectRate: { name: 'Spurious Correct Rate (SCR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /Main results on EgoCoT-Bench/i.test(x.caption),
    );
    if (!t2) throw new Error('egocot-bench: Table 2 not found');

    const t3 = tables.find(
      (x) => /Table 3\b/i.test(x.caption) && /Spurious Correct Rate/i.test(x.caption),
    );
    const rMap = new Map<string, { r?: number; scr?: number }>();
    if (t3) {
      for (const row of t3.rows.slice(2)) {
        const raw = (row[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const rScore = firstNum(row[1]);
        const scr = firstNum(row[2]);
        if (rScore === undefined && scr === undefined) continue;
        rMap.set(cleanName(raw), { r: rScore, scr });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;

      const model = cleanName(raw);
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['aog', 2], ['hoa', 3], ['msp', 4], ['egpMean', 5],
        ['sr', 6], ['lvr', 7], ['hotr', 8], ['strMean', 9],
        ['nsa', 10], ['naa', 11], ['lcoi', 12], ['pciMean', 13],
        ['pr', 14], ['hgc', 15], ['got', 16], ['hgrMean', 17],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }

      const rEntry = rMap.get(model);
      if (rEntry?.r !== undefined) metrics.reasoningScore = round(rEntry.r, 2);
      if (rEntry?.scr !== undefined) metrics.spuriousCorrectRate = round(rEntry.scr, 2);

      rows.push({
        model,
        score: round(score, 2),
        metrics,
      });
    }

    if (rows.length < 19) throw new Error(`egocot-bench: expected 19 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
