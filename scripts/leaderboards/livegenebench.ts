// The v1 paper publishes the full 16-system leaderboard in Table 3. Its separate
// valid-only figure omits seven evaluations. Table 15 repeats the full scores with two intervals.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { text } from '../lib/html.ts';

const PAPER = 'https://arxiv.org/html/2612.34691v1';

// A changed model, effort or harness needs review even when the table length is stable.
const systems = new Set([
  'GPT-6.3-Astra (high) + Codex', 'GPT-6.2-Astra (high) + Codex', 'Gemini-4-Neon (high) + Antigravity',
  'Opus-5.5-high + Claude Code', 'GPT-6-Astra (high) + Codex', 'GPT-5.6-Sol (high) + Codex',
  'Qwen4-Max + Qwen Code', 'HY4-high + CodeBuddy', 'Kimi K3.1 Pro + Kimi Code',
  'DeepSeek V4.1 Flash + DeepSeek Harness', 'GLM-5.3 + ZCode', 'Qwen4-35B-A3B + Qwen Code',
  'gpt-oss-120b (high) + Qwen Code', 'Qwen3.8-27B + Qwen Code', 'Gemma-4-31B-it + Qwen Code',
  'Qwen3.6-35B-A3B + Qwen Code',
]);

function table(page: string, id: string, caption: string) {
  const sections = page.split('<figure id="' + id + '"');
  const end = sections[1]?.indexOf('</figure>') ?? -1;
  if (sections.length !== 2 || end < 0) throw new Error('Missing LiveGeneBench table ' + id);
  const figure = sections[1].slice(0, end);
  const grids = paperTables(figure);
  if (grids.length !== 1 || !text(figure).includes(caption)) throw new Error('LiveGeneBench caption changed: ' + id);
  return grid(grids[0]);
}
function score(value: string) {
  if (!/^(?:0\.\d{4}|1\.0000)$/.test(value)) throw new Error('Invalid LiveGeneBench score');
  return Number(value);
}
function bounds(value: string, center: number) {
  const m = value.match(/^\[([01]\.\d{3}), ([01]\.\d{3})\]$/);
  if (!m || +m[1] > center || +m[2] < center || +m[2] > 1) throw new Error('Invalid LiveGeneBench interval');
  return [+m[1], +m[2]];
}

export function liveGeneBench(page: string): LeaderboardRow[] {
  const [header, ...main] = table(page, 'S4.T3', 'all 16 native agent systems (full-denominator question-level means)');
  const [labels, ...intervals] = table(page, 'A6.T15', 'bootstrap 95% CIs');
  const excluded = 'Opus-5.5-high (valid-only) †';
  if (header.join('|') !== 'Model / Native Agent System|Joint (\\sqrt{S\\times M})|Pass Rate|Web Ranking|Closed-Book (CB) Ranking|CoreMech' ||
      labels.length !== 7 || labels.slice(0, 3).join('|') !== 'Model|Joint [Q-Boot CI]|Study-Clust CI (C=43)' ||
      main.length !== 17 || intervals.length !== 16 || main.filter(r => r[0] === excluded).length !== 1)
    throw new Error('LiveGeneBench headings or coverage changed');
  const rows = main.filter(r => r[0] !== excluded).map((cells, i): LeaderboardRow => {
    const [system, joint, pass, web, closed, core] = cells;
    const split = system.split(' + ');
    const [name, harness] = split;
    const model = name.replace(/(?: \(high\)|-high)$/, '');
    if (cells.length !== 6 || !systems.has(system) ||
        !/^\d+\.\d%$/.test(pass) || +pass.slice(0, -1) > 100) throw new Error('Invalid LiveGeneBench primary row');
    const [label, printed, cluster] = intervals[i];
    // The appendix abbreviates a single model label. Require its full-table score as well as its name.
    const short = model === 'DeepSeek V4.1 Flash' ? 'DeepSeek V4.1' : name.replace(/ \(high\)$/, '');
    if (intervals[i].length !== labels.length || label !== short || !printed.startsWith(joint + ' '))
      throw new Error('LiveGeneBench interval row does not match ' + system);
    const value = score(joint);
    const [low, high] = bounds(printed.slice(joint.length + 1), value);
    const [studyLow, studyHigh] = bounds(cluster, value);
    return { model, setting: model === name ? undefined : 'high', harness, score: value, low, high,
      metrics: { passRate: +pass.slice(0, -1), webRanking: score(web), closedBookRanking: score(closed),
        coreMech: score(core), studyLow, studyHigh } };
  });
  if (new Set(rows.map(r => r.model)).size !== 16 || rows.some((r, i) => i > 0 && rows[i - 1].score < r.score))
    throw new Error('LiveGeneBench model coverage or score order changed');
  return checked(rows, 16);
}

const board: Leaderboard = {
  benchmark: 'livegenebench', url: PAPER + '#S4.T3', feed: PAPER, terms: PAPER_TERMS,
  static: 'paper', harnesses: 'system', preserveSpreadLabels: true,
  stats: {
    passRate: { name: 'Pass rate', unit: '%', better: 'higher' },
    webRanking: { name: 'Web Ranking', unit: 'score', better: 'higher' },
    closedBookRanking: { name: 'Closed-Book Ranking', unit: 'score', better: 'higher' },
    coreMech: { name: 'CoreMech', unit: 'score', better: 'higher' },
    studyLow: { name: 'Study-clustered 95% lower bound', unit: 'score' },
    studyHigh: { name: 'Study-clustered 95% upper bound', unit: 'score' },
  },
  async fetch() { return liveGeneBench(await paperHtml(PAPER)); },
};
export default board;
