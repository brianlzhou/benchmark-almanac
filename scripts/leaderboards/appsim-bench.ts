import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Claude-Opus-4.7': 'Claude Opus 4.7',
  'Claude-Sonnet-4.6': 'Claude Sonnet 4.6',
  'Claude-Haiku-4.5': 'Claude Haiku 4.5',
  'Claude-Sonnet-4.5': 'Claude Sonnet 4.5',
  'Gemini-3-Pro': 'Gemini 3 Pro',
  'Gemini-3.1-Pro': 'Gemini 3.1 Pro',
};

const board: Leaderboard = {
  benchmark: 'appsim-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1620/',
  feed: 'https://aclanthology.org/2026.emnlp-main.1620.pdf',
  terms: 'Tables 2 and 3 from the AppSim-Bench paper at EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall task completion accuracy (%) across all 557 human-verified mobile GUI tasks over 17 Chinese and English simulated apps from Table 2.',
  parts: {
    zhApps: { name: 'Chinese Apps (283 tasks)', group: 'Ecosystem' },
    enApps: { name: 'English Apps (274 tasks)', group: 'Ecosystem' },
    short: { name: 'Short Tasks (<=5 steps)', group: 'Task Length' },
    medium: { name: 'Medium Tasks (6-10 steps)', group: 'Task Length' },
    long: { name: 'Long Tasks (>=11 steps)', group: 'Task Length' },
    counting: { name: 'Counting', group: 'Numerical Reasoning' },
    arithmetic: { name: 'Arithmetic', group: 'Numerical Reasoning' },
    comparison: { name: 'Numeric Comparison', group: 'Numerical Reasoning' },
    threshold: { name: 'Threshold Filtering', group: 'Numerical Reasoning' },
  },
  stats: {
    avgActions: { name: 'Average Valid Actions', unit: 'count', better: 'lower', note: 'Average number of valid GUI actions across all tasks from Table 3.' },
    actionOverhead: { name: 'Action Overhead', unit: 'score', better: 'lower', note: 'Ratio of valid actions to human reference steps on successful tasks from Table 3.' },
    budgetExhausted: { name: 'Budget-Exhausted Runs', unit: 'count', better: 'lower', note: 'Number of trajectories exhausting the 50-step budget from Table 3.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const t2 = sliceBetween(text, /Table\s+2:\s*Accuracy summary on AppSim-Bench/, /4\.2\s+Main Results|General-purpose agents achieve/, 6000);
    const t3 = sliceBetween(text, /Table\s+3:\s*Action efficiency and budget-exhaustion/, /4\.3\s+|Action efficiency|Overall,/, 5000);

    const effMap = new Map<string, [number, number, number]>();
    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.-]+)\s+\d+\.\d+%\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+)\s+\d+\.\d+%/);
      if (!m) continue;
      effMap.set(cleanCell(m[1]), [Number(m[2]), Number(m[3]), Number(m[4])]);
    }

    const out: LeaderboardRow[] = [];
    for (const line of t2.split(/\r?\n/)) {
      // Strip delta annotations like ↓4.58%† or ↑1.20% before parsing the 10 percentage columns
      const cleaned = line.replace(/[↓↑]\d+\.\d+%†?/g, ' ');
      const m = cleaned.match(/^\s*([A-Za-z][A-Za-z0-9.-]+)\s+((?:\d+\.\d+%\s+){9}\d+\.\d+%)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      const n = m[2].trim().split(/\s+/).map((tok) => Number(tok.replace(/%$/, '')));
      const metrics: Record<string, number> = {
        zhApps: n[1],
        enApps: n[2],
        short: n[3],
        medium: n[4],
        long: n[5],
        counting: n[6],
        arithmetic: n[7],
        comparison: n[8],
        threshold: n[9],
      };
      const eff = effMap.get(raw);
      if (eff) {
        metrics.avgActions = eff[0];
        metrics.actionOverhead = eff[1];
        metrics.budgetExhausted = eff[2];
      }
      out.push({
        model,
        score: n[0],
        metrics,
      });
    }
    if (out.length !== 19) throw new Error(`appsim-bench: expected 19 rows, got ${out.length}`);
    return out;
  },
};

export default board;
