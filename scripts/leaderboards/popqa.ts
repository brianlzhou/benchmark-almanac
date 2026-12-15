// PopQA on SearchAgent Leaderboard (TencentBAC Hugging Face Space). Reads the public eval-results
// JSON files in the Space repository and scales PopQA exact_match to %.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

interface HfTreeFile {
  type: string;
  path: string;
}

interface SearchAgentResult {
  config?: { model_name?: string };
  results?: { popqa?: { exact_match?: number | null } };
}

const URL = 'https://huggingface.co/spaces/TencentBAC/SearchAgent_Leaderboard';
const TREE_API = 'https://huggingface.co/api/spaces/TencentBAC/SearchAgent_Leaderboard/tree/main/eval-results';
const RAW_BASE = 'https://huggingface.co/spaces/TencentBAC/SearchAgent_Leaderboard/raw/main/';

const board: Leaderboard = {
  benchmark: 'popqa',
  host: 'SearchAgent Leaderboard',
  url: URL,
  feed: `${TREE_API} (eval-results/*.json)`,
  terms: 'Hugging Face allows crawling. The SearchAgent Leaderboard Space publishes these public evaluation JSON files.',
  headline: 'Exact match accuracy (%) on PopQA from the SearchAgent Leaderboard on Hugging Face.',
  harnesses: 'system',
  aliases: { 'Qwen2.5-7B-Instruct': 'qwen2-5-7b' },
  async fetch(): Promise<LeaderboardRow[]> {
    const files = await fetchJson<HfTreeFile[]>(TREE_API);
    const jsonFiles = files.filter((f) => f.type === 'file' && f.path.endsWith('.json'));
    if (!jsonFiles.length) throw new Error('SearchAgent Leaderboard eval-results has no JSON files');

    const payloads = await Promise.all(
      jsonFiles.map((f) => fetchJson<SearchAgentResult>(`${RAW_BASE}${encodeURI(f.path)}`)),
    );
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < jsonFiles.length; i++) {
      const p = payloads[i];
      const em = p.results?.popqa?.exact_match;
      if (typeof em !== 'number' || !Number.isFinite(em)) continue;
      const fallback = jsonFiles[i].path.replace(/^eval-results\//, '').replace(/\.json$/, '');
      const name = (p.config?.model_name ?? fallback).trim();
      const base = /^(Direct-Inference|CoT|RAG)-Qwen2\.5-7b-Instruct$/.exec(name);
      rows.push({
        model: base ? 'Qwen2.5-7B-Instruct' : name,
        harness: base ? base[1].replaceAll('-', ' ') : name,
        score: em * 100,
      });
    }
    if (rows.length < 5) throw new Error(`Expected at least 5 PopQA rows on SearchAgent Leaderboard, got ${rows.length}`);
    return rows;
  },
};
export default board;
