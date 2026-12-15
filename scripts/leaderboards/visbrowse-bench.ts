import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.16289';

function leadNum(cell: string): number | undefined {
  const s = cleanText(cell).split('(')[0]?.trim() || '';
  return num(s);
}

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'Gemini-3.0-Pro') return 'Gemini 3 Pro';
  if (s === 'Gemini-3.0-Flash') return 'Gemini 3 Flash';
  if (s === 'Gemini-2.5-Pro') return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (s === 'Gemini-2.5-Flash') return 'Gemini 2.5 Flash (snapshot unspecified)';
  if (s === 'Claude-4.6-Opus') return 'Claude Opus 4.6';
  if (s === 'Claude-4.6-Sonnet') return 'Claude Sonnet 4.6';
  // Section 4 explicitly identifies the open-source model as Qwen3-VL-235B-A22B-Instruct
  if (s === 'Qwen3-VL-235B-A22B') return 'Qwen3-VL-235B-A22B-Instruct';
  return guardSnapshot(s);
}

function normMethod(raw: string): string | undefined {
  const s = cleanText(raw);
  if (/^Direct Answer$/i.test(s)) return 'direct';
  if (/^\+\s*TS$/i.test(s)) return 'text-search';
  if (/^\+\s*IS$/i.test(s)) return 'image-search';
  return undefined;
}

const board: Leaderboard = {
  benchmark: 'visbrowse-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main evaluation accuracy across seven domains under Direct Answer, text search (+TS), and interleaved image search (+IS), plus average browsing turns (Tables 2 and 3) in VisBrowse-Bench (arXiv:2603.16289, CC BY 4.0).',
  headline: 'Overall accuracy (%) across 169 expert-verified multimodal web browsing questions spanning seven domains under Direct Answer, +TS, and +IS workflows.',
  parts: {
    media: { name: 'Media', unit: '%', better: 'higher', note: 'Accuracy (%) on Media queries (Table 2).' },
    life: { name: 'Life', unit: '%', better: 'higher', note: 'Accuracy (%) on Life queries (Table 2).' },
    art: { name: 'Art', unit: '%', better: 'higher', note: 'Accuracy (%) on Art queries (Table 2).' },
    geography: { name: 'Geography', unit: '%', better: 'higher', note: 'Accuracy (%) on Geography queries (Table 2).' },
    technology: { name: 'Technology', unit: '%', better: 'higher', note: 'Accuracy (%) on Technology queries (Table 2).' },
    sport: { name: 'Sport', unit: '%', better: 'higher', note: 'Accuracy (%) on Sport queries (Table 2).' },
    finance: { name: 'Finance', unit: '%', better: 'higher', note: 'Accuracy (%) on Finance queries (Table 2).' },
  },
  stats: {
    avgTurns: { name: 'Average Turns', unit: 'count', better: 'lower', note: 'Average multi-turn browsing turns per question under the full +IS workflow (Table 3).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Main results of the VisBrowse-Bench/i);
    const t3 = findTable(html, /Table\s+3\s*:.*Statistic of tool usage for MLLMs/i);

    const turnsMap = new Map<string, number>();
    for (const r of t3.rows) {
      if (r.length < 2) continue;
      const raw = cleanText(r[0] || '');
      if (!raw || /^(Model|Closed-source|Open-source)/i.test(raw)) continue;
      const turns = num(r[1]);
      if (turns != null) turnsMap.set(normModel(raw), turns);
    }

    const entries: LeaderboardRow[] = [];
    const catKeys = ['media', 'life', 'art', 'geography', 'technology', 'sport', 'finance'];
    for (const r of t2.rows) {
      if (r.length < 10) continue;
      const raw = cleanText(r[0] || '');
      if (!raw || /^(Model|Closed-source|Open-source|Deep Research)/i.test(raw)) continue;
      const setting = normMethod(r[1] || '');
      const overall = leadNum(r[2] || '');
      if (!setting || overall == null) continue;
      const model = normModel(raw);
      const metrics: Record<string, number> = {};
      for (let i = 0; i < catKeys.length; i++) {
        const v = num(r[3 + i]);
        if (v != null) metrics[catKeys[i]] = v;
      }
      if (setting === 'image-search') {
        const turns = turnsMap.get(model);
        if (turns != null) metrics.avgTurns = turns;
      }
      entries.push({ model, setting, score: overall, metrics });
    }
    return entries;
  },
};

export default board;
