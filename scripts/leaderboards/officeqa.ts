// OfficeQA on AgentBeats (RDI Foundation). Reads the server-rendered leaderboard table on agentbeats.dev
// and keeps full-benchmark runs (246 questions).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://agentbeats.dev/agentbeater/officeqa';
const FULL_TOTAL = 246;

const board: Leaderboard = {
  benchmark: 'officeqa',
  host: 'AgentBeats',
  url: URL,
  feed: `${URL} (server-rendered leaderboard table)`,
  terms: 'AgentBeats publishes this public OfficeQA leaderboard. The almanac credits and links AgentBeats.',
  headline: 'Accuracy (%) across all 246 OfficeQA questions on the AgentBeats leaderboard.',
  harnesses: 'system',
  aliases: {
    'zaidishahbaz1/officeqa GPT-5.4': 'gpt-5-4',
  },
  stats: {
    correct: { name: 'Questions solved', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = tables(html).find((tbl) => tbl[0]?.some((c) => c.text === 'Agent') && tbl[0]?.some((c) => c.text === 'Accuracy') && tbl[0]?.some((c) => c.text === 'Total'));
    if (!t) throw new Error('AgentBeats OfficeQA leaderboard table missing');
    const head = t[0].map((c) => c.text);
    const agentIdx = head.indexOf('Agent');
    const accIdx = head.indexOf('Accuracy');
    const correctIdx = head.indexOf('Correct');
    const totalIdx = head.indexOf('Total');
    const dateIdx = head.indexOf('Latest Result');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const agent = (r[agentIdx]?.text ?? '').trim();
      const score = num(r[accIdx]?.text ?? '');
      const total = num(r[totalIdx]?.text ?? '');
      if (!agent || score === undefined || total !== FULL_TOTAL) continue;
      const correct = correctIdx >= 0 ? num(r[correctIdx]?.text ?? '') : undefined;
      const rawDate = dateIdx >= 0 ? (r[dateIdx]?.text ?? '').trim() : '';
      const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : undefined;
      rows.push({
        model: agent,
        harness: agent,
        score,
        ...(date ? { date } : {}),
        ...(correct !== undefined ? { metrics: { correct } } : {}),
      });
    }
    if (!rows.length) throw new Error('AgentBeats OfficeQA returned no full 246-question rows');
    return rows;
  },
};
export default board;
