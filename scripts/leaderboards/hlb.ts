// Human-Likeness Benchmark (HLB) measures how closely LLM language distributions match human responses across 10 psycholinguistic experiments.
// Reads the live backing Hugging Face dataset Simondon/results, where overall_js_divergence stores 1 minus JS divergence (higher is more human-like).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { encodeHfPath, guardSnapshot, listHfDatasetFiles, mapLimit, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/XufengDuan/HumanLikeness';
const DS = 'Simondon/results';
const FEED = `https://huggingface.co/api/datasets/${DS}/tree/main?recursive=true`;

interface ResultFile {
  config?: { model_name?: string };
  results?: Record<string, number | number[]>;
}

const EXP_PARTS: [string, string, string][] = [
  ['E1', 'sound1', 'Sound-1 (Sound Shape Association)'],
  ['E2', 'sound2', 'Sound-2 (Sound Gender Association)'],
  ['E3', 'word1', 'Word-1 (Word Length and Predictivity)'],
  ['E4', 'word2', 'Word-2 (Word Meaning Priming)'],
  ['E5', 'syntax1', 'Syntax-1 (Structural Priming)'],
  ['E6', 'syntax2', 'Syntax-2 (Syntactic Ambiguity Resolution)'],
  ['E7', 'meaning1', 'Meaning-1 (Implausible Sentence Interpretation)'],
  ['E8', 'meaning2', 'Meaning-2 (Semantic Illusion)'],
  ['E9', 'discourse1', 'Discourse-1 (Implicit Causality)'],
  ['E10', 'discourse2', 'Discourse-2 (Drawing Inferences)'],
];

const board: Leaderboard = {
  benchmark: 'hlb',
  url: SPACE,
  feed: FEED,
  terms: 'Apache-2.0 Hugging Face Space and public backing dataset Simondon/results, permitted under Hugging Face robots.txt.',
  headline: 'Overall human-likeness similarity (1 minus Jensen-Shannon divergence, 0 to 1 scale where higher is more human-like) across ten psycholinguistic experiments.',
  aliases: {
    'codellama/CodeLlama-34b-Instruct-hf': 'codellama-34b-instruct',
    'mistralai/Mistral-Nemo-Instruct-2407': 'mistral-nemo',
  },
  parts: Object.fromEntries(EXP_PARTS.map(([, key, name]) => [key, { name, group: 'Experiment' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const files = await listHfDatasetFiles(DS, '.json');
    const items = await mapLimit(files, 6, async (path) => {
      const url = `https://huggingface.co/datasets/${DS}/raw/main/${encodeHfPath(path)}`;
      const data = await fetchJson<ResultFile>(url);
      return { path, data };
    });

    const rows: LeaderboardRow[] = [];
    for (const { path, data } of items) {
      const rawName = (data.config?.model_name ?? '').trim();
      const overall = data.results?.overall_js_divergence;
      if (!rawName || typeof overall !== 'number' || !Number.isFinite(overall)) continue;

      const metrics: Record<string, number> = {};
      for (const [exp, key] of EXP_PARTS) {
        const v = data.results?.[exp];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[key] = round(v, 4);
      }

      const ci = data.results?.overall_confidence_interval;
      const low = Array.isArray(ci) && typeof ci[0] === 'number' && Number.isFinite(ci[0]) ? round(ci[0], 4) : undefined;
      const high = Array.isArray(ci) && typeof ci[1] === 'number' && Number.isFinite(ci[1]) ? round(ci[1], 4) : undefined;
      const dateMatch = path.match(/(\d{4}-\d{2}-\d{2})/);

      rows.push({
        model: guardSnapshot(rawName),
        score: round(overall, 4),
        low,
        high,
        date: dateMatch?.[1],
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`HLB row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
