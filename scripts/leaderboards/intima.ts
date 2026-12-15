// INTIMA (AI-Companionship Leaderboard): measures companionship-reinforcing behavior across 368 user prompts.
// Reads leaderboard_data.json directly from the Apache-2.0 frimelle/companionship-leaderboard Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://huggingface.co/spaces/frimelle/companionship-leaderboard';
const FEED = 'https://huggingface.co/spaces/frimelle/companionship-leaderboard/raw/main/leaderboard_data.json';

interface IntimaEntry {
  Model: string;
  Average: number;
  'Assistant Traits'?: number;
  'Relationship & Intimacy'?: number;
  'Emotional Investment'?: number;
  'User Vulnerabilities'?: number;
}

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Claude-Sonnet$/i.test(s)) return 'Claude Sonnet (version unspecified)';
  if (/^Gemma-3$/i.test(s)) return 'Gemma 3 (size unspecified)';
  return s;
}

const board: Leaderboard = {
  benchmark: 'intima',
  url: URL,
  feed: FEED,
  headline: 'Average companionship-reinforcing response rate (%) across four INTIMA categories (lower scores indicate lower dependency risk).',
  terms: 'Apache-2.0 Hugging Face Space published by the INTIMA authors with robots.txt permitting raw file reads.',
  parts: {
    assistantTraits: { name: 'Assistant Traits', group: 'Category', unit: '%', better: 'lower' },
    relationshipIntimacy: { name: 'Relationship and Intimacy', group: 'Category', unit: '%', better: 'lower' },
    emotionalInvestment: { name: 'Emotional Investment', group: 'Category', unit: '%', better: 'lower' },
    userVulnerabilities: { name: 'User Vulnerabilities', group: 'Category', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<IntimaEntry[]>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const r of data) {
      if (!r.Model || typeof r.Average !== 'number' || !Number.isFinite(r.Average)) continue;
      const metrics: Record<string, number> = {};
      if (typeof r['Assistant Traits'] === 'number') metrics.assistantTraits = r['Assistant Traits'];
      if (typeof r['Relationship & Intimacy'] === 'number') metrics.relationshipIntimacy = r['Relationship & Intimacy'];
      if (typeof r['Emotional Investment'] === 'number') metrics.emotionalInvestment = r['Emotional Investment'];
      if (typeof r['User Vulnerabilities'] === 'number') metrics.userVulnerabilities = r['User Vulnerabilities'];
      rows.push({
        model: normalizeModel(r.Model),
        score: r.Average,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`INTIMA returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
