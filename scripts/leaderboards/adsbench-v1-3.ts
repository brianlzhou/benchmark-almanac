// AdsBench v1.3 (Parallel AI Research): 25 held-out Google Ads analysis tasks, 3 attempts each (75 attempts).
// The blind test leaderboard (Table A) ranks standalone models and Parallel AI's first-party product harness
// by first-try pass@1 (%). Standalone model harnesses are marked as reference harnesses so Parallel's product
// tiers remain agent systems rather than bare model scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const PAGE = 'https://www.withparallel.ai/research/google-ads-ai-agent-benchmark-2027';

const pct = (s: string | undefined): number | undefined => {
  const m = s?.match(/(\d+(?:\.\d+)?)%/);
  return m ? Number(m[1]) : undefined;
};

const fracPct = (s: string | undefined, re: RegExp): number | undefined => {
  const m = s?.match(re);
  if (!m) return undefined;
  const num = Number(m[1]);
  const den = Number(m[2]);
  return den > 0 ? Math.round((num / den) * 1000) / 10 : undefined;
};

const board: Leaderboard = {
  benchmark: 'adsbench-v1-3',
  harnesses: 'system',
  reference: ['Codex CLI', 'Prime Intellect Hosted Evaluation', 'Standalone Python Sandbox'],
  url: PAGE,
  feed: `${PAGE} (AdsBench v1.3.0 blind test leaderboard table)`,
  terms: 'Public research page published by Parallel AI; robots.txt allows / and the site states no separate leaderboard reuse terms.',
  parts: {
    core: { name: 'Core (T01 to T20)', unit: '%', better: 'higher' },
    recent: { name: 'Recent changes (T21 to T25)', unit: '%', better: 'higher' },
  },
  stats: {
    publishedRank: { name: 'Published rank', unit: 'count', better: 'lower', note: 'Rank in the blind test, retaining ties.' },
    attemptsPassed: { name: 'Attempts passed', unit: 'count', better: 'higher', note: 'Passes out of 75 attempts.' },
    corePassed: { name: 'Core attempts passed', unit: 'count', better: 'higher', note: 'Passes out of 60 attempts on T01 to T20.' },
    recentPassed: { name: 'Recent attempts passed', unit: 'count', better: 'higher', note: 'Passes out of 15 attempts on T21 to T25.' },
    everyTaskCount: { name: 'Tasks passed every time', unit: 'count', better: 'higher', note: 'Tasks with three passes out of 25 tasks.' },
    anyTaskCount: { name: 'Tasks passed at least once', unit: 'count', better: 'higher', note: 'Tasks with a pass on any attempt out of 25 tasks.' },
    correctFieldCount: { name: 'Correct fields', unit: 'count', better: 'higher', note: 'Fields matching the answer key out of 465.' },
    overallLift: { name: 'First try gain', unit: '%', better: 'higher', note: 'Reported difference in percentage points from the same standalone model.' },
    coreLift: { name: 'Core gain', unit: '%', better: 'higher', note: 'Reported difference in percentage points from the same standalone model.' },
    recentLift: { name: 'Recent changes gain', unit: '%', better: 'higher', note: 'Reported difference in percentage points from the same standalone model.' },
    everyLift: { name: 'Every time gain', unit: '%', better: 'higher', note: 'Reported difference in percentage points from the same standalone model.' },
    pass3: { name: 'Every time (pass^3)', unit: '%', better: 'higher', note: 'Share of 25 tasks passing all 3 attempts.' },
    passAt3: { name: 'Any attempt (pass@3)', unit: '%', better: 'higher', note: 'Share of 25 tasks passing at least 1 of 3 attempts.' },
    figuresCorrect: { name: 'Figures correct', unit: '%', better: 'higher', note: 'Share of 465 graded fields matching the answer key.' },
    latency: { name: 'Median time', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const allTables = tables(html);
    const t = allTables.find(
      (rows) => rows[0]?.some((c) => /System and harness/i.test(c.text)) && rows[0]?.some((c) => /First try pass@1/i.test(c.text)),
    );
    if (!t) throw new Error('AdsBench v1.3 blind test table not found');
    const matrix = allTables.find((grid) => grid[0]?.[0]?.text === 'System' && grid[1]?.[0]?.attrs.title?.startsWith('T01 ('));
    if (!matrix || matrix[1].length !== 25) throw new Error('AdsBench task matrix missing or changed');
    const tasks = matrix[1].map(({ attrs }, i) => {
      const id = 'T' + String(i + 1).padStart(2, '0');
      if (!attrs.title?.startsWith(id + ' (')) throw new Error('AdsBench task columns changed at ' + id);
      return { id, name: text(attrs.title) };
    });
    board.parts = {
      ...board.parts,
      ...Object.fromEntries(tasks.map(({ id, name }) => [id, {
        name, group: 'Attempts passed out of 3', unit: 'score', better: 'higher', note: 'Attempts passed out of three.',
      }])),
    };
    const liftTable = allTables.find((grid) => grid[0]?.[0]?.text === 'Parallel tier and model');
    if (!liftTable || liftTable[0].slice(1).some((v, j) => v.text !== t[0][j + 2].text)) {
      throw new Error('AdsBench tier comparison changed');
    }
    const lifts = new Map<string, Record<string, number>>();
    for (const [tier, ...cells] of liftTable.slice(1)) {
      const name = tier.html.match(/liftTier[^>]*>([^<]+)</)?.[1]?.trim();
      const model = tier.html.match(/hostedId[^>]*>([^<]+)</)?.[1]?.trim();
      const key = name + '|' + model;
      if (!name || !model || cells.length !== 4 || lifts.has(key)) throw new Error('Invalid AdsBench tier ' + key);
      // These differences are printed by the authors. Do not recompute them from rounded percentages.
      const gains: Record<string, number> = {};
      for (const [i, metric] of ['overallLift', 'coreLift', 'recentLift', 'everyLift'].entries()) {
        const pts = cells[i].text.match(/([+−-]\d+(?:\.\d+)?)\s*pts\b/);
        if (!pts) throw new Error('Missing AdsBench tier gain for ' + key);
        gains[metric] = Number(pts[1].replace('−', '-'));
      }
      lifts.set(key, gains);
    }
    const bySystem = new Map<string, Record<string, number>>();
    for (const [label, ...cells] of matrix.slice(2)) {
      const key = label.text.replace(/\s+,/g, ',');
      if (bySystem.has(key) || cells.length !== tasks.length) throw new Error('AdsBench invalid task row for ' + key);
      const counts: Record<string, number> = {};
      cells.forEach((cell, col) => {
        const m = cell.text.match(/\b([0-3]) of 3 attempts passed(?:, ([1-3]) timed out)?$/);
        if (!m) throw new Error('AdsBench invalid task count for ' + key);
        const task = tasks[col].id;
        counts[task] = Number(m[1]);
        if (m[2]) {
          const field = task + 'Timeouts';
          board.stats![field] = { name: task + ' timeouts', unit: 'count', better: 'lower', note: 'Explicit timeout count out of three attempts.' };
          counts[field] = Number(m[2]);
        }
      });
      bySystem.set(key, counts);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const cell = r[1];
      if (!cell) continue;
      const modelId = cell.html.match(/hostedId[^>]*>([^<]+)</)?.[1]?.trim();
      const harnessRaw = cell.html.match(/hostedHarness[^>]*>([^<]+)</)?.[1]?.trim();
      const systemLabel = cell.html.match(/systemLine[^>]*>\s*<span>([^<]+)</)?.[1]?.trim();
      const firstParty = cell.html.includes('data-kind="first_party_harness"');
      const model = modelId || systemLabel;
      const score = pct(r[2]?.text);
      if (!model || score === undefined) continue;
      const harness = firstParty && systemLabel ? `${systemLabel} (${harnessRaw || 'Parallel AI Production Harness'})` : harnessRaw || undefined;
      const key = systemLabel + (firstParty ? ', First-party harness' : ', Standalone model');
      const counts = bySystem.get(key);
      if (!systemLabel || !counts) throw new Error('AdsBench unmatched system in task matrix: ' + key);
      bySystem.delete(key);
      const rank = r[0].text.match(/^Rank (\d+)(?: tied)?$/);
      const attempts = r[2].text.match(/(\d+)\/75\b/);
      const coreAttempts = r[3].text.match(/(\d+)\/60\b/);
      const recentAttempts = r[4].text.match(/(\d+)\/15\b/);
      const tasksPassed = r[5].text.match(/Every time\s+(\d+)\/25\s+any\s+(\d+)\/25\b/);
      const correct = r[6].text.match(/(\d+)\/465\b/);
      if (!rank || !attempts || !coreAttempts || !recentAttempts || !tasksPassed || !correct) {
        throw new Error('AdsBench blind test counts changed for ' + key);
      }
      const metrics: Record<string, number> = {
        ...counts,
        publishedRank: Number(rank[1]),
        attemptsPassed: Number(attempts[1]),
        corePassed: Number(coreAttempts[1]),
        recentPassed: Number(recentAttempts[1]),
        everyTaskCount: Number(tasksPassed[1]),
        anyTaskCount: Number(tasksPassed[2]),
        correctFieldCount: Number(correct[1]),
      };
      if (firstParty) {
        const tier = systemLabel + '|' + modelId;
        const gains = lifts.get(tier);
        if (!gains) throw new Error('AdsBench missing tier gains for ' + tier);
        Object.assign(metrics, gains);
        lifts.delete(tier);
      }
      const core = pct(r[3]?.text);
      const recent = pct(r[4]?.text);
      const pass3 = fracPct(r[5]?.text, /Every time\s+(\d+)\/(\d+)/i);
      const passAt3 = fracPct(r[5]?.text, /any\s+(\d+)\/(\d+)/i);
      const figures = pct(r[6]?.text);
      const lat = r[7]?.text.match(/(\d+(?:\.\d+)?)s\b/)?.[1];
      if (core !== undefined) metrics.core = core;
      if (recent !== undefined) metrics.recent = recent;
      if (pass3 !== undefined) metrics.pass3 = pass3;
      if (passAt3 !== undefined) metrics.passAt3 = passAt3;
      if (figures !== undefined) metrics.figuresCorrect = figures;
      if (lat !== undefined && Number.isFinite(Number(lat))) metrics.latency = Number(lat);
      const linkHref = r[8]?.html.match(/href="([^"]+)"/)?.[1];
      const link = linkHref ? new URL(linkHref, PAGE).href : undefined;
      rows.push({
        model: text(model),
        score,
        harness,
        trials: 3,
        ...(link ? { link } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (lifts.size) throw new Error('AdsBench tier gains have unmatched systems');
    if (bySystem.size) throw new Error('AdsBench task matrix has unmatched systems');
    if (rows.length < 8) throw new Error(`AdsBench v1.3 expected >= 8 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
