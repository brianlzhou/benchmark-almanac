import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.25887';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'V-JEPA2') return 'V-JEPA 2';
  if (s === 'WAN 2.1') return 'Wan 2.1 (variant unspecified)';
  if (s === 'WAN 2.2') return 'Wan 2.2 (variant unspecified)';
  if (s === 'KLING') return 'Kling (version unspecified)';
  if (s === 'MiniMax') return 'MiniMax Video (version unspecified)';
  if (s === 'Gen-3') return 'Runway Gen-3 (variant unspecified)';
  return s;
}

const board: Leaderboard = {
  benchmark: 'wr-arena',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Simulative reasoning and planning alongside action simulation and long-horizon forecasting results (Table 1) in World Reasoning Arena (arXiv:2603.25887, CC BY 4.0).',
  headline: 'Step-wise simulative planning accuracy (%) for world models evaluated on the Simulative Reasoning and Planning track, with action simulation and forecasting fidelity attached where reported.',
  parts: {
    agentSimulation: { name: 'Agent Simulation', unit: '%', better: 'higher', note: 'Normalized action simulation fidelity for agent-centric commands (Table 1).' },
    envSimulation: { name: 'Environment Simulation', unit: '%', better: 'higher', note: 'Normalized action simulation fidelity for environment-centric commands (Table 1).' },
    transitionSmoothness: { name: 'Transition Smoothness', unit: '%', better: 'higher', note: 'Long-horizon forecast transition smoothness score (Table 1).' },
    simulationConsistency: { name: 'Simulation Consistency', unit: '%', better: 'higher', note: 'Long-horizon forecast simulation consistency score (Table 1).' },
  },
  stats: {
    openEndedGain: { name: 'Open-Ended Planning Gain', unit: '%', better: 'higher', note: 'Trajectory success-rate gain (percentage points) over pure VLM agent on Open-Ended Sim. (Table 1).' },
    structGain: { name: 'Structured Planning Gain', unit: '%', better: 'higher', note: 'Trajectory success-rate gain (percentage points) over pure VLM agent on Struct. Sim. (Table 1).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t1 = findTable(html, /Table\s+1\s*:.*Action Simulation Fidelity/i);
    const entries: LeaderboardRow[] = [];
    for (const r of t1.rows) {
      if (r.length < 8) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model$/i.test(raw)) continue;
      const stepWise = num(r[5]);
      if (stepWise == null) continue;
      const metrics: Record<string, number> = {};
      const a = num(r[1]); if (a != null) metrics.agentSimulation = a;
      const e = num(r[2]); if (e != null) metrics.envSimulation = e;
      const ts = num(r[3]); if (ts != null) metrics.transitionSmoothness = ts;
      const sc = num(r[4]); if (sc != null) metrics.simulationConsistency = sc;
      const openEnded = num(r[6]); if (openEnded != null) metrics.openEndedGain = openEnded;
      const struct = num(r[7]); if (struct != null) metrics.structGain = struct;
      entries.push({ model: normModel(raw), score: stepWise, metrics });
    }
    return entries;
  },
};

export default board;
