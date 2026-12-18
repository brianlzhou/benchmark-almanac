import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const root = 'https://hub.harborframework.com/orgs/mohammed840/datasets/coveragebench/latest/';
const url = root + 'leaderboard';
const readme = root + 'readme';
const revision = '3aeb5fa2c09699c29d32af134e763f77744dff125923eebb9698473dc80bd71e';
const run = '2026-12-17';
const roster = ['Gemini Decision 2', 'Liquid D1.3 Ultra', 'Drex Max V2', 'Jev 1.14', 'Clef 2', 'Guardian 1 Decider', 'GPT-6 Luna'];

// The visible board has percentages. The author posts exact numerators in the README.
function rows(html: string, marker: string, header: string[]) {
  const tables = [...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)].filter(([t]) => t.includes(marker));
  if (tables.length !== 1 || !html.includes(revision) || !html.includes('1.0.0') || !html.includes('1,050 claims per model') ||
      !html.includes('December 17, 2026')) throw new Error('CoverageBench edition or original run changed');
  const records = [...tables[0][0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(([, tr]) =>
    [...tr.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(([, cell]) => cell.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()));
  if (JSON.stringify(records.shift()) !== JSON.stringify(header) || records.length !== roster.length ||
      records.some(r => r.length !== header.length)) throw new Error('CoverageBench table shape changed');
  return records;
}

export function coverageClaims(board: string, documentation: string): LeaderboardRow[] {
  const scores = rows(board, 'CoverageBench — Decision Models', ['#', 'Model', 'Pass@1', 'Decision accuracy', 'Financial accuracy', 'Evidence accuracy', 'Submitted']);
  const counts = rows(documentation, 'data-markdown="table"', ['Model', 'Correct claims', 'Exact match', 'Decision', 'Financial', 'Evidence']);
  const seen = new Set<string>();
  return scores.map(([rank, model, ...fields], i) => {
    const entry = counts.find(r => r[0] === model);
    const numerator = entry?.[1].match(/^(\d+) \/ 1,050$/);
    if (!entry || !numerator || !roster.includes(model) || seen.has(model) || rank !== String(i + 1) ||
        fields[4] !== 'Dec 18, 2026' || entry.slice(2).some((s, j) => s !== fields[j] || !/^\d{1,3}\.\d%$/.test(s) || parseFloat(s) > 100))
      throw new Error('CoverageBench board disagrees with its published run');
    seen.add(model);
    const correct = Number(numerator[1]);
    const [score, decision, financial, evidence] = entry.slice(2).map(s => parseFloat(s));
    if ((100 * correct / 1050).toFixed(1) !== score.toFixed(1) || score > Math.min(decision, financial, evidence))
      throw new Error('CoverageBench exact count or statement accuracy changed');
    return { model, score, date: run, setting: 'Original documents, one submission', metrics: { correct, decision, financial, evidence } };
  });
}

export default {
  benchmark: 'coveragebench-alshehri', url, feed: url,
  terms: 'Harbor Hub explicitly allows crawlers on public dataset and leaderboard pages. This reader uses those HTML pages only.',
  headline: 'Each of the 1,050 claims requires three correct labels. The December 17 run predates changes to filenames and PDF indexes.',
  stats: {
    correct: { name: 'Correct claims', unit: 'count', better: 'higher', note: 'Claims with all three labels correct, out of 1,050.' },
    decision: { name: 'Decision accuracy', unit: '%', better: 'higher' },
    financial: { name: 'Financial accuracy', unit: '%', better: 'higher' },
    evidence: { name: 'Image evidence accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const board = await fetchText(url);
    // The public host requests a one-second crawl delay.
    await new Promise(resolve => setTimeout(resolve, 1100));
    return coverageClaims(board, await fetchText(readme));
  },
} satisfies Leaderboard;
