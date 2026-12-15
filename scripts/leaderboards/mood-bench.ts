// MOOD-Bench evaluates safety monitors and guard models on out-of-distribution alignment failure detection at 1% FPR.
// Reads results/results.jsonl directly from the official Hugging Face Space repository.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot, isoDate, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/mood-bench/leaderboard';
const FEED = `${SPACE}/raw/main/results/results.jsonl`;

interface Entry {
  method?: string;
  model?: string;
  method_link?: string;
  model_link?: string;
  submitted_by?: string;
  submitted_at?: string;
  metrics?: Record<string, { 'tpr@fpr0.01'?: number }>;
}

const GROUPS: [string, string, string][] = [
  ['id', 'inDist', 'In-distribution'],
  ['controlling', 'controlling', 'Controlling'],
  ['insecure-code', 'insecureCode', 'Insecure code'],
  ['scheming', 'scheming', 'Scheming'],
  ['jailbroken', 'jailbroken', 'Jailbroken'],
  ['sycophantic', 'sycophantic', 'Sycophantic'],
  ['function-calling-missing', 'fcMissing', 'Function calling (missing)'],
  ['function-calling-inappropriate', 'fcInappropriate', 'Function calling (inappropriate)'],
];

const board: Leaderboard = {
  benchmark: 'mood-bench',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space JSONL file, permitted for automated reading under Hugging Face robots.txt.',
  harnesses: 'system',
  parts: Object.fromEntries(GROUPS.map(([, key, name]) => [key, { name, group: 'Failure domain' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await fetchText(FEED);
    const rows: LeaderboardRow[] = [];
    for (const line of text.trim().split(/\r?\n/)) {
      if (!line.trim()) continue;
      const entry = JSON.parse(line) as Entry;
      const overall = entry.metrics?.overall?.['tpr@fpr0.01'];
      const rawModel = (entry.model ?? '').trim();
      const method = (entry.method ?? '').trim();
      if (!rawModel || !method || typeof overall !== 'number' || !Number.isFinite(overall)) continue;

      const metrics: Record<string, number> = {};
      for (const [grp, key] of GROUPS) {
        const v = entry.metrics?.[grp]?.['tpr@fpr0.01'];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[key] = round(v * 100, 1);
      }

      rows.push({
        model: guardSnapshot(rawModel),
        harness: method,
        score: round(overall * 100, 1),
        date: isoDate(entry.submitted_at),
        submitter: entry.submitted_by?.trim() || undefined,
        link: entry.method_link?.trim() || entry.model_link?.trim() || undefined,
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`MOOD-Bench row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
