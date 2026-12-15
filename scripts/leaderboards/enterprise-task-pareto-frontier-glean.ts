// Enterprise Task Pareto Frontier (Glean, 2026-08).
// Glean evaluated 37 models and reasoning configurations over 1,000 enterprise tasks using head-to-head Bradley-Terry
// preference ratings (Glean quality score, 50 = field average, higher is better) and average cost per task (USD).
// The full 37-configuration dataset is private and the scatter image omits point labels, so this importer extracts
// the 5 frontier configurations whose exact scores and costs Glean publishes in prose on its official blog post.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const URL = 'https://www.glean.com/blog/go-glean-cowork';

const board: Leaderboard = {
  benchmark: 'enterprise-task-pareto-frontier-glean',
  static: 'paper',
  url: URL,
  feed: `${URL} (published frontier findings in article prose)`,
  terms: 'Public Glean blog post; glean.com robots.txt allows /blog/ paths and results are credited to Glean.',
  chart: {
    title: 'Glean quality score vs. average cost per task',
    x: { key: 'cost', label: 'Average cost per task', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Glean quality score', unit: 'rating', better: 'higher' },
    note: 'Bradley-Terry preference rating against average cost per task on 1,000 enterprise tasks for the 5 frontier models Glean reports numerically.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const body = text(html);
    const dateMatch = html.match(/"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2})/);
    const date = dateMatch?.[1];
    const specs: { model: string; setting: string; re: RegExp }[] = [
      { model: 'GPT-5.6 Luna', setting: 'xhigh', re: /GPT-5\.6 Luna\s*\(xhigh\)\s+sits on the frontier\s*,\s*scoring\s+(\d+(?:\.\d+)?)\s+on the Glean quality score[^$]{0,100}\$(\d+(?:\.\d+)?)/i },
      { model: 'GLM 5.2', setting: 'high', re: /GLM 5\.2\s*\(high\)\s*,[^$]{0,160}score of\s+(\d+(?:\.\d+)?)\s*,[^$]{0,80}\$(\d+(?:\.\d+)?)/i },
      { model: 'Claude Opus 5', setting: 'high', re: /Claude Opus 5\s*\(high\)\s+also sits on the frontier\s*,\s*scoring\s+(\d+(?:\.\d+)?)\s*,[^$]{0,80}\$(\d+(?:\.\d+)?)/i },
      { model: 'Kimi K3', setting: 'high', re: /Kimi K3\s*\(high\)[^$]{0,160}score of\s+(\d+(?:\.\d+)?)\s+and a cost of\s+\$(\d+(?:\.\d+)?)/i },
      { model: 'Gemini 3.7 Flash', setting: 'high', re: /Gemini 3\.7 Flash\s*\(high\)[^$]{0,120}score of\s+(\d+(?:\.\d+)?)\s+and a cost of\s+\$(\d+(?:\.\d+)?)/i },
    ];
    const rows: LeaderboardRow[] = [];
    for (const s of specs) {
      const m = body.match(s.re);
      if (!m) throw new Error(`Glean Pareto frontier prose entry missing: ${s.model} (${s.setting})`);
      const score = Number(m[1]);
      const cost = Number(m[2]);
      if (!Number.isFinite(score) || !Number.isFinite(cost)) throw new Error(`Glean invalid numbers for ${s.model}`);
      rows.push({
        model: s.model,
        setting: s.setting,
        score,
        cost,
        ...(date ? { date } : {}),
      });
    }
    return rows;
  },
};

export default board;
