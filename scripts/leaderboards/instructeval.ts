// INSTRUCTEVAL: official problem-solving leaderboard CSV from declare-lab/instruct-eval.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://declare-lab.github.io/instruct-eval/';
const FEED = 'https://raw.githubusercontent.com/declare-lab/instruct-eval/main/docs/problem_solving_leaderboard.csv';

const board: Leaderboard = {
  benchmark: 'instructeval',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard CSV published by DeCLaRe Lab in declare-lab/instruct-eval. Retain attribution and follow upstream repository terms.',
  parts: {
    mmlu: { name: 'MMLU', group: 'Task' },
    bbh: { name: 'BBH', group: 'Task' },
    drop: { name: 'DROP', group: 'Task' },
    crass: { name: 'CRASS', group: 'Task' },
    humaneval: { name: 'HumanEval', group: 'Task' },
  },
  async fetch() {
    const csv = await fetchText(FEED);
    const parsed = parseCsv(csv);
    const rows: LeaderboardRow[] = [];

    for (const r of parsed) {
      const rawCell = (r['Model'] ?? '').trim();
      const avg = num(r['Average']);
      if (!rawCell || avg === undefined) continue;
      const linkMatch = rawCell.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      const rawName = (linkMatch ? linkMatch[1] : rawCell).trim();
      const link = linkMatch ? linkMatch[2].trim() : undefined;
      if (/^Human$/i.test(rawName)) continue;

      const paramNum = num(r['Parameters (B)']);
      const skipSizeSuffix = /^(?:Flan-T5-XXL|Flan-UL2|T0|TK-Instruct|Flan-Alpaca)$/i.test(rawName);
      const modelWithSize =
        paramNum !== undefined && !skipSizeSuffix && !new RegExp(`\\b${paramNum}b\\b`, 'i').test(rawName)
          ? `${rawName}-${paramNum}B`
          : rawName;

      const metrics: Record<string, number> = {};
      const mmlu = num(r['MMLU']);
      const bbh = num(r['BBH']);
      const drop = num(r['DROP']);
      const crass = num(r['CRASS']);
      const humaneval = num(r['HumanEval']);
      if (mmlu !== undefined) metrics.mmlu = mmlu;
      if (bbh !== undefined) metrics.bbh = bbh;
      if (drop !== undefined) metrics.drop = drop;
      if (crass !== undefined) metrics.crass = crass;
      if (humaneval !== undefined) metrics.humaneval = humaneval;

      rows.push({
        model: guardSnapshot(modelWithSize),
        ...(paramNum !== undefined ? { params: paramNum } : {}),
        ...(link && /^https?:\/\/\S+$/.test(link) ? { link } : {}),
        score: avg,
        metrics,
      });
    }
    if (!rows.length) throw new Error('INSTRUCTEVAL: no valid rows');
    return rows;
  },
};

export default board;
