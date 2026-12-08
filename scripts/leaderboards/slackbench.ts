// SlackBench (Bespoke Labs with UC Berkeley and University of Chicago, arXiv:2611.05512): agents answer questions
// about real research projects by reading a Slack workspace, GitHub repositories and Google Docs. Every row is a
// model inside a named agent (Claude Code, Codex CLI, OpenHands, Terminus-2 and others), so each harness is an entry
// of its own. The overall score is the unweighted mean of the four categories, averaged over 3 runs, with the agents
// reading Slack through MCP tools.
// The project site builds assets/js/data.js from the paper: per-category scores, the cost of one full run and the
// average steps per task. Bespoke Labs' blog post draws the same leaderboard from its own chart script, which added
// Gemini 4 Carbon after the paper. Rows only in the blog carry the overall score alone.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const SITE = 'https://huanzhimao.com/SlackBench/';
const DATA = `${SITE}assets/js/data.js`;
const BLOG = 'https://bespokelabs.ai/blog/slackbench';

type Result = { harness: string; model: string; AS: number; HA: number; SU: number; CI: number; overall: number; cost?: number; steps?: number };

const key = (harness: string, model: string) => `${harness}|${model}`.toLowerCase().replace(/[^a-z0-9|]/g, '');

async function blogRows(): Promise<{ model: string; harness: string; score: number }[]> {
  const page = await fetchText(BLOG);
  const src = page.match(/src="(\/assets\/blog\/slackbench\/charts\.[0-9a-f]+\.js)"/)?.[1];
  if (!src) throw new Error('SlackBench chart script not found in the blog post');
  const list = (await fetchText(new URL(src, BLOG).href)).match(/const LEADERBOARD = \[([\s\S]*?)\]\.map/)?.[1];
  if (!list) throw new Error('SlackBench LEADERBOARD array not found');
  return [...list.matchAll(/\['([^']+)',\s*'([^']+)',\s*'[^']*',\s*([\d.]+)\]/g)].map((m) => ({ model: m[1], harness: m[2], score: Number(m[3]) }));
}

const board: Leaderboard = {
  benchmark: 'slackbench',
  url: `${SITE}#leaderboard`,
  feed: `${DATA} (results) and ${BLOG} (leaderboard chart script)`,
  terms: 'Leaderboard data published by the SlackBench authors on the project site and in the Bespoke Labs blog post.',
  harnesses: 'system',
  costPer: 'run',
  parts: {
    AS: { name: 'Agentic search', group: 'Category' },
    HA: { name: 'Hallucination', group: 'Category' },
    SU: { name: 'Summarization', group: 'Category' },
    CI: { name: 'Circumstance inference', group: 'Category' },
  },
  stats: {
    steps: { name: 'Steps per task', unit: 'count', note: 'The average number of agent steps on one task.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(DATA);
    const body = js.slice(js.indexOf('{'), js.lastIndexOf('}') + 1);
    const results = (JSON.parse(body) as { results?: Result[] }).results ?? [];
    const rows: LeaderboardRow[] = results.map((r) => ({
      model: r.model,
      harness: r.harness,
      score: r.overall,
      date: '2026-11-03',
      ...(typeof r.cost === 'number' ? { cost: r.cost } : {}),
      metrics: { AS: r.AS, HA: r.HA, SU: r.SU, CI: r.CI, ...(typeof r.steps === 'number' ? { steps: r.steps } : {}) },
    }));
    // rows the blog added after the paper, such as Gemini 4 Carbon
    const have = new Set(rows.map((r) => key(r.harness ?? '', r.model)));
    try {
      for (const b of await blogRows()) if (!have.has(key(b.harness, b.model))) rows.push({ model: b.model, harness: b.harness, score: b.score, date: '2026-11-28' });
    } catch {
      // the project site's rows stand on their own
    }
    if (rows.length < 20) throw new Error(`SlackBench returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
