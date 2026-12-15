import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2608.25561';

const MODEL_MAP: Record<string, string> = {
  'Gemini 3.1 Flash Lite': 'Gemini 3.1 Flash-Lite',
  'MiMo V2 Omni': 'MiMo-V2-Omni',
  'Qwen3.5 Plus 02-15': 'Qwen3.5-Plus',
  'InternVL3.5 4B': 'InternVL3.5-4B',
  'Cosmos Reason2 8B': 'Cosmos-Reason2-8B',
  'Molmo2 8B': 'Molmo2-8B',
  'Qwen3.5 2B': 'Qwen3.5-2B',
};

export default {
  benchmark: 'egoargus',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EgoArgus (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline:
    'Overall assistance-decision F1 score (%, scaled from 0 to 1) on the VISTA evaluation split from Table 2, with scenario-level F1 scores in parts and timing and false-alarm/false-negative rates in stats.',
  parts: {
    multimodal: { name: 'Multimodal', group: 'VISTA Scenario' },
    contradictory: { name: 'Contradictory', group: 'VISTA Scenario' },
    videoOnTopic: { name: 'Video On-Topic', group: 'VISTA Scenario' },
    videoOffTopic: { name: 'Video Off-Topic', group: 'VISTA Scenario' },
    textGrounded: { name: 'Text-Grounded', group: 'VISTA Scenario' },
    noAssistance: { name: 'No Assistance', group: 'VISTA Scenario' },
  },
  stats: {
    timingMae: { name: 'Timing MAE', unit: 'seconds', better: 'lower' },
    signedTimingError: {
      name: 'Signed Timing Error',
      unit: 'seconds',
      note: 'Negative values indicate early intervention relative to the reference timestamp.',
    },
    safetyFn: { name: 'Safety False-Negative Rate', unit: '%', better: 'lower' },
    nonSafetyFn: { name: 'Non-Safety False-Negative Rate', unit: '%', better: 'lower' },
    noAssistFp: { name: 'No-Assistance False-Alarm Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2:/i.test(x.caption) && /VISTA/i.test(x.caption),
    );
    if (!t) throw new Error('egoargus: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const inputMode = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const f1 = firstNum(r[2]);
      if (f1 === undefined) continue;

      const mae = firstNum(r[3]);
      const dt = firstNum(r[4]);
      const multi = firstNum(r[5]);
      const contra = firstNum(r[6]);
      const vidOn = firstNum(r[7]);
      const vidOff = firstNum(r[8]);
      const text = firstNum(r[9]);
      const noAsst = firstNum(r[10]);
      const safFn = firstNum(r[11]);
      const nonSafFn = firstNum(r[12]);
      const noAsstFp = firstNum(r[13]);

      const metrics: Record<string, number> = {};
      if (multi !== undefined) metrics.multimodal = round(multi * 100, 2);
      if (contra !== undefined) metrics.contradictory = round(contra * 100, 2);
      if (vidOn !== undefined) metrics.videoOnTopic = round(vidOn * 100, 2);
      if (vidOff !== undefined) metrics.videoOffTopic = round(vidOff * 100, 2);
      if (text !== undefined) metrics.textGrounded = round(text * 100, 2);
      if (noAsst !== undefined) metrics.noAssistance = round(noAsst * 100, 2);
      if (mae !== undefined) metrics.timingMae = round(mae, 3);
      if (dt !== undefined) metrics.signedTimingError = round(dt, 3);
      if (safFn !== undefined) metrics.safetyFn = round(safFn * 100, 2);
      if (nonSafFn !== undefined) metrics.nonSafetyFn = round(nonSafFn * 100, 2);
      if (noAsstFp !== undefined) metrics.noAssistFp = round(noAsstFp * 100, 2);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true }),
        ...(inputMode ? { setting: inputMode } : {}),
        score: round(f1 * 100, 2),
        metrics,
      });
    }

    if (rows.length < 7) throw new Error(`egoargus: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
