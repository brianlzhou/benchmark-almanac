import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.04831';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'InternLM2-20B-Reward': 'internlm2-20b-reward',
  'InternLM2-7B-Reward': 'internlm2-7b-reward',
  'Skywork-Reward-Gemma-2-27B-v0.2': 'skywork-reward-gemma-2-27b-v0-2',
  'Skywork-Reward-Llama-3.1-8B-v0.2': 'skywork-reward-llama-3-1-8b-v0-2',
  'Grok-3': 'grok-3',
  'Qwen3-8B': 'qwen3-8b',
  'Llama3.1-8B-Instruct': 'llama-3-1-8b',
};

export default {
  benchmark: 'storyrmb',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from StoryAlign (arXiv:2605.04831, Table 1), available under the arXiv perpetual non-exclusive license.',
  parts: {
    coherence: { name: 'Coherence', group: 'Dimension' },
    creativity: { name: 'Creativity', group: 'Dimension' },
    characterization: { name: 'Characterization', group: 'Dimension' },
    fluency: { name: 'Fluency', group: 'Dimension' },
    relevance: { name: 'Relevance', group: 'Dimension' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1:/i.test(t.caption) &&
        t.rows.some((r) => /Skywork-Reward-Gemma-2-27B-v0\.2/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('storyrmb: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(Reward Models|LLM-as-a-Judge|Ours)$/i.test(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [coherence, creativity, characterization, fluency, relevance, avg] = nums;
      const model = KNOWN[raw] ? raw : guardSnapshot(raw);
      rows.push({
        model,
        score: avg,
        metrics: {
          coherence,
          creativity,
          characterization,
          fluency,
          relevance,
        },
      });
    }
    if (rows.length !== 15) throw new Error(`storyrmb: expected 15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
