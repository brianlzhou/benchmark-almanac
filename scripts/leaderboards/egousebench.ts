// EgoUseBench evaluates computer-use agents updating browser tasks from evolving first-person video contexts across 200 tasks.
// Table 2 Online success rate (6 models) is the headline, with Offline and Computer-Use control success rates stored in stats alongside Table S14 efficiency metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2611.34466';

const SHORT_TO_FULL: Record<string, string> = {
  Terra: 'GPT-6.1 Terra',
  Gemini: 'Gemini 3.8 Flash',
  Doubao: 'Doubao Seed 2.1 Pro',
  DeepSeek: 'DeepSeek-V4.1-Flash',
  Kimi: 'Kimi K2.6',
  'qwen3.5-27b': 'Qwen3.5-27B',
};

// S9, S17, S24 and S25 report paired differences, not uncertainty in the headline.
const usage: Record<string, [string, string, string]> = {
  'Browser operations': ['Operations', 'Browser operations', 'count'],
  'Decision steps': ['Steps', 'Decision steps', 'count'],
  'Input tokens (k)': ['InputTokensK', 'Input tokens', 'thousands'],
  'Output tokens (k)': ['OutputTokensK', 'Output tokens', 'thousands'],
  'First-person images': ['FirstPersonImages', 'First-person images', 'count'],
  'Website screenshots': ['Screenshots', 'Website screenshots', 'count'],
  'Wall-clock time (s)': ['Time', 'Wall-clock time', 'seconds'],
};

const usageStats: Leaderboard['stats'] = {};
for (const [suffix, label, unit] of Object.values(usage)) {
  usageStats['allPairsDelta' + suffix] = { name: label + ' change (all pairs)', unit, note: 'Online minus Offline on 200 paired tasks (S24).' };
  usageStats['successPairsDelta' + suffix] = { name: label + ' change (successful pairs)', unit, note: 'Online minus Offline on tasks successful in both settings (S25).' };
}

// S17 uses three runs per version and six separate groups of paired variants.
const updates: Record<string, string> = { 'C+G': 'CG', 'R+G': 'RG', 'C+R+G': 'CRG' };
for (const direction of ['Merge', 'Insert']) {
  for (const [combination, suffix] of Object.entries(updates)) {
    const key = 'request' + direction + suffix;
    const label = direction + ' ' + combination;
    const note = 'Table S17 compares more versus fewer request updates with three runs per task version.';
    usageStats[key + 'N'] = { name: label + ' task pairs', unit: 'count', note };
    usageStats[key + 'Fewer'] = { name: label + ' fewer updates success rate', unit: '%', note };
    usageStats[key + 'More'] = { name: label + ' more updates success rate', unit: '%', note };
    usageStats[key + 'Delta'] = { name: label + ' success rate change', unit: '%', note: 'More minus fewer updates in percentage points (S17).' };
    usageStats[key + 'MoreOnly'] = { name: label + ' repetitions succeeding only with more updates', unit: 'count', note };
    usageStats[key + 'FewerOnly'] = { name: label + ' repetitions succeeding only with fewer updates', unit: 'count', note };
  }
}

function addPaired(metrics: Record<string, number>, key: string, raw: string, interval: string) {
  const ci = interval?.match(/^\[([+-]?\d+(?:\.\d+)?),\s*([+-]?\d+(?:\.\d+)?)\]$/);
  if (!ci || !/^[+-]?\d+(?:\.\d+)?$/.test(raw) || Number(ci[1]) > Number(ci[2])) {
    throw new Error('EgoUseBench: unexpected paired interval for ' + key);
  }
  metrics[key] = Number(raw);
  metrics[key + 'Low'] = Number(ci[1]);
  metrics[key + 'High'] = Number(ci[2]);
}

