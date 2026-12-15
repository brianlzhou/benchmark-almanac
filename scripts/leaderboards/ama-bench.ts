// AMA-Bench evaluates agent memory systems and base models across 6 domains and 4 capability types.
// Reads the live Hugging Face Space JSONL records and qa_distribution.json weights to compute the
// official weighted overall accuracy (%) and per-domain / per-capability breakdowns.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';
import { guardSnapshot, isoDate, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/AMA-bench/AMA-bench-Leaderboard';
const RAW = `${SPACE}/raw/main`;
const FEED = `${RAW}/data/model.jsonl`;
const AGENT_FEED = `${RAW}/data/agent.jsonl`;
const DIST_FEED = `${RAW}/data/qa_distribution.json`;

type CapEntry = Record<string, number>;
interface ModelEntry {
  model: string;
  Date?: string;
  verified?: boolean;
  Score: Record<string, CapEntry[]>;
}
interface AgentEntry {
  agent_name: string;
  model_family: string;
  Date?: string;
  verified?: boolean;
  Score: Record<string, CapEntry[]>;
}
interface QaDist {
  domain_distribution: Record<string, {
    qa_ratio: number;
    problem_types: Record<string, { ratio_in_domain: number; ratio_overall: number }>;
  }>;
}

const CAP_MAP: Record<string, string> = {
  A: 'recall',
  B: 'causalInference',
  C: 'stateUpdating',
  D: 'stateAbstraction',
};

const DOM_MAP: Record<string, string> = {
  GAME: 'game',
  EMBODIED_AI: 'embodiedAi',
  WEB: 'web',
  TEXT2SQL: 'text2sql',
  OPENWORLD_QA: 'openworldQa',
  SOFTWARE: 'software',
};

function scoreEntry(scoreObj: Record<string, CapEntry[]>, dist: QaDist): { score: number; metrics: Record<string, number> } | null {
  let wSum = 0;
  let wTot = 0;
  const capSum: Record<string, number> = {};
  const capW: Record<string, number> = {};
  const metrics: Record<string, number> = {};

  for (const [dom, caps] of Object.entries(scoreObj)) {
    const domDist = dist.domain_distribution[dom];
    if (!domDist) continue;
    let dSum = 0;
    let dW = 0;
    for (const item of caps) {
      for (const [cap, val] of Object.entries(item)) {
        if (typeof val !== 'number' || !Number.isFinite(val)) continue;
        const pt = domDist.problem_types[cap];
        if (!pt) continue;
        wSum += val * pt.ratio_overall;
        wTot += pt.ratio_overall;
        dSum += val * pt.ratio_in_domain;
        dW += pt.ratio_in_domain;
        capSum[cap] = (capSum[cap] ?? 0) + val * pt.ratio_overall;
        capW[cap] = (capW[cap] ?? 0) + pt.ratio_overall;
      }
    }
    const domKey = DOM_MAP[dom];
    if (domKey && dW > 0) metrics[domKey] = round((dSum / dW) * 100, 2);
  }
  if (wTot < 0.99) return null;
  for (const [cap, key] of Object.entries(CAP_MAP)) {
    if ((capW[cap] ?? 0) > 0) metrics[key] = round((capSum[cap] / capW[cap]) * 100, 2);
  }
  return { score: round((wSum / wTot) * 100, 2), metrics };
}

const board: Leaderboard = {
  benchmark: 'ama-bench',
  url: SPACE,
  feed: FEED,
  terms: 'Apache-2.0 Hugging Face Space, and Hugging Face robots.txt permits reading public raw files.',
  harnesses: 'system',
  verified: 'verified by the AMA-Bench team',
  parts: {
    game: { name: 'Game', group: 'Domain' },
    embodiedAi: { name: 'Embodied AI', group: 'Domain' },
    web: { name: 'Web', group: 'Domain' },
    text2sql: { name: 'Text2SQL', group: 'Domain' },
    openworldQa: { name: 'Open-World QA', group: 'Domain' },
    software: { name: 'Software', group: 'Domain' },
    recall: { name: 'Recall', group: 'Capability' },
    causalInference: { name: 'Causal Inference', group: 'Capability' },
    stateUpdating: { name: 'State Updating', group: 'Capability' },
    stateAbstraction: { name: 'State Abstraction', group: 'Capability' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [dist, modelText, agentText] = await Promise.all([
      fetchJson<QaDist>(DIST_FEED),
      fetchText(FEED),
      fetchText(AGENT_FEED),
    ]);
    const rows: LeaderboardRow[] = [];

    for (const line of modelText.trim().split(/\r?\n/)) {
      if (!line.trim()) continue;
      const entry = JSON.parse(line) as ModelEntry;
      const scored = scoreEntry(entry.Score, dist);
      if (!scored) continue;
      rows.push({
        model: guardSnapshot(entry.model),
        score: scored.score,
        date: isoDate(entry.Date),
        verified: typeof entry.verified === 'boolean' ? entry.verified : undefined,
        metrics: scored.metrics,
      });
    }

    for (const line of agentText.trim().split(/\r?\n/)) {
      if (!line.trim()) continue;
      const entry = JSON.parse(line) as AgentEntry;
      const scored = scoreEntry(entry.Score, dist);
      if (!scored) continue;
      rows.push({
        model: guardSnapshot(entry.model_family),
        harness: entry.agent_name.trim(),
        score: scored.score,
        date: isoDate(entry.Date),
        verified: typeof entry.verified === 'boolean' ? entry.verified : undefined,
        metrics: scored.metrics,
      });
    }

    if (rows.length < 5) throw new Error(`AMA-Bench row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
