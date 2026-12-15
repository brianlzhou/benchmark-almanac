import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow, BoardStat } from '../../leaderboards/types.ts';
import { pdfText } from './pdf-text.ts';
import { tables } from '../html.ts';
import { fetchText } from '../util.ts';

const report = 'https://raw.githubusercontent.com/MoonshotAI/Kimi-K3/main/k3_tech_report.pdf';
const url = 'https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf';
const k27 = 'https://huggingface.co/moonshotai/Kimi-K2.7-Code';
const k31 = 'https://www.kimi.com/blog/kimi-k3-1-pro';
const priorCard = k27 + '/raw/main/README.md';
const code = 'Kimi Code Bench 2.0';
const web = 'Kimi Webdev Bench';
const models = ['Kimi K3', 'Claude Fable 5', 'GPT-5.6 Sol', 'Claude Opus 4.8', 'GPT-5.5', 'GLM-5.2'];
const shared = new Set(['24/7 ClawBench 2.0', 'MIRA Bench', 'Agent Behavior Bench',
  'Chat All-in-One Bench', 'CLIF Bench', 'Agentic Vision Bench']);
const notes: Record<string, Record<string, number>> = {
  a: { fallbacks: 13, refusals: 1, tasks: 80 }, b: { refusals: 10, tasks: 80 },
  c: { refusals: 3, tasks: 80 }, d: { refusals: 2 }, e: { refusals: 14 },
  f: { refusals: 6, tasks: 95 },
};
const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
const hash = (s: string) => createHash('sha256').update(clean(s)).digest('hex');
const cells = (s: string) => clean(s).split(' ');
const effort = ['max', 'max, with fallback', 'max', 'max', 'xhigh', 'max'];

const tasks: BoardStat = { name: 'Reported task count', unit: 'count' };
const refusals: BoardStat = { name: 'Refusals', unit: 'count', better: 'lower' };
const fallbacks: BoardStat = { name: 'Fallbacks', unit: 'count' };
const domains = [['games', 'Games'], ['webGL', '3D / WebGL / Shader'], ['website', 'Website / UI Clone'], ['', 'Overall']];
const labels = [['Win', 'Win rate'], ['Tie', 'Tie rate'], ['Lose', 'Loss rate'], ['Margin', 'Win rate minus loss rate']];
function webData(source: string) {
  const metrics: Record<string, number> = {};
  const parts: NonNullable<Leaderboard['parts']> = {};
  const stats: Record<string, BoardStat> = {};
  let score = 0;
  for (const [id, domain] of domains) {
    const line = source.split('\n').map(clean).find(l => l.startsWith(domain + ' '));
    if (!line) throw new Error('Missing Kimi Webdev Bench domain');
    const values = cells(line.slice(domain.length));
    if (values.length !== 4) throw new Error('Incomplete Kimi Webdev Bench result');
    labels.forEach(([suffix, label], i) => {
      const value = Number(values[i].replace('%', ''));
      if (!id && i === 0) { score = value; return; }
      const key = (id || 'overall') + suffix;
      metrics[key] = value;
      if (i === 0) parts[key] = { name: domain, group: 'Win rate', unit: '%' };
      else stats[key] = { name: domain + ' · ' + label, unit: '%', ...(i === 2 ? { better: 'lower' } : {}) };
    });
  }
  // The comparison is directional. Do not manufacture a second row for the opponent.
  return { parts, stats, row: { model: 'Kimi K3', score, harness: 'Claude Code', setting: 'max vs Claude Opus 4.8 (max)', metrics } };
}

// Page 30 specifies how to read the Harness column of Table 3. In single-row comparisons
// it applies to Kimi K3. Just six benchmarks use that harness for all models.
export function reportRows(title: string, source: string): LeaderboardRow[] {
  const section = source.split('Table 3: Results on our in-house');
  const setup = source.split('Evaluation Configurations Unless a benchmark');
  if (section.length !== 2 || setup.length !== 2 ||
      hash('Table 3: Results on our in-house' + section[1].split('• Deep Research Bench:')[0]) !== '3fe55a1ebb486610ee273338d60155041a5f4cd54af184e387071317b46aa1e1' ||
      hash('Evaluation Configurations Unless a benchmark' + setup[1].split('Results The in-house suite separates')[0]) !== 'b85790831cb6558479c36fc9af540e1af0039659347470a5b886cd112901aa7c') {
    throw new Error('Review Kimi K3 Tables 3–4 and the harness notes on page 30');
  }
  const [table, webTable] = section[1].split('Table 4: Results on the in-house');
  if (title === web) return [webData(webTable).row];
  const lines = table.split('\n').map(clean);
  const start = lines.findIndex(l => l.startsWith(title + ' '));
  if (start < 0) throw new Error('Missing Kimi K3 comparison');
  const multiple = title === code || title === 'Coding Experience';
  const rows: LeaderboardRow[] = [];
  for (const [offset, line] of lines.slice(start, start + (multiple ? 3 : 1)).entries()) {
    const values = cells(offset ? line : line.slice(title.length));
    const printed = values.splice(0, values.length - 6).join(' ');
    values.forEach((value, i) => {
      if (value === '-') return;
      const m = value.match(/^(\d+\.\d)([a-f])?$/);
      if (!m) throw new Error('Unexpected Kimi K3 value');
      const h = multiple || i === 0 || shared.has(title) ? printed : i === 2 || i === 4 ? 'Codex' : 'Claude Code';
      const row: LeaderboardRow = { model: models[i], setting: effort[i], score: Number(m[1]) };
      if (h !== 'N/A') row.harness = h;
      if (h === 'Kimi Agent' || h === 'Kimi Work') row.agentOrg = 'Moonshot AI';
      if (m[2]) row.metrics = { ...notes[m[2]] };
      rows.push(row);
    });
  }
  if (!rows.length) throw new Error('No Kimi K3 results');
  return rows;
}

