// SOLO Bench (jd-3d): unique four-word sentence generation without repeating words from a 4,000-word vocabulary.
// Reads the MIT-licensed README rankings tables: Easy (250 sentences, 0-100 score) as headline and Medium (500 sentences) as a stat.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://github.com/jd-3d/SOLOBench';
const FEED = 'https://raw.githubusercontent.com/jd-3d/SOLOBench/main/README.md';

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2|mistral[- ]?large[- ]?2)$/i;

function parseSection(section: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const line of section.split(/\r?\n/)) {
    const m = line.match(/^\|\s*([^|]+?)\s*\|\s*([\d.]+)%\s*\|$/);
    if (!m) continue;
    const raw = m[1].replace(/\*+$/, '').trim();
    const score = Number(m[2]);
    if (!raw || /^model name$/i.test(raw) || !Number.isFinite(score)) continue;
    out.set(raw, score);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'solo-bench',
  url: PAGE,
  feed: FEED,
  terms: 'Published under the MIT license at github.com/jd-3d/SOLOBench.',
  headline: 'SOLO Bench Easy score (0 to 100, percentage of 250 valid unique sentences), with SOLO Bench Medium stored as a stat.',
  aliases: {
    'gpt4.5': 'gpt-4-5',
    'grok-3-beta': 'grok-3',
    'deepseek-chat-v3-0324': 'deepseek-v3-mar-2025',
    'llama-3.1-nemotron-ultra-253b-v1': 'llama-3-1-nemotron-ultra-253b-v1',
    'llama-3.1-405b-instruct': 'llama-3-1-405b',
  },
  stats: {
    medium: { name: 'SOLO Bench Medium', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const easySec = md.match(/\*\*SOLO Bench - Easy\*\*([\s\S]*?)(?=\*\*SOLO Bench - Medium\*\*|$)/)?.[1];
    const medSec = md.match(/\*\*SOLO Bench - Medium\*\*([\s\S]*)$/)?.[1] ?? '';
    if (!easySec) throw new Error('SOLO Bench Easy table not found in README');
    const easy = parseSection(easySec);
    const medium = parseSection(medSec);
    if (easy.size < 15) throw new Error(`SOLO Bench Easy returned too few rows: ${easy.size}`);
    const rows: LeaderboardRow[] = [];
    for (const [raw, score] of easy) {
      let clean = raw.replace(/:free$/i, '').trim();
      let setting: string | undefined;
      if (/:thinking$/i.test(clean)) {
        clean = clean.replace(/:thinking$/i, '').trim();
        setting = 'thinking';
      }
      // On 2025-05-01: deepseek-r1 is Jan 2025 (May 2025 did not exist yet); gemini2.5-pro has Mar/May previews so guard.
      let model = clean;
      if (/^deepseek-r1$/i.test(clean)) model = 'deepseek-r1';
      else if (/^gemini-?2\.5-pro$/i.test(clean)) model = 'Gemini 2.5 Pro (snapshot unspecified)';
      else if (/^gemini-?2\.5-flash-preview$/i.test(clean)) model = 'gemini-2.5-flash-preview-04-17';
      else if (UNDATED_FAMILY.test(clean)) model = `${clean} (snapshot unspecified)`;
      const medScore = medium.get(raw);
      rows.push({
        model,
        score,
        date: '2025-05-01',
        ...(setting ? { setting } : {}),
        ...(medScore !== undefined ? { metrics: { medium: medScore } } : {}),
      });
    }
    return rows;
  },
};

export default board;
