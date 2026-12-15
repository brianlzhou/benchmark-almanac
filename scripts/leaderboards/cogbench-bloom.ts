// CogBench-Bloom evaluates educational question generation across Bloom cognitive levels under standard and adversarial verb-restricted prompts.
// Reads data.json from the live static Hugging Face Space, reporting Standard CSR (%) as the headline score with Adversarial CSR and Adversarial Gap in metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, isoDate, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/cogbench-anonymous/cogbench-leaderboard';
const FEED = `${SPACE}/raw/main/data.json`;

interface Entry {
  model_name: string;
  model_params?: string;
  model_type?: string;
  standard_csr: number;
  adversarial_csr?: number;
  gap?: number;
  constraint_strict?: number;
  prompt_loose?: number;
  constraint_loose?: number;
  ccs_strict_std?: number;
  ccs_adjacent_std?: number;
  ccs_strict_adv?: number;
  ccs_adjacent_adv?: number;
  standard_csr_ci?: [number, number];
}
interface Payload {
  leaderboard: Entry[];
  metadata?: { last_updated?: string };
}

const board: Leaderboard = {
  benchmark: 'cogbench-bloom',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space JSON file, permitted for automated reading under Hugging Face robots.txt.',
  headline: 'Standard prompt constraint satisfaction rate (Standard CSR, %), with Adversarial CSR, Adversarial Gap, loose satisfaction, and Bloom classifier scores in metrics.',
  aliases: {
    'Phi-4 14B': 'phi-4',
    'Mistral Nemo 12B': 'mistral-nemo',
  },
  parts: {
    adversarialCsr: { name: 'Adversarial CSR', group: 'Prompt regime' },
  },
  stats: {
    gap: { name: 'Adversarial gap', unit: '%', better: 'lower', note: 'Drop in constraint satisfaction rate from standard to adversarial verb-restricted prompts.' },
    constraintStrict: { name: 'Constraint strict accuracy', unit: '%', better: 'higher' },
    promptLoose: { name: 'Prompt loose CSR', unit: '%', better: 'higher' },
    constraintLoose: { name: 'Constraint loose accuracy', unit: '%', better: 'higher' },
    ccsStrictStd: { name: 'Bloom CCS strict (standard)', unit: '%', better: 'higher' },
    ccsStrictAdv: { name: 'Bloom CCS strict (adversarial)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Payload>(FEED);
    const updated = isoDate(data.metadata?.last_updated);
    const rows: LeaderboardRow[] = [];
    for (const r of data.leaderboard) {
      if (!r.model_name || typeof r.standard_csr !== 'number' || !Number.isFinite(r.standard_csr)) continue;
      const metrics: Record<string, number> = {};
      const addPct = (key: string, v: number | undefined) => {
        if (typeof v === 'number' && Number.isFinite(v)) metrics[key] = round(v * 100, 2);
      };
      addPct('adversarialCsr', r.adversarial_csr);
      addPct('gap', r.gap);
      addPct('constraintStrict', r.constraint_strict);
      addPct('promptLoose', r.prompt_loose);
      addPct('constraintLoose', r.constraint_loose);
      addPct('ccsStrictStd', r.ccs_strict_std);
      addPct('ccsStrictAdv', r.ccs_strict_adv);

      const ci = r.standard_csr_ci;
      const low = Array.isArray(ci) && typeof ci[0] === 'number' ? round(ci[0] * 100, 2) : undefined;
      const high = Array.isArray(ci) && typeof ci[1] === 'number' ? round(ci[1] * 100, 2) : undefined;

      const size = r.model_params?.match(/^(\d+(?:\.\d+)?)B$/);
      rows.push({
        ...(size ? { params: Number(size[1]) } : {}),
        model: guardSnapshot(r.model_name),
        score: round(r.standard_csr * 100, 2),
        low,
        high,
        date: updated,
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`CogBench-Bloom row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
