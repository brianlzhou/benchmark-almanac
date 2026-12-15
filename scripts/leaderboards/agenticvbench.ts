// AgenticVBench: average video-editing task score in percent from the server-rendered leaderboard. Each model/harness pair remains separate. Retain the published uncertainty, task-family percentages, submitter and submission date. Exclude the human reference.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

// The unversioned route now lists the Pro edition with different tasks.
const FEED = 'https://agenticvbench.com/leaderboard/v1.0';
const header = '#|Agent|Harness|Avg ↓|Repurpose|Seq|Repair|Assembly|Submitter|Date';

function percent(s: string): number {
  const m = s.match(/^(\d+(?:\.\d+)?)\s*%$/);
  if (!m || Number(m[1]) > 100) throw new Error('Invalid AgenticVBench percentage');
  return Number(m[1]);
}

// Undated API families do not identify a snapshot. Keep these as unlisted entries.
const identity = (name: string) => /^(?:GPT[ -]?4o(?:[ -]?mini)?|GPT[ -]?4(?:[ -]?Turbo)?|GPT-3[.-]5(?:-Turbo)?|ChatGPT|Gemini[ -]1[.-]5[ -](?:Pro|Flash)|Gemini[ -]2[.-]5[ -](?:Pro|Flash)|Gemini[ -]2[.-]0[ -]Flash|Claude[ -]?3[.-]5[ -]Sonnet|DeepSeek[ -](?:R1|V3))$/i.test(name) ? `${name} (snapshot unspecified)` : name;
const board: Leaderboard = {
  benchmark: "agenticvbench",
  harnesses: 'system',
  parts: {
    repurpose: { name: 'Repurpose', group: 'Task type' },
    sequence: { name: 'Sequence', group: 'Task type' },
    repair: { name: 'Repair', group: 'Task type' },
    assembly: { name: 'Assembly', group: 'Task type' },
  },
  url: FEED,
  feed: FEED,
  terms: "Public results published by the benchmark authors at agenticvbench.com; retain source attribution and follow the upstream terms.",
  stats: { reportedUncertainty: { name: 'Reported uncertainty', unit: '%', note: 'Published uncertainty around the average task score.' } },
  async fetch() {
    const html = await fetchText(FEED);
    const title = text(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '');
    if (!/\bAgenticVBench v1\.0 Video Benchmark\b/.test(title)) throw new Error('Wrong AgenticVBench edition');
    const matches = tables(html).filter(t => t[0]?.map(c => c.text).join('|') === header);
    if (matches.length !== 1) throw new Error('AgenticVBench v1.0 table missing or ambiguous');
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const r of matches[0].slice(1)) {
      const [rank, name, harness, avg, repurpose, sequence, repair, assembly, submitter, date] = r.map(c => c.text);
      if (rank === '·' && name === 'Human experts reference') continue;
      const m = avg?.match(/^(\d+(?:\.\d+)?\s*%)\s*±\s*(\d+(?:\.\d+)?)$/);
      const key = JSON.stringify([name, harness]);
      if (r.length !== 10 || rank !== String(rows.length + 1) || !name || /^human\b/i.test(name) ||
          !harness || !submitter || !m || seen.has(key) || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)
        throw new Error('Invalid AgenticVBench v1.0 result');
      seen.add(key);
      rows.push({
        model: identity(name), harness, submitter, date, score: percent(m[1]),
        metrics: {
          repurpose: percent(repurpose), sequence: percent(sequence), repair: percent(repair),
          assembly: percent(assembly), reportedUncertainty: percent(m[2] + '%'),
        },
      });
    }
    if (rows.length < 23) throw new Error('Incomplete AgenticVBench v1.0 results');
    return rows;
  },
};
export default board;
