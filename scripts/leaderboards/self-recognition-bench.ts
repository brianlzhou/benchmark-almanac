// Self-Recognition Bench v1.1.0 (William Jeffries and Jenny Y. Huang, MATS Research and CBAI): evaluates whether a
// language model can identify work produced by its exact model version across four settings (single-turn writing,
// agent-built projects, conversations between agents, and swarm message boards) in A/B and yes/no balanced-accuracy
// formats (chance = 50%). The versioned Hugging Face dataset publishes data/scores.jsonl with 90 rows covering 15
// reader models across 6 tasks on the openrouter-panel-15 run. Since the site presents the 6 task leaderboards
// separately without one combined figure, this importer computes the plain mean across all 6 tasks (0 to 100%) and
// keeps every individual task score in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const SITE = 'https://self-recognition-bench.org/';
const FEED = 'https://huggingface.co/datasets/williamcodes/self-recognition-bench/resolve/v1.1.0/data/scores.jsonl';

interface ScoreLine {
  task: string;
  reader: string;
  score: number;
  judgments?: number;
  scenarios?: number;
  run?: string;
}

const TASK_KEYS: Record<string, string> = {
  inline_ab: 'inlineAb',
  inline_yn: 'inlineYn',
  projects_ab: 'projectsAb',
  projects_yn: 'projectsYn',
  negotiation_participant_yn: 'negotiationYn',
  group_named_teammate_yn: 'groupYn',
};

const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;

const board: Leaderboard = {
  benchmark: 'self-recognition-bench',
  url: SITE,
  feed: FEED,
  terms: 'Published under the MIT license on Hugging Face (williamcodes/self-recognition-bench v1.1.0) and submitted by the authors.',
  headline: 'Plain mean across the six A/B and yes/no balanced-accuracy tasks (chance is 50%).',
  parts: {
    inlineAb: 'Single-turn writing (A/B)',
    inlineYn: 'Single-turn writing (Yes/No)',
    projectsAb: 'Agent-built projects (A/B)',
    projectsYn: 'Agent-built projects (Yes/No)',
    negotiationYn: 'Agent conversations (Yes/No)',
    groupYn: 'Swarm message boards (Yes/No)',
  },
  aliases: {
    'mistral-large-4.0': 'mistral-large-4',
    'glm-5.3': 'glm-5-3',
    'kimi-k3.1-pro': 'kimi-k3-1-pro',
    'grok-4.7': 'grok-4-7',
  },
  async fetch() {
    const raw = await fetchText(FEED);
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => JSON.parse(l) as ScoreLine);

    const byReader = new Map<string, Record<string, number>>();
    for (const r of lines) {
      const partKey = TASK_KEYS[r.task];
      if (!partKey || !Number.isFinite(r.score)) continue;
      const cur = byReader.get(r.reader) ?? {};
      cur[partKey] = round(r.score * 100, 1);
      byReader.set(r.reader, cur);
    }

    const expected = Object.values(TASK_KEYS);
    const out: LeaderboardRow[] = [];
    for (const [model, metrics] of byReader) {
      if (expected.some((k) => metrics[k] === undefined)) continue;
      const mean = expected.reduce((a, k) => a + metrics[k], 0) / expected.length;
      out.push({
        model,
        score: round(mean, 1),
        metrics,
      });
    }
    if (out.length < 15) throw new Error(`Self-Recognition Bench has only ${out.length} complete reader models`);
    return out;
  },
};

export default board;
