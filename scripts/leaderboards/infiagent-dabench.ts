// InfiAgent-DABench evaluates LLM agents on end-to-end data analysis tasks over CSV files in a Python sandbox.
// The official leaderboard ranks models by Accuracy by Questions (%) alongside Proportional and Uniform Accuracy by Subquestions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const feed = 'https://infiagent.github.io/';

const board: Leaderboard = {
  benchmark: 'infiagent-dabench',
  url: feed,
  feed,
  terms: 'The InfiAgent-DABench authors publish the leaderboard table on GitHub Pages alongside ICML 2024 arXiv:2401.05507.',
  aliases: {
    'gpt-4-0613': 'gpt-4-jun-2023',
    'gpt-3.5-turbo-0613': 'gpt-3-5-turbo-jun-2023',
    'gemini-pro': 'gemini-1-0-pro',
    'mixtral-8x7b-instruct-v0.1': 'mixtral-8x7b',
    'deepseek-coder-33b-instruct': 'deepseek-coder-33b',
  },
  stats: {
    proportionalSubquestionAcc: { name: 'Proportional accuracy by subquestions', unit: '%', better: 'higher' },
    uniformSubquestionAcc: { name: 'Uniform accuracy by subquestions', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const tables = html.match(/<table[\s\S]*?<\/table>/gi) ?? [];
    const target = tables.find((t) => /Accuracy by Questions/i.test(t) && /Subquestions/i.test(t));
    if (!target) throw new Error('Missing InfiAgent-DABench leaderboard table');
    const trs = target.match(/<tr[\s\S]*?<\/tr>/gi) ?? [];
    const rows: LeaderboardRow[] = [];
    for (const tr of trs.slice(1)) {
      const cells = (tr.match(/<t[hd][\s\S]*?<\/t[hd]>/gi) ?? []).map((c) => text(c).replace(/-->/g, '').replace(/\s+/g, ' ').trim());
      const nonEmpty = cells.filter(Boolean);
      const pctCells = nonEmpty.filter((c) => /^[\d.]+%$/.test(c));
      if (nonEmpty.length < 5 || pctCells.length < 3) continue;
      const model = nonEmpty[1];
      const paramStr = nonEmpty[2];
      const propAcc = Number(pctCells[0].replace('%', ''));
      const score = Number(pctCells[1].replace('%', ''));
      const unifAcc = Number(pctCells[2].replace('%', ''));
      if (!model || !Number.isFinite(score)) continue;
      const row: LeaderboardRow = {
        model,
        score,
        metrics: {
          proportionalSubquestionAcc: propAcc,
          uniformSubquestionAcc: unifAcc,
        },
      };
      const pm = paramStr.match(/^([\d.]+)/);
      if (pm) row.params = Number(pm[1]);
      rows.push(row);
    }
    if (rows.length < 15) throw new Error(`Expected at least 15 InfiAgent-DABench rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
