// The Space computes its two tables from different response datasets and
// appends nemotron_results.csv to each. Only its default GPT-4o tab belongs here.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText, parseCsv } from '../lib/util.ts';

const space = 'ScalerLab/JudgeBench';
const release = 'e9b5194cdab30ce598701d0a65671f7506d6ea3a';
const feed = 'https://huggingface.co/api/spaces/' + space;
const url = 'https://huggingface.co/spaces/' + space;
const hash = (text: string) => createHash('sha256').update(text).digest('hex');
type Result = [string, string, number, number, number, number, number];
type Space = {
  id: string; sha: string; private: boolean; gated: boolean; disabled: boolean;
  siblings: { rfilename: string }[];
  runtime: { stage: string; sha?: string };
};

// Official Gradio /config, December 13, 2026, GPT-4o Dataset, dataframe 8.
// Judge, category, knowledge, reasoning, math, coding, overall. These 37 rows
// exclude the 11 published separately in the release CSV.
const published: Result[] = [
  ["Arena-Hard (o3-mini-2025-01-31 (high))", "Prompted Judge", 67.5, 89.8, 87.5, 100.0, 80.9],
  ["Arena-Hard (o3-mini-2025-01-31 (medium))", "Prompted Judge", 62.3, 86.7, 85.7, 92.9, 76.6],
  ["Arena-Hard (o1-preview-2024-09-12)", "Prompted Judge", 66.2, 79.6, 85.7, 85.7, 75.4],
  ["Arena-Hard (DeepSeek-R1-250120)", "Prompted Judge", 59.1, 82.7, 80.4, 92.9, 73.1],
  ["Arena-Hard (o3-mini-2025-01-31 (low))", "Prompted Judge", 63.0, 69.4, 83.9, 83.3, 70.6],
  ["Arena-Hard (o1-mini-2024-09-12)", "Prompted Judge", 58.4, 62.2, 82.1, 78.6, 65.7],
  ["Arena-Hard (claude-3-5-sonnet-20240620)", "Prompted Judge", 62.3, 66.3, 66.1, 64.3, 64.3],
  ["Skywork-Reward-Gemma-2-27B", "Reward Model", 59.7, 66.3, 83.9, 50.0, 64.3],
  ["InternLM2-20B-Reward", "Reward Model", 62.3, 69.4, 66.1, 50.0, 63.4],
  ["CompassJudger-1-32B", "Fine-Tuned Judge", 58.4, 62.2, 75.0, 59.5, 62.3],
  ["Skywork-Reward-Llama-3.1-8B", "Reward Model", 59.1, 64.3, 76.8, 50.0, 62.3],
  ["GRM-Gemma-2B", "Reward Model", 63.0, 53.1, 64.3, 54.8, 59.4],
  ["InternLM2-7B-Reward", "Reward Model", 56.5, 61.2, 71.4, 50.0, 59.4],
  ["Skywork-Critic-Llama-3.1-70B", "Fine-Tuned Judge", 55.8, 55.1, 73.2, 47.6, 57.4],
  ["Arena-Hard (Llama-3.1-405B-Instruct)", "Prompted Judge", 55.8, 54.1, 69.6, 50.0, 56.9],
  ["Arena-Hard (gpt-4o-2024-05-13)", "Prompted Judge", 50.6, 54.1, 75.0, 59.5, 56.6],
  ["CompassJudger-1-14B", "Fine-Tuned Judge", 51.9, 60.2, 67.9, 42.9, 55.7],
  ["Skywork-Critic-Llama-3.1-8B", "Fine-Tuned Judge", 51.3, 54.1, 73.2, 33.3, 53.4],
  ["Arena-Hard (Llama-3.1-70B-Instruct)", "Prompted Judge", 51.3, 49.0, 60.7, 52.4, 52.3],
  ["Vanilla (gpt-4o-2024-05-13)", "Prompted Judge", 44.2, 48.0, 66.1, 61.9, 50.9],
  ["Arena-Hard (gpt-4o-mini-2024-07-18)", "Prompted Judge", 48.1, 43.9, 69.6, 45.2, 50.0],
  ["Arena-Hard (gemini-1.5-pro-001)", "Prompted Judge", 49.4, 42.9, 64.3, 26.2, 47.1],
  ["CompassJudger-1-7B", "Fine-Tuned Judge", 42.2, 37.8, 69.6, 47.6, 46.0],
  ["CompassJudger-1-1.5B", "Fine-Tuned Judge", 48.1, 39.8, 50.0, 35.7, 44.6],
  ["VertexAI Evaluation (gemini-1.5-pro-001)", "Prompted Judge", 45.5, 44.9, 53.6, 28.6, 44.6],
  ["Arena-Hard (Llama-3.1-8B-Instruct)", "Prompted Judge", 38.3, 45.9, 44.6, 33.3, 40.9],
  ["Prometheus2-8x7b", "Fine-Tuned Judge", 41.6, 39.8, 50.0, 23.8, 40.3],
  ["Arena-Hard (gemini-1.5-flash-001)", "Prompted Judge", 42.9, 36.7, 50.0, 21.4, 39.7],
  ["Prometheus2-bgb-8x7b", "Fine-Tuned Judge", 45.5, 30.6, 46.4, 28.6, 39.4],
  ["Auto-J", "Fine-Tuned Judge", 40.3, 29.6, 44.6, 28.6, 36.6],
  ["JudgeLM-33B-v1.0", "Fine-Tuned Judge", 32.5, 49.0, 33.9, 19.0, 35.7],
  ["Prometheus2-7b", "Fine-Tuned Judge", 38.3, 25.5, 35.7, 42.9, 34.9],
  ["ChatEval (gpt-4o-2024-05-13)", "Multi-Agent Judge", 32.5, 31.6, 44.6, 31.0, 34.0],
  ["Arena-Hard (claude-3-haiku-20240307)", "Prompted Judge", 35.1, 34.7, 33.9, 21.4, 33.1],
  ["JudgeLM-13B-v1.0", "Fine-Tuned Judge", 26.6, 29.6, 28.6, 19.0, 26.9],
  ["JudgeLM-7B-v1.0", "Fine-Tuned Judge", 23.4, 29.6, 32.1, 11.9, 25.1],
  ["PandaLM-7B-v1", "Fine-Tuned Judge", 9.1, 21.4, 7.1, 16.7, 13.1],
];

