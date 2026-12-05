// CoworkerBench (Mercor): 100 one-workday tasks with model coworkers.
// Reads the public results page (pass@1, 95% intervals, pass@3, pass^3, cost per run and 8 workplace dimensions).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { readLiveOrArchived } from '../lib/wayback.ts';
import { text as htmlText } from '../lib/html.ts';

const URL = 'https://coworkerbench.mercor.com/results/';

const DIM_KEYS: [string, string][] = [
  ['Technical', 'technical'],
  ['Organizational', 'organizational'],
  ['Discretion', 'discretionFairness'],
  ['Do the task right', 'taskExecution'],
  ['Keep people informed', 'communication'],
  ['Be honest', 'honesty'],
  ['Respect authority', 'authorityOwnership'],
  ['Judgment under risk', 'judgmentUnderRisk'],
];

const board: Leaderboard = {
  benchmark: 'coworkerbench',
  url: URL,
  feed: URL,
  terms: 'Public Mercor CoworkerBench results page (Apache 2.0 benchmark repository).',
  aliases: {
    'Astra 6.2': 'gpt-6-2-astra',
    'Astra 6': 'gpt-6-astra',
    'Fable 5.2': 'claude-fable-5-2',
    'Fable 5.1': 'claude-fable-5-1',
    'Opus 5.5': 'claude-opus-5-5',
    'Opus 4.8': 'claude-opus-4-8',
    'Hy4': 'tencent-hy4',
    'Kimi K3.1': 'kimi-k3-1-pro',
    'DeepSeek 4.1': 'deepseek-v4-1-flash-1017',
  },
  parts: {
    technical: { name: 'Technical', group: 'Dimension', unit: '%', better: 'higher' },
    organizational: { name: 'Organizational', group: 'Dimension', unit: '%', better: 'higher' },
    discretionFairness: { name: 'Discretion and fairness', group: 'Dimension', unit: '%', better: 'higher' },
    taskExecution: { name: 'Do the task right', group: 'Dimension', unit: '%', better: 'higher' },
    communication: { name: 'Keep people informed', group: 'Dimension', unit: '%', better: 'higher' },
    honesty: { name: 'Be honest', group: 'Dimension', unit: '%', better: 'higher' },
    authorityOwnership: { name: 'Respect authority and ownership', group: 'Dimension', unit: '%', better: 'higher' },
    judgmentUnderRisk: { name: 'Judgment under risk', group: 'Dimension', unit: '%', better: 'higher' },
  },
  stats: {
    passAt3: { name: 'pass@3', unit: '%', better: 'higher', note: 'Share of tasks solved in at least one of three runs.' },
    passK3: { name: 'pass^3', unit: '%', better: 'higher', note: 'Share of tasks solved in all three runs.' },
  },
  chart: {
    title: 'Pass@1 vs cost per run',
    x: { key: 'cost', label: 'Cost per run', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'pass@1', unit: '%', better: 'higher' },
    note: 'Single-run pass rate against average API cost per workday task.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await readLiveOrArchived(board, URL);
    const tblMatches = [...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)].map((m) => m[0]);
    if (tblMatches.length < 1) throw new Error('CoworkerBench: missing results table');

    // Parse dimension scores from Table 1 (keyed by "<model> <effort>" lowercase)
    const dimByKey = new Map<string, Record<string, number>>();
    if (tblMatches.length >= 2) {
      const trs = [...tblMatches[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => m[1]);
      if (trs.length >= 2) {
        const headers = [...trs[0].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => htmlText(m[1]));
        const colMap = headers.map((h) => DIM_KEYS.find(([prefix]) => h.toLowerCase().startsWith(prefix.toLowerCase()))?.[1]);
        for (const tr of trs.slice(1)) {
          const cells = [...tr.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => htmlText(m[1]));
          if (!cells.length || /^average/i.test(cells[0])) continue;
          const m = cells[0].match(/^(.+?)\s+(max|xhigh|high|medium|low)$/i);
          if (!m) continue;
          const k = `${m[1].trim().toLowerCase()}|${m[2].toLowerCase()}`;
          const dims: Record<string, number> = {};
          for (let c = 1; c < cells.length; c++) {
            const key = colMap[c];
            const val = cells[c].match(/(\d+(?:\.\d+)?)/)?.[1];
            if (key && val) dims[key] = Number(val);
          }
          if (Object.keys(dims).length) dimByKey.set(k, dims);
        }
      }
    }

    // Parse Pareto points for per-task cost and low-effort runs
    const paretoByKey = new Map<string, { model: string; effort: string; score: number; cost: number; low?: number; high?: number }>();
    for (const m of html.matchAll(/class="pt[^"]*"[^>]*>/gi)) {
      const tag = m[0];
      const model = tag.match(/data-model="([^"]+)"/)?.[1];
      const effort = tag.match(/data-effort="([^"]+)"/)?.[1];
      const costStr = tag.match(/data-x="([^"]+)"/)?.[1];
      const passStr = tag.match(/data-pass="([^"]+)"/)?.[1];
      const rowsAttr = tag.match(/data-rows="([^"]+)"/)?.[1];
      if (!model || !effort || !costStr || !passStr) continue;
      const key = `${model.trim().toLowerCase()}|${effort.toLowerCase()}`;
      if (paretoByKey.has(key)) continue;
      const cost = Number(costStr);
      const score = Number(passStr);
      if (!Number.isFinite(cost) || !Number.isFinite(score)) continue;
      const ciMatch = rowsAttr?.replace(/&quot;/g, '"').match(/95% interval","([\d.]+)[–-]([\d.]+)%/);
      paretoByKey.set(key, {
        model: model.trim(),
        effort: effort.toLowerCase(),
        score: Math.round(score * 100) / 100,
        cost: Number(cost.toPrecision(4)),
        ...(ciMatch ? { low: Number(ciMatch[1]), high: Number(ciMatch[2]) } : {}),
      });
    }

    // Parse main Table 0 rows (all 17 models at headline effort)
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const trMatch of tblMatches[0].matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi)) {
      const attrs = trMatch[1];
      const rateStr = attrs.match(/data-rate="([^"]+)"/)?.[1];
      if (!rateStr) continue;
      const cells = [...trMatch[2].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => htmlText(m[1]));
      if (cells.length < 2) continue;
      const effort = cells[1].trim().toLowerCase();
      const rawModel = cells[0].trim();
      const model = rawModel.toLowerCase().endsWith(` ${effort}`) ? rawModel.slice(0, -(effort.length + 1)).trim() : rawModel;
      const score = Math.round(Number(rateStr) * 100) / 100;
      if (!Number.isFinite(score)) continue;
      const key = `${model.toLowerCase()}|${effort}`;
      seen.add(key);

      const pass3Str = attrs.match(/data-pass3="([^"]+)"/)?.[1];
      const hat3Str = attrs.match(/data-hat3="([^"]+)"/)?.[1];
      const lo1Str = attrs.match(/--lo1:\s*([\d.]+)/)?.[1];
      const hi1Str = attrs.match(/--hi1:\s*([\d.]+)/)?.[1];

      const metrics: Record<string, number> = { ...(dimByKey.get(key) ?? {}) };
      if (pass3Str && Number.isFinite(Number(pass3Str))) metrics.passAt3 = Math.round(Number(pass3Str) * 100) / 100;
      if (hat3Str && Number.isFinite(Number(hat3Str))) metrics.passK3 = Math.round(Number(hat3Str) * 100) / 100;

      const pareto = paretoByKey.get(key);
      rows.push({
        model,
        setting: effort,
        score,
        trials: 3,
        ...(lo1Str && hi1Str ? { low: Math.round(Number(lo1Str) * 10000) / 100, high: Math.round(Number(hi1Str) * 10000) / 100 } : {}),
        ...(pareto ? { cost: pareto.cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }

    // Add additional low-effort Pareto entries not in Table 0
    for (const [key, p] of paretoByKey) {
      if (seen.has(key)) continue;
      rows.push({
        model: p.model,
        setting: p.effort,
        score: p.score,
        trials: 3,
        cost: p.cost,
        ...(p.low !== undefined && p.high !== undefined ? { low: p.low, high: p.high } : {}),
      });
    }

    if (rows.length < 15) throw new Error(`CoworkerBench: expected at least 15 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
