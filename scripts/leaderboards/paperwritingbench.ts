// PaperWritingBench evaluates automated AI research paper writing pipelines across 200 CVPR 2025 and ICLR 2025 research packages.
// Headline is the mean Overall score (1 to 10) across CVPR 2025 and ICLR 2025 under the AI Scientist-v2 reviewer from Table 2, with ScholarPeer reviewer mean in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2604.05018';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'paperwritingbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.05018',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2604.05018 with robots.txt allowing HTML access.',
  headline: 'Mean Overall technical quality score (1 to 10) averaged across CVPR 2025 and ICLR 2025 under the AI Scientist-v2 reviewer from Table 2, with ScholarPeer reviewer mean in stats.',
  parts: {
    cvpr2025: { name: 'CVPR 2025 Overall (AI Scientist-v2)', unit: 'score', better: 'higher' },
    iclr2025: { name: 'ICLR 2025 Overall (AI Scientist-v2)', unit: 'score', better: 'higher' },
  },
  stats: {
    latency: { name: 'Mean single-paper latency', unit: 'minutes', note: 'Mean execution time for the named pipeline (Table 7).' },
    scholarPeerOverall: { name: 'ScholarPeer reviewer mean Overall (1 to 10)', unit: 'score', better: 'higher' },
    acceptanceRate: { name: 'Simulated acceptance rate (AI Scientist-v2)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Venue' && g[0]?.[1] === 'Pipeline' && g[0]?.[9] === 'Overall (1-10)');
    if (!t) throw new Error('PaperWritingBench Table 2 not found');

    const times = ts.find((g) => g[0]?.[0] === 'Method' && g[0]?.[2] === 'Latency (Mean)');
    const aiMap = new Map<string, { cvpr?: number; iclr?: number; accs: number[] }>();
    const spMap = new Map<string, number[]>();
    let reviewer: 'ai' | 'sp' | '' = '';
    for (const r of t.slice(1)) {
      const venue = (r[0] ?? '').trim();
      const pipeline = (r[1] ?? '').trim();
      if (/AI Scientist-v2 Reviewer/i.test(venue)) { reviewer = 'ai'; continue; }
      if (/ScholarPeer Reviewer/i.test(venue)) { reviewer = 'sp'; continue; }
      const score = num(r[9]);
      if (!pipeline || /^Original\b/i.test(pipeline) || score === undefined || !reviewer) continue;
      if (reviewer === 'ai') {
        const rec = aiMap.get(pipeline) ?? { accs: [] };
        if (/CVPR/i.test(venue)) rec.cvpr = score;
        else if (/ICLR/i.test(venue)) rec.iclr = score;
        const acc = num(r[10]);
        if (acc !== undefined) rec.accs.push(acc);
        aiMap.set(pipeline, rec);
      } else {
        const arr = spMap.get(pipeline) ?? [];
        arr.push(score);
        spMap.set(pipeline, arr);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of aiMap) {
      if (rec.cvpr === undefined || rec.iclr === undefined) continue;
      const metrics: Record<string, number> = { cvpr2025: rec.cvpr, iclr2025: rec.iclr };
      // Table 7 includes plotting for PaperOrchestra. Table 2 uses PlotOff.
      const label = model === 'SingleAgent' ? 'Single Agent' : model;
      const latency = times?.find((r) => r[0] === label)?.[2]?.match(/^(\d+(?:\.\d+)?) mins$/);
      if (latency) metrics.latency = Number(latency[1]);
      const spArr = spMap.get(model);
      if (spArr && spArr.length > 0) {
        metrics.scholarPeerOverall = r2(spArr.reduce((a, b) => a + b, 0) / spArr.length);
      }
      if (rec.accs.length > 0) {
        metrics.acceptanceRate = r2(rec.accs.reduce((a, b) => a + b, 0) / rec.accs.length);
      }
      rows.push({
        model,
        score: r2((rec.cvpr + rec.iclr) / 2),
        metrics,
      });
    }
    return checked(rows, 3);
  },
};

export default board;
