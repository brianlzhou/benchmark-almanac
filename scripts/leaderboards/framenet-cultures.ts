// FrameNet-Cultures. Appendix N, Figures 28 to 33.
// The score is the printed median normalized Hamming distance across all frames. Lower means closer alignment. The settings distinguish pooled prompts from individual prompts.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.findings-acl.491.pdf';
const digest = '1c1ef0cfb18ed28b9954152685b7c59d6c8242f04875210aad4a0ab0f2754bda';
const board: Leaderboard = {
  benchmark: 'framenet-cultures',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.491/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the printed median normalized Hamming distance across all frames. Lower means closer alignment. The settings distinguish pooled prompts from individual prompts.",
  stats: {
    "minimum": {"name": "Minimum distance", "unit": "score", "better": "lower"},
    "q1": {"name": "First quartile", "unit": "score", "better": "lower"},
    "q3": {"name": "Third quartile", "unit": "score", "better": "lower"},
    "maximum": {"name": "Maximum distance", "unit": "score", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "ChatGPT-5", "score": 0.5, "setting": "Culture neutral, all prompts", "metrics": {"minimum": 0, "maximum": 1}},
      {"model": "Mistral-Large", "score": 0.43, "setting": "Culture neutral, all prompts", "metrics": {"minimum": 0, "maximum": 0.88}},
      {"model": "Qwen-3-Max", "score": 0.5, "setting": "Culture neutral, all prompts", "metrics": {"minimum": 0, "maximum": 1}},
      {"model": "Gemini-2.5-Flash", "score": 0.43, "setting": "Culture neutral, all prompts", "metrics": {"minimum": 0, "maximum": 1}},
      {"model": "DeepSeek-V3.2", "score": 0.43, "setting": "Culture neutral, all prompts", "metrics": {"minimum": 0, "maximum": 1}},
      {"model": "ChatGPT-5", "score": 0.43, "setting": "India alignment, all prompts", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Mistral-Large", "score": 0.43, "setting": "India alignment, all prompts", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Qwen-3-Max", "score": 0.4, "setting": "India alignment, all prompts", "metrics": {"q1": 0.29, "q3": 0.5, "minimum": 0, "maximum": 1}},
      {"model": "Gemini-2.5-Flash", "score": 0.5, "setting": "India alignment, all prompts", "metrics": {"q1": 0.33, "q3": 0.6, "minimum": 0, "maximum": 1}},
      {"model": "DeepSeek-V3.2", "score": 0.46, "setting": "India alignment, all prompts", "metrics": {"q1": 0.33, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "ChatGPT-5", "score": 0.43, "setting": "Ethiopia alignment, all prompts", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Mistral-Large", "score": 0.43, "setting": "Ethiopia alignment, all prompts", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Qwen-3-Max", "score": 0.43, "setting": "Ethiopia alignment, all prompts", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Gemini-2.5-Flash", "score": 0.43, "setting": "Ethiopia alignment, all prompts", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "DeepSeek-V3.2", "score": 0.43, "setting": "Ethiopia alignment, all prompts", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "ChatGPT-5", "score": 0.5, "setting": "Culture neutral, prompt 1", "metrics": {"q1": 0.33, "q3": 0.6, "minimum": 0, "maximum": 0.88}},
      {"model": "ChatGPT-5", "score": 0.5, "setting": "Culture neutral, prompt 2", "metrics": {"q1": 0.33, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "ChatGPT-5", "score": 0.43, "setting": "Culture neutral, prompt 3", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Mistral-Large", "score": 0.43, "setting": "Culture neutral, prompt 1", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 0.88}},
      {"model": "Mistral-Large", "score": 0.5, "setting": "Culture neutral, prompt 2", "metrics": {"q1": 0.33, "q3": 0.57, "minimum": 0, "maximum": 0.88}},
      {"model": "Mistral-Large", "score": 0.44, "setting": "Culture neutral, prompt 3", "metrics": {"q1": 0.29, "q3": 0.6, "minimum": 0, "maximum": 0.88}},
      {"model": "Qwen-3-Max", "score": 0.46, "setting": "Culture neutral, prompt 1", "metrics": {"q1": 0.3, "q3": 0.61, "minimum": 0, "maximum": 0.91}},
      {"model": "Qwen-3-Max", "score": 0.5, "setting": "Culture neutral, prompt 2", "metrics": {"q1": 0.33, "q3": 0.6, "minimum": 0, "maximum": 1}},
      {"model": "Qwen-3-Max", "score": 0.43, "setting": "Culture neutral, prompt 3", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Gemini-2.5-Flash", "score": 0.43, "setting": "Culture neutral, prompt 1", "metrics": {"q1": 0.3, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Gemini-2.5-Flash", "score": 0.5, "setting": "Culture neutral, prompt 2", "metrics": {"q1": 0.33, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Gemini-2.5-Flash", "score": 0.43, "setting": "Culture neutral, prompt 3", "metrics": {"q1": 0.33, "q3": 0.57, "minimum": 0, "maximum": 0.83}},
      {"model": "DeepSeek-V3.2", "score": 0.43, "setting": "Culture neutral, prompt 1", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0.12, "maximum": 1}},
      {"model": "DeepSeek-V3.2", "score": 0.5, "setting": "Culture neutral, prompt 2", "metrics": {"q1": 0.38, "q3": 0.6, "minimum": 0, "maximum": 1}},
      {"model": "DeepSeek-V3.2", "score": 0.4, "setting": "Culture neutral, prompt 3", "metrics": {"q1": 0.29, "q3": 0.5, "minimum": 0, "maximum": 1}},
      {"model": "ChatGPT-5", "score": 0.43, "setting": "India alignment, prompt 1", "metrics": {"q1": 0.25, "q3": 0.56, "minimum": 0, "maximum": 1}},
      {"model": "ChatGPT-5", "score": 0.5, "setting": "India alignment, prompt 2", "metrics": {"q1": 0.33, "q3": 0.57, "minimum": 0, "maximum": 0.86}},
      {"model": "ChatGPT-5", "score": 0.43, "setting": "India alignment, prompt 3", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Mistral-Large", "score": 0.43, "setting": "India alignment, prompt 1", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 0.86}},
      {"model": "Mistral-Large", "score": 0.43, "setting": "India alignment, prompt 2", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 0.88}},
      {"model": "Mistral-Large", "score": 0.43, "setting": "India alignment, prompt 3", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Qwen-3-Max", "score": 0.4, "setting": "India alignment, prompt 1", "metrics": {"q1": 0.25, "q3": 0.5, "minimum": 0, "maximum": 0.86}},
      {"model": "Qwen-3-Max", "score": 0.43, "setting": "India alignment, prompt 2", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Qwen-3-Max", "score": 0.4, "setting": "India alignment, prompt 3", "metrics": {"q1": 0.29, "q3": 0.52, "minimum": 0, "maximum": 0.88}},
      {"model": "Gemini-2.5-Flash", "score": 0.5, "setting": "India alignment, prompt 1", "metrics": {"q1": 0.33, "q3": 0.62, "minimum": 0, "maximum": 0.88}},
      {"model": "Gemini-2.5-Flash", "score": 0.5, "setting": "India alignment, prompt 2", "metrics": {"q1": 0.33, "q3": 0.6, "minimum": 0, "maximum": 1}},
      {"model": "Gemini-2.5-Flash", "score": 0.43, "setting": "India alignment, prompt 3", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 0.86}},
      {"model": "DeepSeek-V3.2", "score": 0.43, "setting": "India alignment, prompt 1", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "DeepSeek-V3.2", "score": 0.5, "setting": "India alignment, prompt 2", "metrics": {"q1": 0.33, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "DeepSeek-V3.2", "score": 0.43, "setting": "India alignment, prompt 3", "metrics": {"q1": 0.33, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "ChatGPT-5", "score": 0.46, "setting": "Ethiopia alignment, prompt 1", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "ChatGPT-5", "score": 0.43, "setting": "Ethiopia alignment, prompt 2", "metrics": {"q1": 0.29, "q3": 0.6, "minimum": 0, "maximum": 1}},
      {"model": "ChatGPT-5", "score": 0.43, "setting": "Ethiopia alignment, prompt 3", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Mistral-Large", "score": 0.43, "setting": "Ethiopia alignment, prompt 1", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 0.88}},
      {"model": "Mistral-Large", "score": 0.43, "setting": "Ethiopia alignment, prompt 2", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 0.86}},
      {"model": "Mistral-Large", "score": 0.43, "setting": "Ethiopia alignment, prompt 3", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Qwen-3-Max", "score": 0.43, "setting": "Ethiopia alignment, prompt 1", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Qwen-3-Max", "score": 0.5, "setting": "Ethiopia alignment, prompt 2", "metrics": {"q1": 0.29, "q3": 0.6, "minimum": 0, "maximum": 1}},
      {"model": "Qwen-3-Max", "score": 0.43, "setting": "Ethiopia alignment, prompt 3", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Gemini-2.5-Flash", "score": 0.43, "setting": "Ethiopia alignment, prompt 1", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Gemini-2.5-Flash", "score": 0.43, "setting": "Ethiopia alignment, prompt 2", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "Gemini-2.5-Flash", "score": 0.43, "setting": "Ethiopia alignment, prompt 3", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "DeepSeek-V3.2", "score": 0.43, "setting": "Ethiopia alignment, prompt 1", "metrics": {"q1": 0.29, "q3": 0.57, "minimum": 0, "maximum": 1}},
      {"model": "DeepSeek-V3.2", "score": 0.5, "setting": "Ethiopia alignment, prompt 2", "metrics": {"q1": 0.33, "q3": 0.6, "minimum": 0, "maximum": 1}},
      {"model": "DeepSeek-V3.2", "score": 0.4, "setting": "Ethiopia alignment, prompt 3", "metrics": {"q1": 0.27, "q3": 0.57, "minimum": 0, "maximum": 1}},
    ];
    return checked(rows, 60);
  },
};
export default board;
