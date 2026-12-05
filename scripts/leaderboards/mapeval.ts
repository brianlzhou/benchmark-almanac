// MapEval (arXiv:2501.00316, ICML 2025 Spotlight): map-based geospatial reasoning across 700 questions
// in Textual, API and Visual modalities. Reads Tables 3, 4 and 5 (LaTeXML span-tabular figures) from arXiv HTML.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';

const FEED = 'https://arxiv.org/html/2501.00316';

function parseSpanTabular(figHtml: string): string[][] {
  const rows: string[][] = [];
  const trStarts = [...figHtml.matchAll(/<span\b[^>]*class="[^"]*\bltx_tr\b[^"]*"[^>]*>/gi)].map((m) => m.index!);
  for (let i = 0; i < trStarts.length; i++) {
    const chunk = figHtml.slice(trStarts[i], trStarts[i + 1] ?? figHtml.length);
    const tdStarts = [...chunk.matchAll(/<span\b[^>]*class="[^"]*\bltx_td\b[^"]*"[^>]*>/gi)];
    const cells: string[] = [];
    for (let j = 0; j < tdStarts.length; j++) {
      const s = tdStarts[j].index! + tdStarts[j][0].length;
      const e = tdStarts[j + 1]?.index ?? chunk.length;
      const raw = chunk
        .slice(s, e)
        .replace(/<figcaption[\s\S]*$/i, '')
        .replace(/<math\b[^>]*alttext="([^"]*)"[^>]*>[\s\S]*?<\/math>/gi, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      const cs = Number(tdStarts[j][0].match(/ltx_colspan_(\d+)/)?.[1] ?? 1);
      cells.push(raw);
      for (let k = 1; k < cs; k++) cells.push('');
    }
    if (cells.length) rows.push(cells);
  }
  return rows;
}

function cleanModel(raw: string): string {
  return raw
    .replace(/\s*\([^)]*\d{4}[a-z]?\s*\)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function num(s: string | undefined): number | undefined {
  const m = s?.trim().match(/^-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : undefined;
}

function normKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

const board: Leaderboard = {
  benchmark: 'mapeval',
  static: 'paper',
  url: 'https://arxiv.org/abs/2501.00316',
  feed: `${FEED} (Tables 3, 4 and 5)`,
  terms: PAPER_TERMS,
  headline: 'MapEval-Textual overall accuracy (%) across 300 geospatial questions (Table 3). MapEval-API (Table 4) and MapEval-Visual (Table 5) scores are stored as parts when reported for the same model.',
  notModels: /^Human$/i,
  aliases: {
    'Claude-3.5-Sonnet': 'claude-3-5-sonnet',
    'Gemini-1.5-Pro': 'gemini-1-5-pro-may-2024',
    'GPT-4o': 'gpt-4o-may-2024',
    'GPT-4-Turbo': 'gpt-4-turbo-apr-2024',
    'Gemini-1.5-Flash': 'gemini-1-5-flash-may-2024',
    'GPT-4o-mini': 'gpt-4o-mini',
    'GPT-3.5-Turbo': 'gpt-3-5-turbo-jan-2024',
    'Llama-3.1-70B': 'llama-3-1-70b',
    'Llama-3.2-90B': 'llama-3-2-90b',
    'Qwen2.5-72B': 'qwen2-5-72b',
    'Qwen2.5-14B': 'qwen2-5-14b',
    'Gemma-2.0-27B': 'gemma-2-27b',
    'Gemma-2.0-9B': 'gemma-2-9b',
    'Llama-3.1-8B': 'llama-3-1-8b',
    'Qwen2.5-7B': 'qwen2-5-7b',
    'Mistral-Nemo': 'mistral-nemo',
    'Mixtral-8x7B': 'mixtral-8x7b-instruct-v0-1',
    'Phi-3.5-mini': 'phi-3-5-mini',
    'Llama-3.2-3B': 'llama-3-2-3b',
  },
  parts: {
    placeInfo: { name: 'Place Info (Textual)', group: 'MapEval-Textual', unit: '%', better: 'higher' },
    nearby: { name: 'Nearby (Textual)', group: 'MapEval-Textual', unit: '%', better: 'higher' },
    routing: { name: 'Routing (Textual)', group: 'MapEval-Textual', unit: '%', better: 'higher' },
    trip: { name: 'Trip (Textual)', group: 'MapEval-Textual', unit: '%', better: 'higher' },
    unanswerable: { name: 'Unanswerable (Textual)', group: 'MapEval-Textual', unit: '%', better: 'higher' },
    mapEvalApi: { name: 'MapEval-API (300 tasks)', group: 'Other Modalities', unit: '%', better: 'higher' },
    mapEvalVisual: { name: 'MapEval-Visual (400 tasks)', group: 'Other Modalities', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const capOf = (f: string) => (f.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1] ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const findFig = (re: RegExp) => figs.find((f) => re.test(capOf(f)));

    const texFig = findFig(/Table\s+3\s*:\s*MapEval-Textual\s+performances/i);
    const apiFig = findFig(/Table\s+4\s*:\s*MapEval-API\s+evaluation performance/i);
    const visFig = findFig(/Table\s+5\s*:\s*MapEval-Visual\s+evaluation performance/i);
    if (!texFig) throw new Error('MapEval Table 3 (MapEval-Textual) not found');

    const apiScores = new Map<string, number>();
    if (apiFig) {
      for (const r of parseSpanTabular(apiFig)) {
        const m = cleanModel(r[0] ?? '');
        const v = num(r[1]);
        if (m && v !== undefined && !/^Model|^Human/i.test(m)) apiScores.set(normKey(m), v);
      }
    }

    const visScores = new Map<string, number>();
    if (visFig) {
      for (const r of parseSpanTabular(visFig)) {
        const m = cleanModel(r[0] ?? '');
        const v = num(r[1]);
        if (m && v !== undefined && !/^Model|^Human/i.test(m)) visScores.set(normKey(m), v);
      }
    }

    const rows: LeaderboardRow[] = [];
    let isOpen: boolean | undefined;
    for (const r of parseSpanTabular(texFig)) {
      const raw = r[0] ?? '';
      if (/Close-Source/i.test(raw)) {
        isOpen = false;
        continue;
      }
      if (/Open-Source/i.test(raw)) {
        isOpen = true;
        continue;
      }
      if (/Human Performance/i.test(raw)) {
        isOpen = undefined;
        continue;
      }
      const model = cleanModel(raw);
      const overall = num(r[1]);
      if (!model || overall === undefined || /^Model$/i.test(model)) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, string | undefined][] = [
        ['placeInfo', r[2]],
        ['nearby', r[3]],
        ['routing', r[4]],
        ['trip', r[5]],
        ['unanswerable', r[6]],
      ];
      for (const [k, cell] of cols) {
        const v = num(cell);
        if (v !== undefined) metrics[k] = v;
      }
      const nk = normKey(model);
      if (apiScores.has(nk)) metrics.mapEvalApi = apiScores.get(nk)!;
      if (visScores.has(nk)) metrics.mapEvalVisual = visScores.get(nk)!;

      rows.push({
        model,
        ...(isOpen !== undefined ? { open: isOpen } : {}),
        score: overall,
        metrics,
      });
    }
    if (rows.length < 19) throw new Error(`MapEval parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
