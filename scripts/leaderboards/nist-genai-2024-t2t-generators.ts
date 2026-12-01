// NIST GenAI 2024 Text-to-Text Generators pilot leaderboard.
// NIST reports target Brier scores and ROC AUC against two baseline detectors separately for Round 1 and Round 2.
// Higher target Brier scores mean detectors more often fail to identify generated summaries.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://miganalytics.nist.gov/content/af155392-126b-469f-b65c-ef670a276173/';
const FEED = `${PAGE}_dash-update-component`;

interface DashRow {
  team?: string;
  submissionid?: string | number;
  BRIER_DETECTOR_1?: number;
  BRIER_DETECTOR_2?: number;
  AUC_DETECTOR_1?: number;
  AUC_DETECTOR_2?: number;
}

function findTableData(node: unknown): DashRow[] | null {
  if (!node || typeof node !== 'object') return null;
  const obj = node as { props?: { id?: string; data?: DashRow[] } };
  if (typeof obj.props?.id === 'string' && obj.props.id.startsWith('T2T_generator_dash_table') && Array.isArray(obj.props.data)) {
    return obj.props.data;
  }
  for (const v of Object.values(node as Record<string, unknown>)) {
    const found = findTableData(v);
    if (found) return found;
  }
  return null;
}

const board: Leaderboard = {
  benchmark: 'nist-genai-2024-t2t-generators',
  url: PAGE,
  feed: `${FEED} (T2T_G_Round_1 and T2T_G_Round_2)`,
  terms: 'Public NIST GenAI dashboard; miganalytics.nist.gov/robots.txt disallows crawling, and NIST copyright policy applies. Imported with credit and link.',
  headline: 'NIST reports target Brier scores against two baseline detectors separately, so the headline is their plain mean.',
  parts: {
    brierDetector1: 'Target Brier vs Detector 1',
    brierDetector2: 'Target Brier vs Detector 2',
  },
  stats: {
    aucDetector1: { name: 'Detector 1 ROC AUC', unit: 'score', better: 'lower' },
    aucDetector2: { name: 'Detector 2 ROC AUC', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const rows: LeaderboardRow[] = [];
    for (const [value, setting] of [['T2T_G_Round_1', 'Round 1'], ['T2T_G_Round_2', 'Round 2']] as const) {
      const payload = await fetchJson<unknown>(FEED, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          output: 'tabs-content.children',
          outputs: { id: 'tabs-content', property: 'children' },
          inputs: [{ id: 'lb_tabs', property: 'value', value }],
          state: [],
          changedPropIds: ['lb_tabs.value'],
        }),
      });
      const data = findTableData(payload);
      if (!data?.length) throw new Error(`NIST GenAI T2T generators: missing table for ${value}`);
      for (const r of data) {
        const b1 = Number(r.BRIER_DETECTOR_1);
        const b2 = Number(r.BRIER_DETECTOR_2);
        if (!r.team || !Number.isFinite(b1) || !Number.isFinite(b2)) continue;
        const metrics: Record<string, number> = { brierDetector1: b1, brierDetector2: b2 };
        if (typeof r.AUC_DETECTOR_1 === 'number' && Number.isFinite(r.AUC_DETECTOR_1)) metrics.aucDetector1 = r.AUC_DETECTOR_1;
        if (typeof r.AUC_DETECTOR_2 === 'number' && Number.isFinite(r.AUC_DETECTOR_2)) metrics.aucDetector2 = r.AUC_DETECTOR_2;
        rows.push({
          model: `${r.team} (${r.submissionid})`,
          submitter: String(r.team),
          setting,
          score: Number(((b1 + b2) / 2).toFixed(4)),
          metrics,
        });
      }
    }
    if (rows.length < 40) throw new Error(`NIST GenAI T2T generators: only ${rows.length} rows`);
    return rows;
  },
};

export default board;