export function otherCodeRuns(card: string, page: string): LeaderboardRow[] {
  const grid = tables(card).map(t => t.map(r => r.map(c => c.text))).find(t => t[2]?.[0] === 'Kimi Code Bench v2');
  if (!grid || grid[0].join() !== 'Benchmark,Kimi K2.6,Kimi K2.7 Code,GPT-5.5,Claude Opus 4.8' ||
      grid[2].join() !== 'Kimi Code Bench v2,50.9,62.0,69.0,67.4' ||
      !card.includes('thinking mode enabled via Kimi Code CLI') ||
      !card.includes('GPT-5.5 ran in Codex with xhigh mode, and Opus 4.8 in Claude Code with xhigh mode')) {
    throw new Error('Review the Kimi K2.7 Code comparison');
  }
  // GPT-5.5 in Codex at xhigh also scores 69.0 in Table 3, where the task count is supplied.
  const prior = [1, 2, 4].map(i => ({
    model: grid[0][i], score: Number(grid[2][i]), link: k27,
    harness: i === 4 ? 'Claude Code' : 'Kimi Code CLI', setting: i === 4 ? 'xhigh' : 'thinking',
  }));
  // Only decode JSON. The page contains two copies of the same results sheet.
  const sheets = [...page.matchAll(/<script[^>]*>self\.__next_f\.push\((\[1,".*?"\])\)<\/script>/gs)]
    .filter(m => m[1].includes('Kimi Code Bench 2.0 (Internal)'))
    .map(m => JSON.parse(JSON.parse(m[1])[1]).data.filter((r: { benchmark: string }) => r.benchmark === 'Kimi Code Bench 2.0 (Internal)'));
  if (sheets.length !== 2 || sheets[0].length !== 1 || JSON.stringify(sheets[0]) !== JSON.stringify(sheets[1]) ||
      sheets[0][0].comment !== 'Claude Code' || !page.includes('Kimi K3.1 Pro is evaluated with Claude-Code harnesses')) {
    throw new Error('Review the Kimi K3.1 Pro comparison');
  }
  const scores: { model: string, value: string | null }[] = sheets[0][0].scores;
  const scored = scores.filter(s => s.value !== null);
  if (scores.length !== 6 || scored.map(s => s.model + '=' + s.value).join() !==
      'Kimi K3.1 Pro\n(max)=77.1,DeepSeek-V4.1-Flash-1017\n(max)=76.1,GLM-5.3\n(max)=61.7') {
    throw new Error('Review Kimi K3.1 Pro models, settings or scores');
  }
  return prior.concat(scored.map(s => ({ model: s.model.split('\n')[0], score: Number(s.value), link: k31, harness: 'Claude Code', setting: 'max' })));
}

let reportText: Promise<string> | undefined;
function readReport() {
  // Multiple readers share the same fixed report during a sync. A failed download may be retried.
  return reportText ??= pdfText(report).catch(error => { reportText = undefined; throw error; });
}

export function kimiBoard(benchmark: string, title: string): Leaderboard {
  const extras = title === code;
  const headline = title === web
    ? 'Moonshot reports how often blind judges preferred Kimi K3 to Claude Opus 4.8. Both used Claude Code at maximum effort.'
    : title === 'Faithfulness g'
    ? 'Moonshot reports one minus the hallucination rate as a percentage.'
    : extras
    ? 'Moonshot reports scores separately by model and harness. The other two releases link to their own comparisons.'
    : 'Moonshot reports these results in Table 3 of the Kimi K3 report. Page 30 specifies the harness for each model.';
  const board: Leaderboard = {
    benchmark, static: 'paper', url, feed: report,
    terms: 'Moonshot publishes its fixed comparisons in the public Kimi K3 report.' +
      (extras ? ' The Kimi K2.7 Code and Kimi K3.1 Pro reports supply the additional runs.' : ''),
    headline, harnesses: 'system',
    // MIRA is the common internal evaluation protocol. Other named products remain systems.
    ...(title === 'MIRA Bench' ? { reference: ['MIRA'] } : {}),
    async fetch() {
      const source = await readReport();
      const rows = reportRows(title, source);
      if (title === web) {
        const { parts, stats } = webData(source.split('Table 4: Results on the in-house')[1]);
        board.parts = parts; board.stats = stats;
      }
      if (extras) rows.push(...otherCodeRuns(await fetchText(priorCard), await fetchText(k31)));
      return rows;
    },
  };
  if (extras) board.stats = { refusals, fallbacks, tasks };
  if (title === '24/7 ClawBench 2.0' || title === 'Online Experience') board.stats = { refusals };
  if (title === 'Agent Behavior Bench') board.stats = { refusals, tasks };
  return board;
}
