import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.10776';

export default {
  benchmark: 'siexbench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SIExBench (arXiv:${ARXIV}) HTML Tables 3–5.`,
  headline: 'SIExBench overall sensitive information exposure defect resolution rate (%R) across 161 Python and Java repository issues from Table 4.',
  stats: {
    activeParams: { name: 'Active parameters', unit: 'billions', note: 'Active parameter count from Table 3.' },
    steps: { name: 'Mean steps', unit: 'count' },
    minSteps: { name: 'Minimum steps', unit: 'count' },
    maxSteps: { name: 'Maximum steps', unit: 'count' },
    f2p: { name: 'F2P pass rate', unit: '%' },
    f2pCount: { name: 'F2P passes', unit: 'count' },
    f2pPrime: { name: 'F2P′ pass rate', unit: '%' },
    f2pPrimeCount: { name: 'F2P′ passes', unit: 'count' },
    p2p: { name: 'P2P pass rate', unit: '%' },
    p2pCount: { name: 'P2P passes', unit: 'count' },
    earlierCount: { name: 'Issues resolved on the earlier subset', unit: 'count', note: 'Issues on or before February 16, 2026 (Table 4 and Section 7).' },
    laterCount: { name: 'Issues resolved on the later subset', unit: 'count', note: 'Issues after February 16, 2026 (Table 4 and Section 7).' },
    pythonCount: { name: 'Python issues resolved', unit: 'count' },
    javaCount: { name: 'Java issues resolved', unit: 'count' },
    resolved: { name: 'Issues resolved', unit: 'count' },
    costPerSolved: { name: 'Cost per solved issue', unit: 'usd', better: 'lower' },
  },
  parts: {
    earlier: { name: 'On or before Feb 16, 2026', group: 'Leakage subset', unit: '%' },
    later: { name: 'After Feb 16, 2026', group: 'Leakage subset', unit: '%' },
    python: { name: 'Python', group: 'Language', unit: '%' },
    java: { name: 'Java', group: 'Language', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 4\b/i.test(x.caption) && /leakage subsets/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('siexbench: Table 4 not found');

    const models = tables.find((x) => /^Table 3\. Base LLMs/.test(x.caption)
      && x.rows[0]?.slice(0, 3).join('|') === 'Model|Open|Parameters');
    const mini = tables.find((x) => /^Table 5\s*\. Repair performance under mini-swe-agent/.test(x.caption));
    const miniSteps = mini?.rows.find((r) => r[0] === 'Steps (min-max, mean)');
    // cleanLtxCell drops the second F2P header's superscript prime.
    if (t.rows[0]?.[8] !== 'Pass details per test suite' ||
        t.rows[1]?.slice(8, 11).join('|') !== '#F2P (%F2P)|#F2P (%F2P)|#P2P (%P2P)') {
      throw new Error('siexbench: suite columns changed');
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const harness = (r[1] ?? '').trim();
      const model = (r[2] ?? '').trim();
      if (!model || isRefRow(model)) continue;
      const pctM = (r[11] ?? '').match(/\((\d+(?:\.\d+)?)%\)/);
      if (!pctM) continue;
      const score = Number(pctM[1]);
      const cost = firstNum((r[12] ?? '').replace(/\$/g, ''));
      const metrics: Record<string, number> = {};
      const profile = models?.rows.find((v) => v[0] === model);
      const mark = profile?.[1];
      const count = profile?.[2]?.match(/^(\d+)B \((\d+)B active\)$/);
      if (count) metrics.activeParams = Number(count[2]);
      const stepCell = r[3]?.replace(/\s/g, '');
      const steps = stepCell?.match(/^(\d+)-(\d+)\((\d+)\)$/);
      if (steps) {
        metrics.minSteps = Number(steps[1]);
        metrics.maxSteps = Number(steps[2]);
        metrics.steps = Number(steps[3]);
        if (harness === 'mini-swe-agent' && mini && miniSteps) {
          const col = mini.rows[0].indexOf(model);
          if (col < 1 || miniSteps[col]?.replace(/\s/g, '') !== stepCell || mini.rows[1]?.[col] !== r[11]) {
            throw new Error('siexbench: mini-swe-agent tables disagree');
          }
        }
      } else if (stepCell !== '-') throw new Error('siexbench: invalid step summary');
      ['earlier', 'later', 'python', 'java', 'f2p', 'f2pPrime', 'p2p', 'resolved'].forEach((key, i) => {
        const pair = r[4 + i]?.match(/^(\d+) \((\d+(?:\.\d+)?)%\)$/);
        if (!pair) throw new Error('siexbench: invalid count and rate for ' + key);
        if (key === 'resolved') metrics.resolved = Number(pair[1]);
        else {
          metrics[key] = Number(pair[2]);
          metrics[key + 'Count'] = Number(pair[1]);
        }
      });
      const solved = r[13]?.match(/^\$(\d+\.\d+)$/);
      if (solved) metrics.costPerSolved = Number(solved[1]);
      rows.push({
        metrics,
        ...(count ? { params: Number(count[1]) } : {}),
        ...(mark === 'Yes' || mark === 'No' ? { open: mark === 'Yes' } : {}),
        model: guardSnapshot(model),
        score: round(score, 1),
        ...(harness ? { harness } : {}),
        ...(cost !== undefined ? { cost: round(cost, 3) } : {}),
      });
    }
    if (rows.length < 12) throw new Error(`siexbench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