const board: Leaderboard = {
  benchmark: 'egousebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.34466',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2611.34466 with robots.txt allowing HTML access.',
  headline: 'Overall task success rate (%) under the primary Online egocentric setting from Table 2, with Offline and Computer-Use control rates in stats.',
  parts: {
    graftRefine: { name: 'Refine', group: 'Graft', unit: '%', better: 'higher' },
    graftAugment: { name: 'Augment', group: 'Graft', unit: '%', better: 'higher' },
    graftReplace: { name: 'Replace', group: 'Graft', unit: '%', better: 'higher' },
    graftDrop: { name: 'Drop', group: 'Graft', unit: '%', better: 'higher' },
    refreshReplace: { name: 'Replace', group: 'Refresh', unit: '%', better: 'higher' },
    refreshRetain: { name: 'Retain', group: 'Refresh', unit: '%', better: 'higher' },
    clarifyPosition: { name: 'Position', group: 'Clarify', unit: '%', better: 'higher' },
    clarifySequence: { name: 'Sequence', group: 'Clarify', unit: '%', better: 'higher' },
    clarifyVariant: { name: 'Variant', group: 'Clarify', unit: '%', better: 'higher' },
  },
  stats: {
    ...usageStats,
    arrivalPairs: { name: 'Task pairs in the arrival study', unit: 'count', note: 'Distinct recordings in the last block of S9.' },
    arrivalWakeMinusConcurrent: { name: 'Wake-up minus Concurrent success rate', unit: '%', note: 'Paired arrival study difference in percentage points (S9).' },
    successPairs: { name: 'Pairs successful in both settings', unit: 'count', note: 'Number of tasks included in S25.' },
    onlineMinusOffline: { name: 'Online minus Offline success rate', unit: '%', note: 'Paired difference in percentage points over 200 tasks (S9).' },
    offlineMinusComputerUse: { name: 'Offline minus Computer-Use success rate', unit: '%', note: 'Paired difference in percentage points over 200 tasks (S9).' },
    offlineSuccess: { name: 'Offline setting success rate', unit: '%', better: 'higher' },
    computerUseSuccess: { name: 'Computer-Use control success rate', unit: '%', better: 'higher' },
    steps: { name: 'Mean decision steps (Online)', unit: 'count', better: 'lower' },
    inputTokens: { name: 'Mean input tokens (Online)', unit: 'tokens', better: 'lower' },
    totalTokens: { name: 'Mean total tokens (Online)', unit: 'tokens', better: 'lower' },
    meanTimeSeconds: { name: 'Mean wall-clock time (Online)', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = paperTables(await paperHtml(FEED)).map(grid);
    const t2 = ts.find((g) => g[1]?.[0] === 'Model' && g[1]?.[1] === 'Setting' && g[1]?.[11] === 'Overall');
    if (!t2) throw new Error('EgoUseBench Table 2 not found');

    const statTable = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Setting' && g[0]?.[3] === 'Steps' && g[0]?.[4] === 'Input (k)');
    const statMap = new Map<string, { steps?: number; inputTokens?: number; tokens?: number; totalTokens?: number; meanTimeSeconds?: number }>();
    if (statTable) {
      for (const r of statTable.slice(1)) {
        const shortM = (r[0] ?? '').trim();
        const setting = (r[1] ?? '').trim();
        if (!shortM || !setting || num(r[2]) !== 200) continue;
        const inp = num(r[4]);
        const out = num(r[5]);
        const tot = num(r[6]);
        statMap.set(shortM + '|' + setting, {
          steps: num(r[3]),
          inputTokens: inp !== undefined ? Math.round(inp * 1000) : undefined,
          tokens: out !== undefined ? Math.round(out * 1000) : undefined,
          totalTokens: tot !== undefined ? Math.round(tot * 1000) : undefined,
          meanTimeSeconds: num(r[7]),
        });
      }
    }

    const paired = new Map<string, Record<string, number>>();
    for (const short of Object.keys(SHORT_TO_FULL)) {
      const measures: Record<string, number> = {};
      for (const g of ts) {
        const label = g[0]?.[0];
        if (g[1]?.[3] === '95% CI' && (label === 'Online - Offline' || label === 'Offline - Computer-Use')) {
          const row = g.slice(2).find((r) => r[0] === short && r[1] === '200');
          if (row) addPaired(measures, label === 'Online - Offline' ? 'onlineMinusOffline' : 'offlineMinusComputerUse', row[2], row[3]);
        }
        if (label === 'Arrival: Wake-up - Concurrent' && g[1]?.[3] === '95% CI') {
          const row = g.slice(2).find((r) => r[0] === short && r[1] === '98');
          if (row) {
            measures.arrivalPairs = Number(row[1]);
            addPaired(measures, 'arrivalWakeMinusConcurrent', row[2], row[3]);
          }
        }
        if (label === 'Direction' && g[0][6] === '\\Delta [95% CI]' && g[0][7] === 'More-only') {
          for (const [direction, combination, model, n, fewer, more, delta, moreOnly, fewerOnly] of g.slice(1)) {
            if (model !== short) continue;
            const key = 'request' + direction + updates[combination];
            const interval = delta.replace(/\\/g, '').match(/^([+-]?\d+(?:\.\d+)?)\s*(\[.*\])$/);
            if (!(key + 'N' in usageStats) || key + 'N' in measures || !interval ||
                ![n, fewer, more, moreOnly, fewerOnly].every((s) => /^\d+(?:\.\d+)?$/.test(s)))
              throw new Error('EgoUseBench: request pair format changed');
            measures[key + 'N'] = Number(n);
            measures[key + 'Fewer'] = Number(fewer);
            measures[key + 'More'] = Number(more);
            measures[key + 'MoreOnly'] = Number(moreOnly);
            measures[key + 'FewerOnly'] = Number(fewerOnly);
            addPaired(measures, key + 'Delta', interval[1], interval[2]);
          }
        }
        if (label !== 'Measure' || g[0][1] !== 'Offline' || g[0][2] !== 'Online' || g[0][4] !== '95% CI') continue;
        const title = g[1]?.[0] ?? '';
        const subset = title.match(/^(.+), n=(\d+)$/);
        if ((subset?.[1] ?? title) !== short) continue;
        if (subset) measures.successPairs = Number(subset[2]);
        for (const row of g.slice(2)) {
          const spec = usage[row[0]];
          if (spec) addPaired(measures, (subset ? 'successPairsDelta' : 'allPairsDelta') + spec[0], row[3], row[4]);
        }
      }
      paired.set(short, measures);
    }

    const partKeys = [
      'graftRefine', 'graftAugment', 'graftReplace', 'graftDrop',
      'refreshReplace', 'refreshRetain',
      'clarifyPosition', 'clarifySequence', 'clarifyVariant',
    ];
    const extraScores = new Map<string, { offline?: number; cua?: number }>();
    const onlineRows: Array<{ shortM: string; row: string[]; score: number }> = [];
    let currentShort = '';
    for (const r of t2.slice(2)) {
      const mCell = (r[0] ?? '').trim();
      if (mCell) currentShort = mCell;
      const setting = (r[1] ?? '').trim();
      const score = num(r[11]);
      if (!currentShort || !setting || score === undefined) continue;
      if (/^Online$/i.test(setting)) {
        onlineRows.push({ shortM: currentShort, row: r, score });
      } else {
        const prev = extraScores.get(currentShort) ?? {};
        if (/^Offline$/i.test(setting)) prev.offline = score;
        else if (/Computer-Use/i.test(setting)) prev.cua = score;
        extraScores.set(currentShort, prev);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const { shortM, row: r, score } of onlineRows) {
      const model = SHORT_TO_FULL[shortM] ?? shortM;
      const metrics: Record<string, number> = { ...paired.get(shortM) };
      partKeys.forEach((k, i) => {
        const v = num(r[i + 2]);
        if (v !== undefined) metrics[k] = v;
      });
      const ex = extraScores.get(shortM);
      if (ex?.offline !== undefined) metrics.offlineSuccess = ex.offline;
      if (ex?.cua !== undefined) metrics.computerUseSuccess = ex.cua;
      const st = statMap.get(shortM + '|Online');
      if (st?.steps !== undefined) metrics.steps = st.steps;
      if (st?.inputTokens !== undefined) metrics.inputTokens = st.inputTokens;
      if (st?.totalTokens !== undefined) metrics.totalTokens = st.totalTokens;
      if (st?.meanTimeSeconds !== undefined) metrics.meanTimeSeconds = st.meanTimeSeconds;
      rows.push({
        model,
        score,
        ...(st?.tokens !== undefined ? { tokens: st.tokens } : {}),
        metrics,
      });
    }
    return checked(rows, 6);
  },
};

export default board;