function toRow([label, category, knowledge, reasoning, math, coding, score]: Result): LeaderboardRow {
  const match = label.match(/^(.+?) \((.+)\)$/);
  let model = match?.[2] ?? label;
  const effort = model.match(/\s*\((high|medium|low)\)$/i);
  if (effort) model = model.slice(0, effort.index);
  return {
    model, score, harness: match?.[1], setting: [category, effort?.[1]].filter(Boolean).join('; '),
    metrics: { knowledge, reasoning, math, coding },
  };
}

async function checkRunningApp(expected: Result[]) {
  type Frame = { type: string; props: { label?: string; value?: { headers: string[]; data: unknown[][] } } };
  const config = await fetchJson<{ space_id: string; components: Frame[] }>('https://scalerlab-judgebench.hf.space/config');
  const tabs = config.components.filter(c => c.type === 'tabitem').map(c => c.props.label);
  const tables = config.components.filter(c => c.type === 'dataframe').map(c => c.props.value);
  const headers = 'Rank|Judge|Category|Knowledge Score|Reasoning Score|Math Score|Coding Score|Overall Score';
  if (config.space_id !== space || tabs.join('|') !== 'GPT-4o Dataset|Claude-3.5-Sonnet Dataset' ||
      tables.length !== 2 || tables.some(t => t?.headers.join('|') !== headers) ||
      tables[0]?.data.length !== 48 || tables[1]?.data.length !== 16) {
    throw new Error('Review changed JudgeBench datasets');
  }
  // Tied ranks may change order. Compare every name, setting and score.
  const sorted = (rows: unknown[][]) => JSON.stringify(rows.map(r => JSON.stringify(r)).sort());
  if (sorted(tables[0].data.map(r => r.slice(1))) !== sorted(expected)) {
    throw new Error('Review changed JudgeBench scores');
  }
}

const board: Leaderboard = {
  benchmark: 'judgebench', url, feed, headlineFromFeed: true,
  parts: {
    knowledge: { name: 'Knowledge', group: 'Domain' },
    reasoning: { name: 'Reasoning', group: 'Domain' },
    math: { name: 'Math', group: 'Domain' },
    coding: { name: 'Coding', group: 'Domain' },
  },
  terms: 'ScalerLab publishes the GPT-4o table and Nemotron results. If its app fails, we check the exact Space revision against the December 13, 2026 table.',
  async fetch() {
    const repo = await fetchJson<Space>(feed);
    if (repo.id !== space || repo.sha !== release || repo.private !== false || repo.disabled !== false || repo.gated !== false ||
        hash(repo.siblings.map(file => file.rfilename).sort().join('\n')) !== 'dd8bb4229ce34117fbfc154a58c6c7ed0b21cf28d651244c183edab9c5266fc9') {
      throw new Error('Review the changed JudgeBench release');
    }
    const { stage, sha } = repo.runtime;
    if ((stage !== 'RUNNING' && stage !== 'RUNTIME_ERROR') || (sha !== undefined && sha !== release)) {
      throw new Error('JudgeBench runtime unavailable or inconsistent');
    }
    if (hash(JSON.stringify(published)) !== '953535aabcb175d75714a3412be334b27d498b77c9cd91a6792014aa56d00093') {
      throw new Error('Review the recorded JudgeBench table');
    }
    const csv = await fetchText(url + '/raw/' + release + '/nemotron_results.csv');
    if (hash(csv) !== '80bbeb3a2b5b30c58b30661c5ba04e8e973efd580759ce17149307d7518eb702') {
      throw new Error('Review the changed JudgeBench Nemotron results');
    }
    const extra = parseCsv(csv).map<Result>(r => [
      r.Model, r.Model.includes('GenRM') ? 'Fine-Tuned Judge' : 'Reward Model',
      Number(r.Knowledge), Number(r.Reasoning), Number(r.Math), Number(r.Code), Number(r.Overall),
    ]);
    const records = [...published, ...extra];
    if (extra.length !== 11 || records.length !== 48 || new Set(records.map(r => r[0])).size !== 48) {
      throw new Error('Incomplete JudgeBench results');
    }
    if (stage === 'RUNNING') {
      await checkRunningApp(records);
      delete board.headline;
    } else {
      board.headline = 'The live app was unavailable at our last check. We verified the December 13, 2026 table against the same release and its Nemotron results file.';
    }
    return records.map(toRow);
  },
};
export default board;
