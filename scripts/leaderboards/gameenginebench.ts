// GameEngineBench ranks coding agents by pass@1 on Unreal Engine tasks. Nitrode's JavaScript chart includes harness, effort, 95% confidence intervals, cost, output tokens and median solve time.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = "https://www.nitrode.com/js/nitrode-bench-charts.js";

const board: Leaderboard = {
  benchmark: "gameenginebench",
  url: "https://www.nitrode.com/research",
  feed,
  terms: "Nitrode reserves all rights. Its chart lists 11 configurations across models and reports average cost per task. https://www.nitrode.com/research The robots.txt allows all paths.",
  harnesses: 'system',
  aliases: { 'deepseek-4-pro': 'deepseek-v4-pro' },
  stats: { solveMinutes: { name: 'Median solve time', unit: 'minutes', better: 'lower' } },
  async fetch() {
    const data = (await fetchText(feed)).split('const MODELS = [')[1]?.split('];')[0];
    if (!data) throw new Error('Missing GameEngineBench chart');
    const items = [...data.matchAll(/\{([^{}]+)\}/g)];
    const rows: LeaderboardRow[] = [];
    for (const [, body] of items) {
      const model = body.match(/name:\s*'([^']+)'/)?.[1];
      const harness = body.match(/harness:\s*'([^']+)'/)?.[1];
      const effort = body.match(/effort:\s*(?:'([^']+)'|null)/)?.[1];
      const score = body.match(/score:\s*([\d.]+)/)?.[1];
      const ci = body.match(/ci:\s*\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]/);
      const cost = body.match(/cost:\s*([\d.]+|null)/)?.[1];
      const tokens = body.match(/tokens:\s*([\d.]+|null)/)?.[1];
      const minutes = body.match(/minutes:\s*([\d.]+|null)/)?.[1];
      if (!model || !score || !ci) throw new Error('Incomplete GameEngineBench entry');
      const costVal = cost && cost !== 'null' ? Number(cost) : undefined;
      const tokensVal = tokens && tokens !== 'null' ? Math.round(Number(tokens) * 1000) : undefined;
      const minVal = minutes && minutes !== 'null' ? Number(minutes) : undefined;
      rows.push({
        model,
        harness,
        setting: effort?.toLowerCase(),
        score: Number(score),
        low: Number(ci[1]),
        high: Number(ci[2]),
        ...(costVal !== undefined && Number.isFinite(costVal) ? { cost: costVal } : {}),
        ...(tokensVal !== undefined && Number.isFinite(tokensVal) ? { tokens: tokensVal } : {}),
        ...(minVal !== undefined && Number.isFinite(minVal) ? { metrics: { solveMinutes: minVal } } : {}),
      });
    }
    if (rows.length < 11 || rows.length !== items.length) throw new Error('Incomplete GameEngineBench chart');
    return rows;
  },
};

export default board;
