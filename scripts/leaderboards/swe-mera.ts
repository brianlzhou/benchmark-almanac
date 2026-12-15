// SWE-MERA: continuously updated multilingual software engineering benchmark across Python, Go, and PHP repositories.
// Reads data/index.json, data/model_metadata.json, and each model's results.jsonl to compute pass@1 (%) and pass@6 (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const SITE = 'https://mera-evaluation.github.io/demo-swe-mera/';
const INDEX = `${SITE}data/index.json`;
const META = `${SITE}data/model_metadata.json`;

interface IndexFile {
  models: { name: string; files?: { results?: string } }[];
}

interface ModelMeta {
  skfold?: string;
  model?: string;
}

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2|mistral[- ]?large[- ]?2)$/i;

function cleanModelName(raw: string, entryName: string): string {
  if (entryName === 'msa-qwen3_235b_a22b_instruct') return 'Qwen3-235B-A22B-Instruct';
  const m = raw.replace(/^https?:\/\/huggingface\.co\/[^/]+\//i, '').trim();
  return UNDATED_FAMILY.test(m) ? `${m} (snapshot unspecified)` : m;
}

const board: Leaderboard = {
  benchmark: 'swe-mera',
  url: SITE,
  feed: `${INDEX} and per-model results.jsonl`,
  terms: 'Public GitHub Pages leaderboard published by the MERA Evaluation team. Scores are credited to MERA Evaluation.',
  harnesses: 'system',
  aliases: {
    'DeepSeek-R1-DQ32B': 'deepseek-r1-distill-qwen-32b',
    'MiniMax-2.5': 'minimax-m2-5',
    'Qwen3-Coder-30B': 'qwen3-coder-30b-a3b-instruct',
    'Qwen3-235B-A22B-Instruct': 'qwen3-235b-a22b-instruct-jul-2025',
  },
  stats: {
    passAt6: { name: 'pass@6', unit: '%', better: 'higher' },
    tasks: { name: 'Tasks evaluated', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [index, meta] = await Promise.all([
      fetchJson<IndexFile>(INDEX),
      fetchJson<Record<string, ModelMeta>>(META),
    ]);
    if (!index.models?.length) throw new Error('SWE-MERA index.json has no models');
    const rows: LeaderboardRow[] = [];
    for (const entry of index.models) {
      const resFile = entry.files?.results ?? 'results.jsonl';
      const txt = await fetchText(`${SITE}data/${encodeURIComponent(entry.name)}/${resFile}`);
      const lines = txt.split(/\r?\n/).filter((l) => l.trim());
      if (!lines.length) continue;
      let p1Sum = 0;
      let p6Sum = 0;
      let p6Count = 0;
      let latestDate: string | undefined;
      for (const l of lines) {
        const obj = JSON.parse(l) as { date?: string; 'pass@1'?: number; 'pass@6'?: number };
        if (typeof obj['pass@1'] === 'number') p1Sum += obj['pass@1'];
        if (typeof obj['pass@6'] === 'number') {
          p6Sum += obj['pass@6'];
          p6Count += 1;
        }
        const day = typeof obj.date === 'string' ? obj.date.slice(0, 10) : undefined;
        if (day && /^\d{4}-\d{2}-\d{2}$/.test(day) && (!latestDate || day > latestDate)) latestDate = day;
      }
      const info = meta[entry.name] ?? {};
      const model = cleanModelName(info.model || entry.name, entry.name);
      const metrics: Record<string, number> = { tasks: lines.length };
      if (p6Count > 0) metrics.passAt6 = Math.round((p6Sum / p6Count) * 10000) / 100;
      rows.push({
        model,
        score: Math.round((p1Sum / lines.length) * 10000) / 100,
        ...(info.skfold ? { harness: info.skfold } : {}),
        ...(latestDate ? { date: latestDate } : {}),
        metrics,
      });
    }
    return checked(rows, 12);
  },
};

export default board;
