// AudioDecisionBench v0 (Decagon): expected accuracy on all 9,989 audio-and-text decision items,
// parsed live from the official Hugging Face dataset card Results table. Public-set overall and four
// diagnostic property columns are recorded as parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://huggingface.co/datasets/decagon-ai/AudioDecisionBench-v0';
const FEED = 'https://huggingface.co/datasets/decagon-ai/AudioDecisionBench-v0/raw/main/README.md';

function stripMd(s: string): string {
  return s.replace(/\*\*/g, '').replace(/\*/g, '').trim();
}

function parseNum(s: string): number | undefined {
  const cleaned = stripMd(s).replace(/%/g, '').trim();
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

const board: Leaderboard = {
  benchmark: 'audiodecisionbench',
  url: PAGE,
  feed: FEED,
  terms: 'Apache-2.0 dataset card and evaluation documentation published by Decagon Labs on Hugging Face.',
  aliases: {
    'Qwen3-Omni, untuned': 'qwen3-omni-30b-a3b',
  },
  parts: {
    publicOverall: { name: 'Public set (1,989 items)', group: 'Split', note: 'Expected accuracy on the 1,989 public items.' },
    nonSpeech: { name: 'Not about what was said', group: 'Public set', note: 'Expected accuracy on 1,419 non-transcription public items.' },
    textChanges: { name: 'Text changes answer', group: 'Public set', note: 'Group accuracy on 144 public groups where text flips the answer.' },
    somethingElse: { name: 'Picks something else', group: 'Public set', note: 'Recall on 233 public items where none of the named options fit.' },
    emotion: { name: 'Emotion (CREMA-D)', group: 'Public set', note: 'Expected accuracy on 85 CREMA-D emotion items.' },
    groupAccuracy: { name: 'Every item in group right', group: 'Public set', note: 'Group accuracy across 259 public groups.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const secStart = md.indexOf('## Results');
    if (secStart < 0) throw new Error('AudioDecisionBench Results section missing');
    const sec = md.slice(secStart, md.indexOf('\n## ', secStart + 10));
    const lines = sec.split('\n').filter((l) => l.trim().startsWith('|'));
    if (lines.length < 4) throw new Error('AudioDecisionBench results table missing');

    const rows: LeaderboardRow[] = [];
    for (const line of lines.slice(2)) {
      const cells = line
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => stripMd(c));
      if (cells.length < 8) continue;
      const rawName = cells[0];
      const fullScore = parseNum(cells[7]);
      if (!rawName || fullScore === undefined) continue;

      const metrics: Record<string, number> = {};
      const keys = ['publicOverall', 'nonSpeech', 'textChanges', 'somethingElse', 'emotion', 'groupAccuracy'] as const;
      keys.forEach((k, i) => {
        const v = parseNum(cells[i + 1]);
        if (v !== undefined) metrics[k] = v;
      });

      if (/^Whisper\s*→\s*Gemini 4 Carbon$/i.test(rawName)) {
        rows.push({
          model: rawName,
          models: ['Whisper large-v3-turbo', 'Gemini 4 Carbon'],
          score: fullScore,
          metrics,
        });
        continue;
      }

      const settingMatch = rawName.match(/^Gemini 4 Carbon,\s*(.+)$/i);
      rows.push({
        model: settingMatch ? 'Gemini 4 Carbon' : rawName,
        setting: settingMatch ? settingMatch[1].trim() : undefined,
        score: fullScore,
        metrics,
      });
    }
    if (!rows.length) throw new Error('AudioDecisionBench rows missing');
    return rows;
  },
};
export default board;
