// Arabic Broad Leaderboard (ABL) by SILMA AI, hosted on Hugging Face Spaces.
// Scores each model on a 0 to 10 composite scale across Arabic and multilingual tasks, converted to 0 to 100%.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { findGradioTable, guardW4Snapshot, round, stripMarkup, verifyRows, type GradioConfig } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/silma-ai/Arabic-LLM-Leaderboard';
const FEED = 'https://silma-ai-arabic-llm-leaderboard.hf.space/config';

const board: Leaderboard = {
  benchmark: 'arabic-broad-leaderboard-silma',
  url: URL,
  feed: FEED,
  terms: 'Apache-2.0 Hugging Face Space published by SILMA AI with robots.txt permitting public reads.',
  headline: 'Overall Benchmark Score on a 0 to 10 scale converted to 0 to 100 percentage points.',
  notModels: /^openrouter\/auto$/i,
  stats: {
    speed: { name: 'Speed', better: 'higher', note: 'Generation speed in words per second.' },
    contamination: { name: 'Contamination score', unit: '%', better: 'lower', note: 'Estimated probability of benchmark training data contamination.' },
  },
  aliases: {
    'google/gemini-2.5-pro-preview-05-06': 'gemini-2-5-pro-may-2025',
    'google/gemini-2.5-flash-preview-04-17': 'gemini-2-5-flash-apr-2025',
    'CohereLabs/c4ai-command-a-03-2025': 'cohere-command-a',
    'Qwen/Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen/Qwen2.5-3B-Instruct': 'qwen2-5-3b',
    'Qwen/Qwen2.5-1.5B-Instruct': 'qwen2-5-1-5b',
    'Qwen/Qwen2.5-0.5B-Instruct': 'qwen2-5-0-5b',
    'microsoft/Phi-4-mini-instruct': 'phi-4-mini',
    'meta-llama/Llama-3.2-1B-Instruct': 'llama-3-2-1b',
    'mistralai/Mistral-Small-3.1-24B-Instruct-2503': 'mistral-small-3-1',
    'meta-llama/Llama-3.1-8B-Instruct': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const cfg = await fetchJson<GradioConfig>(FEED);
    const table = findGradioTable(
      cfg,
      (h) => h.includes('Model Name') && h.includes('Benchmark Score (0-10)') && !h.includes('MMLU Score'),
      'Arabic Broad Leaderboard',
    );
    const iModel = table.headers.indexOf('Model Name');
    const iScore = table.headers.indexOf('Benchmark Score (0-10)');
    const iSpeed = table.headers.indexOf('Speed (words/sec)');
    const iCont = table.headers.indexOf('Contamination Score');
    const iSource = table.headers.indexOf('Source');

    const rows: LeaderboardRow[] = [];
    for (const r of table.data) {
      let model = stripMarkup(r[iModel]);
      const rawScore = Number(stripMarkup(r[iScore]));
      if (!model || !Number.isFinite(rawScore)) continue;

      let setting: string | undefined;
      const modeMatch = model.match(/\s*\(No-Thinking Mode\)\s*$/i);
      if (modeMatch) {
        model = model.slice(0, modeMatch.index).trim();
        setting = 'non-thinking';
      }
      model = guardW4Snapshot(model);

      const metrics: Record<string, number> = {};
      if (iSpeed >= 0) {
        const sp = Number(stripMarkup(r[iSpeed]));
        if (Number.isFinite(sp) && sp > 0) metrics.speed = sp;
      }
      if (iCont >= 0) {
        const co = Number(stripMarkup(r[iCont]));
        if (Number.isFinite(co)) metrics.contamination = co;
      }
      const src = iSource >= 0 ? stripMarkup(r[iSource]) : '';
      const open = src === 'HF' ? true : src === 'API' ? false : undefined;

      rows.push({
        model,
        score: round(rawScore * 10, 2),
        ...(setting ? { setting } : {}),
        ...(open !== undefined ? { open } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 50, 'Arabic Broad Leaderboard');
  },
};

export default board;
