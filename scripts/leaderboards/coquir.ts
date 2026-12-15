// The source reports no overall score. The headline is the plain mean of the 7 parts, computed by
// this importer. CoQuIR evaluates quality-aware code retrieval across seven datasets spanning four
// dimensions: correctness (CodeNet-B, Defects4J), efficiency (CodeNet-E, SQLR2), security
// (SafeCoder, CVEFixes), and maintainability (DepreAPI). Table 3 reports Pairwise Preference
// Accuracy (PPA, in percent, random baseline 50%) and Mean Rank Shift (MRS, in percent) for 23
// retrievers, and Table 4 maps abbreviations to full model names and parameter sizes. This
// importer averages PPA across all seven datasets as the headline, keeps each dataset's PPA in
// parts, and reports the mean MRS across all seven datasets as a stat.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.512.pdf';

const meta: Record<string, { model: string; setting?: string; params?: number }> = {
  BM25: { model: 'BM25' },
  Contriever: { model: 'facebook/contriever', params: 0.11 },
  'GTE-base': { model: 'Alibaba-NLP/gte-base-en-v1.5', params: 0.11 },
  'GTR-large': { model: 'sentence-transformers/gtr-t5-large', params: 0.77 },
  'E5-large': { model: 'intfloat/e5-large-v2', params: 0.335 },
  'Codesage-small': { model: 'codesage/codesage-small', params: 0.13 },
  'Codesage-base': { model: 'codesage/codesage-base', params: 0.256 },
  Coderankembed: { model: 'nomic-ai/CodeRankEmbed', params: 0.137 },
  'GTE-qw2-1.5b': { model: 'Alibaba-NLP/gte-Qwen2-1.5B-instruct', params: 1.5 },
  'E5-mistral-7b': { model: 'intfloat/e5-mistral-7b-instruct', params: 7 },
  'Repllama-3b': { model: 'RepLLaMA-3B', params: 3 },
  'Repllama-8b': { model: 'RepLLaMA-8B', params: 8 },
  'Instructor-base': { model: 'hkunlp/instructor-base', params: 0.11 },
  'Instructor-large': { model: 'hkunlp/instructor-large', params: 0.335 },
  'Instructor-xl': { model: 'hkunlp/instructor-xl', params: 1.5 },
  'Pmpretr-7b': { model: 'samaya-ai/promptriever-llama2-7b-v1', params: 7 },
  'Pmpretr-8b': { model: 'samaya-ai/promptriever-llama3.1-8b-v1', setting: 'Default', params: 8 },
  'Pmpretr-8b-instr': { model: 'samaya-ai/promptriever-llama3.1-8b-v1', setting: 'Quality instruction', params: 8 },
  'Pmpretr-mistral': { model: 'samaya-ai/promptriever-mistral-v0.1-7b-v1', params: 7 },
  'Emb-3-small': { model: 'text-embedding-3-small' },
  'Emb-3-large': { model: 'text-embedding-3-large' },
  'Voyage-code-2': { model: 'voyage-code-2' },
  'Voyage-code-3': { model: 'voyage-code-3' },
};

const board: Leaderboard = {
  benchmark: 'coquir',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.512/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.512/.',
  headline: 'The paper reports no overall score, so this is the plain mean of Pairwise Preference Accuracy (PPA) across the seven CoQuIR datasets.',
  parts: {
    codenetB: { name: 'CodeNet-B', group: 'Correctness', unit: '%' },
    defects4j: { name: 'Defects4J', group: 'Correctness', unit: '%' },
    codenetE: { name: 'CodeNet-E', group: 'Efficiency', unit: '%' },
    sqlr2: { name: 'SQLR2', group: 'Efficiency', unit: '%' },
    safecoder: { name: 'SafeCoder', group: 'Security', unit: '%' },
    cvefixes: { name: 'CVEFixes', group: 'Security', unit: '%' },
    depreapi: { name: 'DepreAPI', group: 'Maintainability', unit: '%' },
  },
  stats: {
    meanMrs: { name: 'Mean Rank Shift (average)', unit: '%', better: 'higher', note: 'Plain mean of Mean Rank Shift (MRS) across all seven datasets.' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 3: Quality-aware retrieval performance')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('CodeNet-B') || !block.includes('DepreAPI')) {
      throw new Error('CoQuIR Table 3 missing');
    }
    const keys = ['codenetB', 'defects4j', 'codenetE', 'sqlr2', 'safecoder', 'cvefixes', 'depreapi'] as const;
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^([A-Za-z][A-Za-z0-9.-]+)\s+((?:-?\d+(?:\.\d+)?\s+){13}-?\d+(?:\.\d+)?)$/);
      if (!m) continue;
      const raw = m[1];
      const info = meta[raw];
      if (!info) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      const ppas = keys.map((_, i) => nums[i * 2]);
      const mrss = keys.map((_, i) => nums[i * 2 + 1]);
      const score = Number((ppas.reduce((a, b) => a + b, 0) / ppas.length).toFixed(2));
      const meanMrs = Number((mrss.reduce((a, b) => a + b, 0) / mrss.length).toFixed(2));
      const metrics: Record<string, number> = { meanMrs };
      keys.forEach((k, i) => { metrics[k] = ppas[i]; });
      rows.push({
        model: info.model,
        ...(info.setting ? { setting: info.setting } : {}),
        ...(info.params ? { params: info.params } : {}),
        score,
        metrics,
      });
    }
    return checked(rows, 23);
  },
};

export default board;
