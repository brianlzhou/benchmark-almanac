// ResearchQA evaluates scholarly question answering across 75 research fields and 7 academic domains.
// Reads Table 3 (18 LLM systems on the full test set) from the official UPenn paper on arXiv, using the exact
// model checkpoints pinned in Table 12.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://arxiv.org/abs/2509.00496';
const FEED = 'https://arxiv.org/pdf/2509.00496';

// Table 12 pins the exact model checkpoints used for every system in Table 3.
const MODEL_MAP: Record<string, string> = {
  'llama-3.3-70b': 'Llama 3.3 70B Instruct',
  'claude-4-sonnet': 'claude-sonnet-4-20250514',
  'claude-4-sonnet+ws': 'claude-sonnet-4-20250514',
  'gpt-4.1': 'gpt-4.1',
  'qwen-3-32b': 'Qwen3-32B',
  'gemini-2.5-pro': 'gemini-2.5-pro-preview-06-05',
  'gemini-2.5-pro+grounding': 'gemini-2.5-pro-preview-06-05',
  'openscholar-8b': 'OpenScholar-8B',
  'openscholar-8b+feedback': 'OpenScholar-8B (feedback)',
  sonar: 'Perplexity Sonar',
  'sonar-reasoning': 'Perplexity Sonar-Reasoning (R1-1776)',
  'gpt-4o-search-preview': 'gpt-4o-search-preview',
  'o4-mini-deep-research': 'o4-mini-deep-research',
  'sonar-deep-research': 'Perplexity Sonar Deep Research',
};

const DOMAINS: [string, string][] = [
  ['health', 'Health Sciences and Medicine'],
  ['life', 'Life and Earth Sciences'],
  ['engineering', 'Engineering and CS'],
  ['physical', 'Physical Sciences'],
  ['social', 'Social Sciences'],
  ['humanities', 'Humanities'],
  ['economics', 'Economics'],
];

const board: Leaderboard = {
  benchmark: 'researchqa',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'The authors publish ResearchQA publicly on arXiv at https://arxiv.org/abs/2509.00496.',
  aliases: {
    'gemini-2.5-pro-preview-06-05': 'gemini-2-5-pro-jun-2025',
    'Perplexity Sonar': 'sonar',
  },
  parts: Object.fromEntries(DOMAINS.map(([k, name]) => [k, { name, group: 'Domain' }])),
  stats: {
    elo: { name: 'Tournament Elo', unit: 'elo', better: 'higher' },
    avgLength: { name: 'Average answer length (words)', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const captionIdx = text.indexOf('Table 3: Performances of LLM systems');
    if (captionIdx < 0) throw new Error('Missing ResearchQA Table 3 caption');
    const startIdx = text.lastIndexOf('Parametric', captionIdx);
    if (startIdx < 0) throw new Error('Missing ResearchQA Table 3 body');
    const section = text.slice(startIdx, captionIdx);

    const rows: LeaderboardRow[] = [];
    let group = '';
    for (const rawLine of section.split('\n')) {
      const line = rawLine.trim();
      if (!line) continue;
      if (/^Parametric$/i.test(line)) {
        group = 'Parametric';
        continue;
      }
      if (/^Retrieval \(Naive\)$/i.test(line)) {
        group = 'Naive retrieval';
        continue;
      }
      if (/^Retrieval \(Production\)$/i.test(line)) {
        group = 'Production retrieval';
        continue;
      }
      if (/^Deep Research$/i.test(line)) {
        group = 'Deep research';
        continue;
      }

      const m = line.match(
        /^([A-Za-z0-9.+_-]+?)(?:i{1,3}|iv|v|†)?\s+(\d+\.\d+)\s*±\s*(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+)\s*±\s*(\d+)\s+(\d+\.\d+)$/,
      );
      if (!m) continue;
      const rawKey = m[1].replace(/(?:iii|ii|iv|i|v|†)$/i, (s) =>
        MODEL_MAP[m[1]] ? s : '',
      );
      const modelKey = MODEL_MAP[m[1]] ? m[1] : rawKey;
      const model = MODEL_MAP[modelKey];
      if (!model) throw new Error(`Unexpected ResearchQA Table 3 model: ${m[1]}`);

      const score = Number(m[2]);
      const stderr = Number(m[3]);
      const domainScores = m.slice(4, 11).map(Number);
      const elo = Number(m[11]);
      const eloStd = Number(m[12]);
      const avgLength = Number(m[13]);
      if (!Number.isFinite(score) || domainScores.some((v) => !Number.isFinite(v))) {
        throw new Error(`Invalid ResearchQA scores for ${m[1]}`);
      }
      const metrics: Record<string, number> = { stderr, elo, eloStd, avgLength };
      DOMAINS.forEach(([k], i) => {
        metrics[k] = domainScores[i];
      });
      const setting =
        modelKey === 'o4-mini-deep-research'
          ? 'Deep research, 20% battle sample'
          : modelKey.endsWith('+ws')
            ? `${group}, web search`
            : modelKey.endsWith('+grounding')
              ? `${group}, Google grounding`
              : group || undefined;

      rows.push({ model, score, setting, metrics });
    }
    return checked(rows, 18);
  },
};

export default board;
