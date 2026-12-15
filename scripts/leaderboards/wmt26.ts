// The source reports no overall score. The headline is the plain mean of the 23 language-pair parts, computed by this importer.
// WMT26 General Machine Translation Task evaluates translation quality using human contrastive ESA judgments.
// Figure 3 (Section 6.1) reports human cESA scores across 23 evaluated directions and average rank.
// All 14 organizer-evaluated pretrained models from Table 7 with complete coverage across all 23 directions are imported.
// Two incomplete organizer models (GoogleTranslate missing 1 direction, Tiny Aya Global missing 4 directions),
// shared-task teams, Human references, and PseudoRef are omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.wmt-main.48.pdf';

const LPS = [
  ['en_ja', 'English to Japanese'],
  ['en_arz', 'English to Egyptian Arabic'],
  ['cs_vi', 'Czech to Vietnamese'],
  ['cs_uk', 'Czech to Ukrainian'],
  ['en_id', 'English to Indonesian'],
  ['cs_de', 'Czech to German'],
  ['en_uk', 'English to Ukrainian'],
  ['en_zh_hans', 'English to Chinese (Simplified)'],
  ['en_ru', 'English to Russian'],
  ['zh_ja', 'Chinese (Simplified) to Japanese'],
  ['en_ko', 'English to Korean'],
  ['en_th', 'English to Thai'],
  ['en_cs', 'English to Czech'],
  ['en_de', 'English to German'],
  ['en_zh_hant', 'English to Chinese (Traditional)'],
  ['en_kk', 'English to Kazakh'],
  ['en_et', 'English to Estonian'],
  ['en_is', 'English to Icelandic'],
  ['en_hy', 'English to Armenian'],
  ['en_be', 'English to Belarusian'],
  ['en_sme', 'English to Northern Sami'],
  ['en_lij', 'English to Ligurian'],
  ['en_lld', 'English to Ladin'],
] as const;

const ORGANIZER_MODELS: Record<string, { model: string; params?: number }> = {
  'Gemini 3.1 Pro': { model: 'Gemini 3.1 Pro' },
  'GPT 5.5': { model: 'GPT-5.5' },
  'DeepSeek V4 Pro': { model: 'DeepSeek-V4-Pro', params: 1600 },
  'Gemma 4 - 31B': { model: 'Gemma 4 31B', params: 31 },
  'Command A+': { model: 'Command A+', params: 218 },
  'Mistral Medium 3.5': { model: 'Mistral Medium 3.5', params: 128 },
  'GPT OSS 120B': { model: 'GPT-OSS-120B', params: 120 },
  'Qwen 3.6 - 27b': { model: 'Qwen3.6-27B', params: 27 },
  'Gemma 4 - 4B': { model: 'Gemma 4 4B', params: 4 },
  'GPT OSS 20B': { model: 'GPT-OSS-20B', params: 20 },
  'Tower+ 9B': { model: 'Tower+ 9B', params: 9 },
  'Ministral 3 - 14B': { model: 'Ministral 3 14B', params: 14 },
  'Qwen 3.5 - 9b': { model: 'Qwen3.5-9B', params: 9 },
  'GLM 4 - 9B': { model: 'GLM-4-9B', params: 9 },
};

const board: Leaderboard = {
  benchmark: 'wmt26',
  static: 'paper',
  url: 'https://aclanthology.org/2026.wmt-main.48/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.wmt-main.48/.',
  headline: 'The paper reports no overall score, so this is the plain mean of human cESA scores across the 23 directions in Figure 3.',
  aliases: {
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'GPT-5.5': 'gpt-5-5',
    'DeepSeek-V4-Pro': 'deepseek-v4-pro',
    'Gemma 4 31B': 'gemma-4-31b-it',
    'Command A+': 'command-a-plus',
    'Mistral Medium 3.5': 'mistral-medium-3-5',
    'GPT-OSS-120B': 'gpt-oss-120b',
    'Qwen3.6-27B': 'qwen3-6-27b',
    'GPT-OSS-20B': 'gpt-oss-20b',
    'Ministral 3 14B': 'ministral-3-14b',
    'Qwen3.5-9B': 'qwen3-5-9b',
    'GLM-4-9B': 'glm-4-9b',
  },
  parts: Object.fromEntries(LPS.map(([k, name]) => [k, { name, unit: 'score', better: 'higher' }])),
  stats: {
    avg_rank: { name: 'Average rank across directions', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('6.1 Overall Ranking of Systems')[1]?.split('Figure 3: Averaged cursory look')[0];
    if (!section || !section.includes('Gemini 3.1 Pro') || !section.includes('GLM 4 - 9B')) {
      throw new Error('Missing Figure 3 overall ranking matrix in WMT26 paper');
    }

    const rows: LeaderboardRow[] = [];
    const namePat = Object.keys(ORGANIZER_MODELS)
      .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('|');
    const rowRe = new RegExp(`^\\s*(${namePat})\\s+(\\d+\\.\\d+)\\s+((?:\\d+\\.\\d+\\s+){22}\\d+\\.\\d+)\\s*$`);

    for (const line of section.split('\n')) {
      const m = line.match(rowRe);
      if (!m) continue;
      const info = ORGANIZER_MODELS[m[1]];
      const avgRank = Number(m[2]);
      const vals = m[3].trim().split(/\s+/).map(Number);
      if (vals.length !== 23) continue;
      const metrics: Record<string, number> = { avg_rank: avgRank };
      LPS.forEach(([k], i) => { metrics[k] = vals[i]; });
      const score = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
      rows.push({
        model: info.model,
        ...(info.params ? { params: info.params } : {}),
        score,
        metrics,
      });
    }

    return checked(rows, 14);
  },
};

export default board;
