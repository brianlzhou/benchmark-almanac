// TextClass Benchmark: continuous multilingual social science text classification Elo leaderboard.
// Reads the static HTML table on textclass-benchmark.com/meta-elo (112 models, Meta-Elo and Weighted F1).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://textclass-benchmark.com/meta-elo';

function normalizeModel(raw: string): { model: string; params?: number; setting?: string } {
  const clean = raw.replace(/\+$/, '').trim();
  // Extract parameter count annotations like "(70B-L)" or "(671B)"
  const paramMatch = clean.match(/\s*\((\d+(?:\.\d+)?)(B|M)(?:-L)?\)$/i);
  let params: number | undefined;
  let base = clean;
  if (paramMatch) {
    const val = Number(paramMatch[1]);
    params = paramMatch[2].toUpperCase() === 'B' ? val : val / 1000;
    const stripped = clean.slice(0, paramMatch.index).trim();
    // For multi-snapshot frontier models like DeepSeek-V3 (671B) and DeepSeek-R1 (671B), guard as undated
    if (/^(?:DeepSeek-V3|DeepSeek-R1|Kimi K2)$/i.test(stripped)) {
      return { model: guardFrontierSnapshot(stripped), params };
    }
    base = `${stripped} ${paramMatch[1]}${paramMatch[2].toUpperCase()}`;
  }

  // Convert parenthesized ISO dates like "GPT-4o (2024-05-13)" into dashed checkpoints
  const isoDate = base.match(/^(.+?)\s*\((20\d\d-\d\d-\d\d)\)$/);
  if (isoDate) return { model: `${isoDate[1].trim()}-${isoDate[2]}`, params };

  // Convert compact 8-digit dates like "Claude 3.7 Sonnet (20250219)"
  const compactDate = base.match(/^(.+?)\s*\((20\d\d)(\d\d)(\d\d)\)$/);
  if (compactDate) return { model: `${compactDate[1].trim()}-${compactDate[2]}-${compactDate[3]}-${compactDate[4]}`, params };

  // Keep explicit snapshot codes like "(2411)", "(0613)", "(1212)", "(03-25)", "(02-05)", "(001)"
  const hasPinned = /\((?:\d{4}|\d\d-\d\d|00[12])\)$/.test(base);
  if (base === 'Gemini 2.0 Flash-Lite (02-05)') return { model: 'Gemini 2.0 Flash-Lite (02-05)', setting: 'preview', params };
  if (/^Mistral 7B$/i.test(base)) return { model: 'Mistral 7B (version unspecified)', params };

  return { model: guardFrontierSnapshot(base, hasPinned), params };
}

const board: Leaderboard = {
  benchmark: 'textclass-benchmark',
  url: PAGE,
  feed: PAGE,
  terms: 'Published publicly under CC-BY-4.0 by the TextClass Benchmark authors with no robots.txt restrictions.',
  aliases: {
    'GPT-4o-2024-05-13': 'gpt-4o-may-2024',
    'GPT-4o-2024-08-06': 'gpt-4o-aug-2024',
    'GPT-4o-2024-11-20': 'gpt-4o-nov-2024',
    'GPT-4o mini-2024-07-18': 'gpt-4o-mini',
    'GPT-4 Turbo-2024-04-09': 'gpt-4-turbo-apr-2024',
    'GPT-4 (0613)': 'gpt-4-jun-2023',
    'o1-2024-12-17': 'o1',
    'GPT-4.5-preview-2025-02-27': 'gpt-4-5',
    'Grok 2 (1212)': 'grok-2-dec-2024',
    'Mistral Large (2411)': 'mistral-large-2-nov-2024',
    'Mistral Large (2407)': 'mistral-large-2-jul-2024',
    'Pixtral Large (2411)': 'pixtral-large',
    'Pixtral-12B (2409)': 'pixtral-12b',
    'Gemini 2.5 Pro (03-25)': 'gemini-2-5-pro-mar-2025',
    'Gemini 2.0 Flash-Lite (02-05)': 'gemini-2-0-flash-lite',
    'Gemini 2.0 Flash-Lite (001)': 'gemini-2-0-flash-lite',
    'Gemini 2.0 Flash (001)': 'gemini-2-0-flash-feb-2025',
    'Claude 3.7 Sonnet-2025-02-19': 'claude-3-7-sonnet',
    'Claude 3.5 Sonnet-2024-10-22': 'claude-3-5-sonnet-october-2024',
    'Claude 3.5 Sonnet-2024-06-20': 'claude-3-5-sonnet',
    'Open Mixtral 8x22B': 'mixtral-8x22b',
    'Phi-4 14B': 'phi-4',
    'Phi-4-mini 3.8B': 'phi-4-mini',
    'Llama 4 Scout 107B': 'llama-4-scout',
    'Llama 4 Maverick 400B': 'llama-4-maverick',
    'OLMo 2 13B': 'olmo-2-1124-13b-instruct',
    'OLMo 2 7B': 'olmo-2-1124-7b-instruct',
  },
  stats: {
    weightedF1: { name: 'Weighted F1', unit: 'score', better: 'higher', note: 'Weighted F1 classification score across evaluated cycles.' },
    cycles: { name: 'Cycles', unit: 'count', note: 'Number of benchmark cycles completed.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const table = tables(html).find((t) => t[0]?.some((c) => /meta-elo/i.test(c.text)));
    if (!table) throw new Error('TextClass Benchmark Meta-Elo table missing');
    const head = table[0].map((c) => c.text.toLowerCase());
    const mCol = head.findIndex((h) => h === 'model');
    const cCol = head.findIndex((h) => h.includes('cycle'));
    const fCol = head.findIndex((h) => h.includes('f1'));
    const eCol = head.findIndex((h) => h.includes('meta-elo'));
    if (mCol < 0 || eCol < 0) throw new Error('TextClass Benchmark columns missing');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const rawModel = r[mCol]?.text.trim();
      const score = num(r[eCol]?.text);
      if (!rawModel || score === undefined) continue;
      const { model, params, setting } = normalizeModel(rawModel);
      const metrics: Record<string, number> = {};
      const f1 = fCol >= 0 ? num(r[fCol]?.text) : undefined;
      const cycles = cCol >= 0 ? num(r[cCol]?.text) : undefined;
      if (f1 !== undefined) metrics.weightedF1 = f1;
      if (cycles !== undefined) metrics.cycles = cycles;

      rows.push({
        model,
        score,
        setting,
        params,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 50, 'TextClass Benchmark');
  },
};

export default board;
