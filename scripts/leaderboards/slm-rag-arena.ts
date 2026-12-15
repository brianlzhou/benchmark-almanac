// SLM RAG Arena ranks small language models on context-grounded RAG QA and summarization via blind human Elo votes.
// Reads the live leaderboard table via the Space's read-only Gradio /gradio_api/call/load_leaderboard endpoint.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';
import { round, stripMarkup, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/aizip-dev/SLM-RAG-Arena';
const FEED = 'https://aizip-dev-slm-rag-arena.hf.space/gradio_api/call/load_leaderboard';

const board: Leaderboard = {
  benchmark: 'slm-rag-arena',
  url: URL,
  feed: FEED,
  terms: 'Public Hugging Face Space published by Aizip with robots.txt permitting public reads.',
  stats: {
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    wins: { name: 'Wins', unit: 'count', better: 'higher' },
    losses: { name: 'Losses', unit: 'count', better: 'lower' },
    ties: { name: 'Ties', unit: 'count' },
  },
  aliases: {
    'Phi-4-mini-instruct': 'phi-4-mini',
    'Qwen2.5-3b-Instruct': 'qwen2-5-3b',
    'Qwen2.5-1.5b-Instruct': 'qwen2-5-1-5b',
    'Llama-3.2-1b-Instruct': 'llama-3-2-1b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const req = await fetchJson<{ event_id?: string }>(FEED, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: [] }),
    });
    if (!req.event_id) throw new Error('SLM RAG Arena: Gradio load_leaderboard returned no event_id');
    const sse = await fetchText(`${FEED}/${encodeURIComponent(req.event_id)}`);
    const payload = sse.match(/event: complete\r?\ndata: ([^\n]+)/)?.[1];
    if (!payload) throw new Error('SLM RAG Arena: Gradio load_leaderboard did not complete');
    const [html] = JSON.parse(payload) as [string];
    if (typeof html !== 'string' || !html.includes('<tr')) {
      throw new Error('SLM RAG Arena: leaderboard HTML missing');
    }

    const trs = [...html.matchAll(/<tr[\s\S]*?<\/tr>/gi)];
    const rows: LeaderboardRow[] = [];
    for (const tr of trs) {
      const tds = [...tr[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => stripMarkup(m[1]));
      if (tds.length < 8) continue;
      const model = tds[1].replace(/\s*↗\s*$/g, '').trim();
      const eloMatch = tds[2].match(/(-?\d+(?:\.\d+)?)\s*(?:±\s*(\d+(?:\.\d+)?))?/);
      if (!model || /^nan$/i.test(model) || !eloMatch) continue;
      const score = Number(eloMatch[1]);
      const ci = eloMatch[2] ? Number(eloMatch[2]) : undefined;
      if (!Number.isFinite(score)) continue;

      const winRate = Number(tds[3].replace(/%$/, '').trim());
      const wins = Number(tds[4]);
      const losses = Number(tds[5]);
      const ties = Number(tds[6]);
      const comparisons = Number(tds[7]);

      const metrics: Record<string, number> = {};
      if (Number.isFinite(winRate)) metrics.winRate = winRate;
      if (Number.isFinite(wins)) metrics.wins = wins;
      if (Number.isFinite(losses)) metrics.losses = losses;
      if (Number.isFinite(ties)) metrics.ties = ties;

      rows.push({
        model,
        score,
        open: true,
        ...(ci !== undefined && Number.isFinite(ci) && ci > 0 ? { low: round(score - ci, 1), high: round(score + ci, 1) } : {}),
        ...(Number.isFinite(comparisons) && comparisons > 0 ? { trials: comparisons } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 10, 'SLM RAG Arena');
  },
};

export default board;
