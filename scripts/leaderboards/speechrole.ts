// SpeechRole (arXiv:2508.02013, Table 2): spoken role-playing benchmark across eight evaluation
// dimensions (IA, CC, SF, SN, PC, EA, PeC, KC) on English, rescaled to 100 = reference (matching
// data/cards.json), with Chinese overall and SpeechRole-Agent OOD scores in stats.
// Per Section 5.1, Qwen3-8B, Llama-3.1-8B, and Mistral-7B are 3-stage cascaded pipelines
// (Whisper-large-v3-turbo + LLM + F5-TTS) and are emitted as multi-model blends.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2508.02013';
const pct100 = (v: number) => Math.round(v * 1000) / 10;

const CASCADED_LLMS: Record<string, string> = {
  'Qwen3-8B': 'Qwen3-8B',
  'Llama-3.1-8B': 'Llama-3.1-8B',
  'Mistral-7B': 'Mistral-7B (version unspecified)',
};

function normEntry(raw: string): { model: string; models?: string[] } {
  const s = raw.trim();
  if (/^GPT-4o Audio$/i.test(s)) return { model: 'GPT-4o Audio (snapshot unspecified)' };
  const llm = CASCADED_LLMS[s];
  if (llm) {
    return {
      model: `Whisper-large-v3-turbo + ${llm} + F5-TTS`,
      models: ['Whisper-large-v3-turbo', llm, 'F5-TTS'],
    };
  }
  return { model: s };
}

const PARTS: [string, string, number][] = [
  ['ia', 'Instruction Adherence (IA)', 1],
  ['cc', 'Conversational Coherence (CC)', 2],
  ['sf', 'Speech Fluency (SF)', 3],
  ['sn', 'Speech Naturalness (SN)', 4],
  ['pc', 'Prosody Consistency (PC)', 5],
  ['ea', 'Emotional Appropriateness (EA)', 6],
  ['pec', 'Personality Consistency (PeC)', 7],
  ['kc', 'Knowledge Consistency (KC)', 8],
];

const board: Leaderboard = {
  benchmark: 'speechrole',
  static: 'paper',
  url: 'https://arxiv.org/abs/2508.02013',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'English overall score across eight SpeechRole-Eval dimensions from Table 2 (100 = reference scale), with Chinese overall and OOD scores in stats.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  stats: {
    ...Object.fromEntries(PARTS.flatMap(([key, label]) => [
      ['zh_' + key, { name: 'Chinese ' + label, unit: 'score', better: 'higher' }],
      ['oodEn_' + key, { name: 'English OOD ' + label, unit: 'score', better: 'higher' }],
      ['oodZh_' + key, { name: 'Chinese OOD ' + label, unit: 'score', better: 'higher' }],
    ])),
    chineseOodOverall: { name: 'Chinese OOD overall score', unit: 'score', better: 'higher' },
    chineseOverall: { name: 'Chinese overall score', unit: 'score', better: 'higher' },
    oodOverall: { name: 'English OOD 20-role subset score', unit: 'score', better: 'higher' },
  },
  aliases: {
    'Qwen2.5-Omni': 'qwen2-5-omni-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 18 && t[0]?.length === 10 && t[0]?.[0] === 'Models' && t[0]?.[1] === 'IA' && t[0]?.[9] === 'Overall');
    if (!tbl) throw new Error('SpeechRole Table 2 not found');

    let section: 'en' | 'zh' | '' = '';
    const chineseDimensions = new Map<string, Record<string, number>>();
    const ood: Record<string, number> = {};
    const addDimensions = (target: Record<string, number>, prefix: string, cells: string[]) => {
      for (const [key, , i] of PARTS) {
        const value = num(cells[i]);
        if (value !== undefined) target[prefix + key] = pct100(value);
      }
    };
    const zhMap = new Map<string, number>();
    let oodEn: number | undefined;
    const enRows: LeaderboardRow[] = [];

    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (/English Evaluation/i.test(raw)) { section = 'en'; continue; }
      if (/Chinese Evaluation/i.test(raw)) { section = 'zh'; continue; }
      const overallRaw = num(r[9]);
      if (!raw || overallRaw === undefined) continue;
      const overall = pct100(overallRaw);
      if (/SpeechRole-Agent\s*\(OOD\)/i.test(raw)) {
        if (section === 'en') {
          oodEn = overall;
          addDimensions(ood, 'oodEn_', r);
        } else if (section === 'zh') {
          ood.chineseOodOverall = overall;
          addDimensions(ood, 'oodZh_', r);
        }
        continue;
      }
      const { model, models } = normEntry(raw);
      if (section === 'zh') {
        const dimensions: Record<string, number> = {};
        addDimensions(dimensions, 'zh_', r);
        chineseDimensions.set(model, dimensions);
        zhMap.set(model, overall);
        continue;
      }
      if (section !== 'en') continue;
      const metrics: Record<string, number> = {};
      for (const [k, , idx] of PARTS) {
        const v = num(r[idx]);
        if (v !== undefined) metrics[k] = pct100(v);
      }
      enRows.push({ model, ...(models ? { models } : {}), score: overall, metrics });
    }
    for (const row of enRows) {
      const zh = zhMap.get(row.model);
      if (zh !== undefined) row.metrics = { ...row.metrics, ...chineseDimensions.get(row.model), chineseOverall: zh };
      if (row.model === 'SpeechRole-Agent' && oodEn !== undefined) {
        row.metrics = { ...row.metrics, ...ood, oodOverall: oodEn };
      }
    }
    return checked(enRows, 8);
  },
};

export default board;
