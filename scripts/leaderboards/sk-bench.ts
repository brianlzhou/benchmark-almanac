// SK-Bench evaluates language models in Slovak across 30 native-first datasets and 6 skill themes.
// Reads the live FastAPI endpoint /api/leaderboard of slovak-nlp/sk-bench-leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/slovak-nlp/sk-bench-leaderboard';
const FEED = 'https://slovak-nlp-sk-bench-leaderboard.hf.space/api/leaderboard';

interface EvalVal {
  name?: string;
  value?: number | null;
}
type TokenCounts = Record<string, number | null>;
type ByShot<T> = Partial<Record<'zero' | 'few', T>>;

interface Entry {
  model: {
    name: string;
    display_name?: string;
    variant?: string;
    params?: number | null;
    is_open?: boolean | null;
    is_thinking?: boolean | null;
    url?: string | null;
  };
  evaluations: Record<string, EvalVal>;
  pricing?: {
    tokens?: (ByShot<TokenCounts> & { per_task?: ByShot<Record<string, TokenCounts>> }) | null;
  } | null;
}

const THEMES: [string, string, string][] = [
  ['theme_knowledge_reasoning', 'knowledgeReasoning', 'Knowledge and Reasoning'],
  ['theme_reading_qa', 'readingQa', 'Reading and QA'],
  ['theme_classification', 'classification', 'Classification'],
  ['theme_generation', 'generation', 'Generation'],
  ['theme_instruction', 'instruction', 'Instruction'],
  ['theme_grammar_morphology', 'grammarMorphology', 'Grammar and Morphology'],
];

// The publisher gives totals and language subtotals independently. They do not generally sum.
const SHOTS = [['zero', 'Zero-shot'], ['few', 'Few-shot']] as const;
const TOKEN_FIELDS = [
  ['total_input', 'InputTokens', 'total input'], ['total_output', 'OutputTokens', 'total output'],
  ['sk_input', 'SkInputTokens', 'Slovak input'], ['sk_output', 'SkOutputTokens', 'Slovak output'],
  ['en_input', 'EnInputTokens', 'English input'], ['en_output', 'EnOutputTokens', 'English output'],
] as const;

const summaryStats: NonNullable<Leaderboard['stats']> = {
  ...Object.fromEntries(SHOTS.flatMap(([shot, label]) => TOKEN_FIELDS.map(([, key, name]) => [
    shot + key, { name: label + ' ' + name + ' tokens', unit: 'tokens',
      note: 'SK-Bench publishes the totals and language counts separately for this shot setting.' },
  ]))),
  overallEn0: { name: 'Overall (English prompts, 0-shot)', unit: '%', better: 'higher' },
  overallSkFs: { name: 'Overall (Slovak prompts, few-shot)', unit: '%', better: 'higher' },
  overallEnFs: { name: 'Overall (English prompts, few-shot)', unit: '%', better: 'higher' },
};

const board: Leaderboard = {
  benchmark: 'sk-bench',
  url: SPACE,
  feed: FEED,
  terms: 'Public Slovak NLP Hugging Face Space API endpoint, accessible without authentication.',
  aliases: {
    'anthropic.claude-opus-4-6': 'claude-opus-4-6',
    'anthropic.claude-sonnet-4-6': 'claude-sonnet-4-6',
    'CohereLabs/c4ai-command-a-03-2025': 'cohere-command-a',
  },
  parts: Object.fromEntries(THEMES.map(([, key, name]) => [key, { name, group: 'Theme' }])),
  stats: summaryStats,
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Entry[]>(FEED);
    const rows: LeaderboardRow[] = [];
    const taskStats: NonNullable<Leaderboard['stats']> = {};
    for (const item of data) {
      const m = item.model;
      const overall = item.evaluations?.overall?.value;
      if (!m?.name || typeof overall !== 'number' || !Number.isFinite(overall)) continue;

      const metrics: Record<string, number> = {};
      for (const [evKey, mKey] of THEMES) {
        const v = item.evaluations?.[evKey]?.value;
        if (typeof v === 'number' && Number.isFinite(v)) metrics[mKey] = round(v, 2);
      }
      const addStat = (mKey: string, evKey: string) => {
        const v = item.evaluations?.[evKey]?.value;
        if (typeof v === 'number' && Number.isFinite(v)) metrics[mKey] = round(v, 2);
      };
      addStat('overallEn0', 'overall_en0');
      addStat('overallSkFs', 'overall_skfs');
      addStat('overallEnFs', 'overall_enfs');

      for (const [shot, shotLabel] of SHOTS) {
        const usage = item.pricing?.tokens?.[shot];
        // Unrun shot settings have an all-zero pricing record and no evaluation.
        if (!usage || !TOKEN_FIELDS.some(([field]) => (usage[field] ?? 0) > 0)) continue;
        for (const [field, key] of TOKEN_FIELDS) {
          const n = usage[field];
          if (typeof n === 'number' && Number.isSafeInteger(n) && n >= 0) metrics[shot + key] = n;
        }
        // Keep the exact task IDs under the shot and language that incurred the tokens.
        // A missing language is not a zero. These are totals on a task set, not per-question averages.
        for (const [task, counts] of Object.entries(item.pricing?.tokens?.per_task?.[shot] ?? {})) {
          if (!/^[a-z][a-z0-9_]*$/.test(task)) throw new Error('Unexpected SK-Bench token task ID');
          for (const [field, suffix, label] of TOKEN_FIELDS) {
            if (field.startsWith('total_')) continue;
            const n = counts[field];
            if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) continue;
            const key = shot + '_' + task + suffix;
            metrics[key] = n;
            taskStats[key] = { name: task + ' (' + shotLabel.toLowerCase() + ', ' + label + ' tokens)', unit: 'tokens' };
          }
        }
      }
      const setting = m.variant === 'thinking' || m.is_thinking ? 'thinking' : undefined;
      // SK-Bench uses exact Hugging Face repo IDs (with model card URLs) for open checkpoints such as deepseek-ai/DeepSeek-V4-Pro.
      const isPinnedHfRepo = Boolean(m.is_open && m.url?.startsWith('https://huggingface.co/'));
      rows.push({
        model: isPinnedHfRepo ? m.name.trim() : guardSnapshot(m.name),
        setting,
        score: round(overall, 2),
        open: typeof m.is_open === 'boolean' ? m.is_open : undefined,
        params: typeof m.params === 'number' && m.params > 0 ? round(m.params, 2) : undefined,
        link: m.url?.trim() || undefined,
        metrics,
      });
    }
    if (rows.length < 30) throw new Error(`SK-Bench row count too low: ${rows.length}`);
    this.stats = { ...summaryStats, ...taskStats };
    return rows;
  },
};

export default board;
