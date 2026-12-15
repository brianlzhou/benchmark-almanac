// Honglou-Poem. Table 5 and Appendix Tables 7 to 10.
// The score is average rank among twelve generators for 160 prompts, as judged by Poet-4B. Lower is better.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.emnlp-main.1534.pdf';
const digest = 'c6eb655ff8b2ca40061f7f96d968163d0a54798092900d749078cc58d62e2a9a';
const board: Leaderboard = {
  benchmark: 'honglou-poem',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1534/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is average rank among twelve generators for 160 prompts, as judged by Poet-4B. Lower is better.",
  stats: {
    "top": {"name": "Top-one rate", "unit": "%", "better": "higher"},
    "gemini": {"name": "Rank by Gemini 2.5 Pro", "unit": "score", "better": "lower"},
    "glm": {"name": "Rank by GLM-4.6", "unit": "score", "better": "lower"},
    "kimi": {"name": "Rank by Kimi-k2", "unit": "score", "better": "lower"},
    "deepseek": {"name": "Rank by DeepSeek-R1", "unit": "score", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "GLM-4.6", "score": 3.32, "setting": "Poet-4B, expert persona, five demonstrations, random order", "metrics": {"top": 27.9, "gemini": 4.15, "glm": 4.6, "kimi": 5.6, "deepseek": 4.53}},
      {"model": "Gemini-2.5-Pro", "score": 3.39, "setting": "Poet-4B, expert persona, five demonstrations, random order", "metrics": {"top": 27.3, "gemini": 4.34, "glm": 4.96, "kimi": 3.7, "deepseek": 4.68}},
      {"model": "Kimi-k2", "score": 3.86, "setting": "Poet-4B, expert persona, five demonstrations, random order", "metrics": {"top": 16.5, "gemini": 3.18, "glm": 3.41, "kimi": 4, "deepseek": 3.69}},
      {"model": "GPT-5.2", "score": 4.64, "setting": "Poet-4B, expert persona, five demonstrations, random order", "metrics": {"top": 5.5, "gemini": 4.35, "glm": 4.67, "kimi": 4.9, "deepseek": 4.74}},
      {"model": "o3", "score": 5.16, "setting": "Poet-4B, expert persona, five demonstrations, random order", "metrics": {"top": 3.7, "gemini": 4.55, "glm": 4.17, "kimi": 3.7, "deepseek": 4.08}},
      {"model": "Gemini-3-Pro", "score": 5.63, "setting": "Poet-4B, expert persona, five demonstrations, random order", "metrics": {"top": 14.5, "gemini": 5.5, "glm": 5.62, "kimi": 8.6, "deepseek": 6.59}},
      {"model": "Claude-4.5-Sonnet", "score": 6.33, "setting": "Poet-4B, expert persona, five demonstrations, random order", "metrics": {"top": 2.5, "gemini": 6.41, "glm": 6.45, "kimi": 6.25, "deepseek": 6.43}},
      {"model": "Hunyuan-turbos", "score": 6.96, "setting": "Poet-4B, expert persona, five demonstrations, random order", "metrics": {"top": 2.4, "gemini": 6.7, "glm": 6.73, "kimi": 5.95, "deepseek": 6.59}},
      {"model": "Deepseek-V3.1", "score": 9.4, "setting": "Poet-4B, expert persona, five demonstrations, random order", "metrics": {"top": 0, "gemini": 9.76, "glm": 9.36, "kimi": 8.65, "deepseek": 9.77}},
      {"model": "Deepseek-R1", "score": 9.44, "setting": "Poet-4B, expert persona, five demonstrations, random order", "metrics": {"top": 0, "gemini": 9.79, "glm": 9.45, "kimi": 8.85, "deepseek": 9.44}},
      {"model": "Grok-4", "score": 9.56, "setting": "Poet-4B, expert persona, five demonstrations, random order", "metrics": {"top": 0, "gemini": 9.53, "glm": 9.4, "kimi": 9.05, "deepseek": 8.41}},
      {"model": "GPT-4o", "score": 9.89, "setting": "Poet-4B, expert persona, five demonstrations, random order", "metrics": {"top": 0, "gemini": 9.76, "glm": 8.99, "kimi": 8.75, "deepseek": 9.05}},
    ];
    return checked(rows, 12);
  },
};
export default board;
