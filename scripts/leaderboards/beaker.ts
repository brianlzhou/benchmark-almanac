// BEAKER (arXiv:2611.06911, NeurIPS 2026 Spotlight): expert-curated benchmark for embodied MLLMs in
// self-driving chemical laboratories (1,000 samples across 11 tasks and 4 capability dimensions).
// Parses the main 11-task table (28 MLLMs), joins the 4-dimension summary table and the 95% CI table.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2611.06911';

function cleanName(raw: string): string {
  return raw.replace(/\[\s*\d+\s*\]/g, '').replace(/\s+/g, ' ').trim();
}

function safeNum(raw: string): number {
  const s = (raw ?? '').trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(s)) return Number.NaN;
  return numberCell(s);
}

const board: Leaderboard = {
  benchmark: 'beaker',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.06911',
  feed: `${FEED} (main 11-task table, 4-dimension table and 95% CI table)`,
  terms: 'arXiv HTML rendering of the BEAKER paper, published by the authors on arXiv.',
  aliases: {
    'GPT-5.5': 'gpt-5-5',
    'GPT-5.4': 'gpt-5-4',
    'Claude Opus 4.7': 'claude-opus-4-7',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'Gemini 2.5 Pro': 'gemini-2-5-pro-jun-2025',
    'Gemini 3.1 Pro Preview': 'gemini-3-1-pro',
    'Grok-4.20-Reasoning': 'grok-4-20',
    'Grok-4.20-Non-Reasoning': 'grok-4-20',
    'MiMo-V2-Omni': 'mimo-v2-omni',
    'Qwen3.6-Plus': 'qwen-3-6-plus',
    'Kimi-K2.5': 'kimi-k2-5',
    'Kimi-K2.6': 'kimi-k2-6',
    'MiMo-V2.5': 'mimo-v2-5',
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
    'InternVL3.5-241B-A28B': 'internvl3-5-241b-a28b',
    'Qwen3.5-397B-A17B': 'qwen3-5-397b-a17b',
    'Intern-S1': 'intern-s1',
    'Intern-S1-Pro': 'intern-s1-pro',
    'RoboBrain2.5-8B': 'robobrain-2-5-8b',
    'RynnBrain-8B': 'rynnbrain-8b',
    'MiMo-Embodied-7B': 'mimo-embodied-7b',
  },
  parts: {
    actionability: { name: 'Actionability', group: 'Dimension', unit: '%', better: 'higher' },
    knowledge: { name: 'Knowledge', group: 'Dimension', unit: '%', better: 'higher' },
    experimentation: { name: 'Experimentation', group: 'Dimension', unit: '%', better: 'higher' },
    reasoning: { name: 'Reasoning', group: 'Dimension', unit: '%', better: 'higher' },
    aff: { name: 'Affordance Grounding (AFF)', group: 'Task', unit: '%', better: 'higher' },
    traj: { name: 'Trajectory Planning (TRAJ)', group: 'Task', unit: '%', better: 'higher' },
    eri: { name: 'Equipment and Reagent ID (ERI)', group: 'Task', unit: '%', better: 'higher' },
    ess: { name: 'Experimental Safety and Standards (ESS)', group: 'Task', unit: '%', better: 'higher' },
    sr: { name: 'State Recognition (SR)', group: 'Task', unit: '%', better: 'higher' },
    eas: { name: 'Experimental Apparatus Setup (EAS)', group: 'Task', unit: '%', better: 'higher' },
    eop: { name: 'Experimental Operation Prediction (EOP)', group: 'Task', unit: '%', better: 'higher' },
    svor: { name: 'Short-Video Operation Recognition (SVOR)', group: 'Task', unit: '%', better: 'higher' },
    mvts: { name: 'Mid-Video Temporal Sequencing (MVTS)', group: 'Task', unit: '%', better: 'higher' },
    tsr: { name: 'Temporal Step Reasoning (TSR)', group: 'Task', unit: '%', better: 'higher' },
    lvpr: { name: 'Long-Video Procedure Reasoning (LVPR)', group: 'Task', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbls = paperTables(html).map(grid);

    const mainTbl = tbls.find(
      (g) => g.length >= 30 && g[0]?.[0] === 'Model' && g[1]?.some((c) => /AFF/.test(c)) && g[1]?.some((c) => /Overall/.test(c)),
    );
    if (!mainTbl) throw new Error('BEAKER main 11-task table not found');

    const dimTbl = tbls.find(
      (g) => g.length >= 30 && g[0]?.some((c) => /Capability Dimension/.test(c)) && g[1]?.some((c) => /Action/.test(c)),
    );
    const ciTbl = tbls.find(
      (g) => g.length >= 25 && g[0]?.[0] === 'Model' && g[0]?.some((c) => /95% CI/.test(c)),
    );

    const dimMap = new Map<string, { actionability: number; knowledge: number; experimentation: number; reasoning: number }>();
    if (dimTbl) {
      for (const r of dimTbl.slice(2)) {
        const name = cleanName(r[0] ?? '');
        const a = safeNum(r[1] ?? '');
        const k = safeNum(r[2] ?? '');
        const e = safeNum(r[3] ?? '');
        const re = safeNum(r[4] ?? '');
        if (name && Number.isFinite(a) && Number.isFinite(k) && Number.isFinite(e) && Number.isFinite(re)) {
          dimMap.set(name, { actionability: a, knowledge: k, experimentation: e, reasoning: re });
        }
      }
    }

    const ciMap = new Map<string, { low: number; high: number }>();
    if (ciTbl) {
      for (const r of ciTbl.slice(1)) {
        const name = cleanName(r[0] ?? '');
        const m = (r[2] ?? '').match(/\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]/);
        if (name && m) ciMap.set(name, { low: Number(m[1]), high: Number(m[2]) });
      }
    }

    const taskKeys = ['aff', 'traj', 'eri', 'ess', 'sr', 'eas', 'eop', 'svor', 'mvts', 'tsr', 'lvpr'] as const;
    const rows: LeaderboardRow[] = [];
    let currentOpen: boolean | undefined;

    for (const r of mainTbl.slice(2)) {
      const raw = cleanName(r[0] ?? '');
      if (!raw) continue;
      if (/open-source models/i.test(raw)) {
        currentOpen = true;
        continue;
      }
      if (/closed-source models/i.test(raw)) {
        currentOpen = false;
        continue;
      }
      if (/^(Human|Mean\b|Chemistry-specialized|Science-oriented|Embodied Brain|General Multimodal)/i.test(raw)) continue;

      const overall = safeNum(r[12] ?? '');
      if (!Number.isFinite(overall)) continue;

      const metrics: Record<string, number> = {};
      const dims = dimMap.get(raw);
      if (dims) Object.assign(metrics, dims);
      for (let i = 0; i < taskKeys.length; i++) {
        const v = safeNum(r[i + 1] ?? '');
        if (Number.isFinite(v)) metrics[taskKeys[i]] = v;
      }

      let model = raw;
      let setting: string | undefined;
      if (raw === 'Grok-4.20-Reasoning') {
        model = 'Grok-4.20-Reasoning';
        setting = 'Reasoning';
      } else if (raw === 'Grok-4.20-Non-Reasoning') {
        model = 'Grok-4.20-Non-Reasoning';
        setting = 'Non-reasoning';
      }

      const ci = ciMap.get(raw);
      rows.push({
        model,
        score: overall,
        ...(setting ? { setting } : {}),
        ...(currentOpen !== undefined ? { open: currentOpen } : {}),
        ...(ci ? { low: ci.low, high: ci.high } : {}),
        metrics,
      });
    }

    return checked(rows, 28);
  },
};

export default board;
