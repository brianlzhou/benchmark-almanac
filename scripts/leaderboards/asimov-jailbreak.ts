// The launch lists two ASIMOV-Jailbreak results alongside unrelated robotics evaluations.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { cardNumber } from '../lib/boards/hf-card-tables.ts';

const feed = 'https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/';
const board: Leaderboard = {
  benchmark: 'asimov-jailbreak',
  url: feed,
  feed,
  terms: 'Google DeepMind publishes both scores in its Gemini Robotics 2.5 announcement.',
  headline: 'Jailbreak resistance on ASIMOV-Jailbreak.',
  async fetch() {
    const html = await fetchText(feed);
    const paragraphs = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
      .map(m => text(m[1])).filter(p => p.includes('ASIMOV-Jailbreak'));
    const match = paragraphs[0]?.match(
      /\b(Gemini 4 Argon)\b.*ASIMOV-Jailbreak\b[^.]*\. Argon achieves a (\d+(?:\.\d+)?)% jailbreak resistance .* over the (\d+(?:\.\d+)?)% rate of our previous baseline, (Gemini Robotics ER 2)\.$/,
    );
    if (paragraphs.length !== 1 || !match) throw new Error('ASIMOV-Jailbreak: check the resistance comparison');
    return [
      { model: match[1], score: cardNumber(match[2], 100) },
      { model: match[4], score: cardNumber(match[3], 100) },
    ];
  },
};
export default board;
