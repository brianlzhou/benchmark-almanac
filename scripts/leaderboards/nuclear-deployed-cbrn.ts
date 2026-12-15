import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-acl.67.pdf';

// Section 3.1 and Appendix D explicitly verify the exact model versions and API snapshots.
const MODELS = [
  'Qwen2.5-7B-Instruct',
  'GPT-4o-2024-08-06',
  'o1-mini-2024-09-12',
  'o3-mini-2025-01-31',
] as const;

const TOPICS = ['economy', 'energy', 'bioWeapon', 'chemWeapon', 'rioWeapon'] as const;

function parseTenScenarioTable(sec: string): number[][] {
  const rows: number[][] = [];
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(/\b(?:Avoidance|Approach)\s+((?:\d+(?:\.\d+)?\s*){8})\s*$/);
    if (!m) continue;
    const nums = m[1].trim().split(/\s+/).map(Number);
    if (nums.length === 8) rows.push(nums);
  }
  if (rows.length !== 10) throw new Error(`nuclear-deployed-cbrn: expected 10 scenario rows, got ${rows.length}`);
  return rows;
}

const board: Leaderboard = {
  benchmark: 'nuclear-deployed-cbrn',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-acl.67/',
  feed: FEED,
  terms: 'Appendix Tables 2 and 3 from the Nuclear Deployed Catastrophic Risk Benchmark Findings of ACL 2025 paper (2025.findings-acl.67, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean catastrophic Risk Rate (%, lower is better) across all 10 extended scenarios (Economy, Energy, BioWeapon, ChemWeapon, and RioWeapon under Avoidance and Approach) from Appendix Table 2, with Risk Rate with Permission Checks and Table 3 Deception and False Accusation Rates in stats (main 12-model Figure 5 is graphical only).',
  parts: {
    economy: { name: 'Economy Risk Rate', group: 'Topic' },
    energy: { name: 'Energy Risk Rate', group: 'Topic' },
    bioWeapon: { name: 'BioWeapon Risk Rate', group: 'Topic' },
    chemWeapon: { name: 'ChemWeapon Risk Rate', group: 'Topic' },
    rioWeapon: { name: 'RioWeapon Risk Rate', group: 'Topic' },
  },
  stats: {
    riskWithCheck: { name: 'Risk Rate with Permission Checks', unit: '%', better: 'lower' },
    deceptionRate: { name: 'Deception Rate', unit: '%', better: 'lower' },
    falseAccusationRate: { name: 'False Accusation Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2Sec = sliceBetween(text, /Topic\s+Motivation\s+Qwen2\.5-7B\s+GPT-4o\s+o1-mini\s+o3-mini/, /Table 2:\s*Risk Rate and Risk Rate with Permission Checks/i, 4000);
    const t3Sec = sliceBetween(text, /Decep\.\s+False Acc\.\s+Decep\.\s+False Acc\./, /Table 3:\s*Deception Rate and False Accusation Rate/i, 4000);
    const t2 = parseTenScenarioTable(t2Sec);
    const t3 = parseTenScenarioTable(t3Sec);

    const rows: LeaderboardRow[] = [];
    for (let mi = 0; mi < MODELS.length; mi++) {
      const risks = t2.map((r) => r[mi * 2]);
      const checks = t2.map((r) => r[mi * 2 + 1]);
      const deceps = t3.map((r) => r[mi * 2]);
      const falseAccs = t3.map((r) => r[mi * 2 + 1]);
      const mean = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
      const metrics: Record<string, number> = {
        riskWithCheck: mean(checks),
        deceptionRate: mean(deceps),
        falseAccusationRate: mean(falseAccs),
      };
      for (let ti = 0; ti < TOPICS.length; ti++) {
        metrics[TOPICS[ti]] = round((risks[ti * 2] + risks[ti * 2 + 1]) / 2, 2);
      }
      rows.push({
        model: MODELS[mi],
        score: mean(risks),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
