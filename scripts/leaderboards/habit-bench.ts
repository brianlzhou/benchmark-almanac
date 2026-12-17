// HABIT-Bench publishes one Macro column per reader. The memory methods are harnesses.
// Table 4 reports domain accuracies only. Its controls belong in the separate paper tables.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2610.24520';
const domains = ['Food', 'Finance', 'Software', 'Travel'];
const slices = ['F/S temporal', 'F/S provenance', 'F/S reference', 'Travel induction', 'Travel exception'];
const evidence = ['ER †', 'Hit@5', 'NDCG@5', 'MRR@5', 'CG@5', 'Joint A+E', 'Memory tokens'];
const methods = ['Full Memory', 'A-MEM', 'Mem0', 'MemOS', 'MemRL', 'LightMem', 'SeCom', 'Letta', 'MIRIX'];
const retrieval = ['Recency-5', 'Recency-10', 'BM25', 'Dense', 'TH-RAG'];
const models = ['Qwen3-235B-A22B', 'GLM-5.3-Flash'];
const sizes = [4, 8, 14, 32];
const groups = ['Controls', 'Retrieval baselines', 'Memory methods', 'Multi-store memory', 'Source-attributed top-five memory methods'];
const averages = ['Retr. avg.', 'Mem. avg.', 'Multi. avg.', 'All avg.'];

function percent(cell: string): number {
  if (!/^\d+(?:\.\d+)?$/.test(cell) || Number(cell) > 100) throw new Error('Check HABIT-Bench percentage');
  return Number(cell);
}

function table(tables: string[][][], headers: string[][], expected: string[], number: number) {
  const matches = tables.filter(t => headers.every((h, i) => t[i]?.join('|') === h.join('|')) &&
    (number !== 10 || t.some(r => r[0] === 'Full Memory')));
  if (matches.length !== 1) throw new Error('Check HABIT-Bench header in Table ' + number);
  const rows = new Map<string, string[]>();
  for (const r of matches[0].slice(headers.length)) {
    const method = r[0];
    if (r.length !== headers[0].length) throw new Error('Check HABIT-Bench columns in Table ' + number);
    if (groups.includes(method) && r.every(cell => cell === method)) continue;
    if ((number === 3 || number === 10) && averages.includes(method)) continue;
    if (!expected.includes(method) || rows.has(method)) throw new Error('Check HABIT-Bench method in Table ' + number);
    rows.set(method, r.slice(1));
  }
  if (rows.size !== expected.length) throw new Error('Check HABIT-Bench missing methods in Table ' + number);
  return rows;
}

const board: Leaderboard = {
  benchmark: 'habit-bench',
  static: 'paper',
  parts: Object.fromEntries([
    ...domains.map(name => [name.toLowerCase(), { name, group: 'Domain' }]),
    ...slices.map(name => [name, { name, group: 'Capability slice' }]),
  ]),
  url: FEED,
  feed: FEED,
  terms: 'Public author results read with the Almanac user agent. Attribution and source licensing apply.',

  async fetch(): Promise<LeaderboardRow[]> {
    const tables = flatPaperTables(await fetchText(FEED)).map(grid);
    const main = table(tables, [
      ['Method', ...models.flatMap(model => Array<string>(5).fill(model))],
      ['Method', ...domains, 'Macro', ...domains, 'Macro'],
    ], ['No Memory', ...methods, ...retrieval], 3);
    const scale = table(tables, [['Method', ...sizes.map(n => n + 'B'), '235B-A22B']], methods, 12);
    const capabilities = table(tables, [['Method', ...slices]], methods, 9);
    const intervals = table(tables, [['Method', ...domains]],
      [...methods, 'Recency-5', 'Recency-10', 'BM25 RAG', 'Dense RAG', 'Temporal Hybrid RAG'], 10);
    const attributed = table(tables, [['Method', 'Macro Acc.', ...evidence]],
      methods.filter(m => m !== 'LightMem' && m !== 'MIRIX'), 13);

    const rows: LeaderboardRow[] = [];
    for (const [harness, cells] of main) {
      for (const [i, model] of models.entries()) {
        const metrics = Object.fromEntries(domains.map((name, j) => [name.toLowerCase(), percent(cells[5 * i + j])]));
        const row: LeaderboardRow = { model, harness, score: percent(cells[5 * i + 4]), metrics };
        if (i === 0) row.params = 235;
        rows.push(row);
      }
    }

    // Table 12 repeats the revised 235B results. Only its four smaller readers use the earlier protocol.
    for (const [harness, cells] of scale) {
      if (percent(cells[4]) !== percent(main.get(harness)![4])) throw new Error('HABIT-Bench Tables 3 and 12 disagree');
      for (const [i, size] of sizes.entries()) {
        const score = percent(cells[i]);
        const metrics: Record<string, number> = {};
        if (size === 8) {
          const values = capabilities.get(harness)!;
          slices.forEach((name, j) => { metrics[name] = percent(values[j]); });
          intervals.get(harness)!.forEach((cell, j) => {
            const parsed = cell.match(/^([\d.]+) \[([\d.]+), ([\d.]+)\]$/);
            if (!parsed) throw new Error('Check HABIT-Bench user interval');
            const [mean, low, high] = parsed.slice(1).map(percent);
            if (low > mean || mean > high) throw new Error('Check HABIT-Bench interval bounds');
            const key = 'userMacro:' + domains[j].toLowerCase();
            metrics[key] = mean;
            metrics[key + ':low'] = low;
            metrics[key + ':high'] = high;
          });
        }
        const detail = size === 32 && attributed.get(harness);
        if (detail) {
          if (percent(detail[0]) !== score) throw new Error('HABIT-Bench Tables 12 and 13 disagree');
          evidence.forEach((name, j) => {
            const cell = detail[j + 1];
            if (harness === 'Full Memory' && j >= 1 && j <= 4) {
              if (cell !== '—') throw new Error('Check HABIT-Bench Full Memory retrieval measures');
            } else if (name === 'Memory tokens') {
              if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(cell)) throw new Error('Check HABIT-Bench token count');
              metrics[name] = Number(cell.replaceAll(',', ''));
              if (!Number.isFinite(metrics[name])) throw new Error('Invalid HABIT-Bench token count');
            } else metrics[name] = percent(cell);
          });
        }
        rows.push({ model: 'Qwen3-' + size + 'B', harness, setting: 'earlier reader protocol', score, params: size, metrics });
      }
    }
    return checked(rows, 66);
  },
};

export default board;
