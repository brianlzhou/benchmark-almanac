import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.26955';

const MODEL_MAP: Record<string, string> = {
  'gemini-3.1-pro-preview': 'Gemini 3.1 Pro',
  'gemini-3-flash-preview': 'Gemini 3 Flash',
  'claude-haiku-4.5': 'Claude Haiku 4.5',
  'claude-opus-4.7': 'Claude Opus 4.7',
  'gpt-5.5': 'GPT-5.5',
  'gpt-5.4-mini': 'gpt-5.4-mini-2026-03-17',
  'gemma-4-31b-it': 'Gemma 4 31B',
  'gemma-4-e2b-it': 'Gemma 4 E2B',
  'gemma-4-e4b-it': 'Gemma 4 E4B',
};

const board: Leaderboard = {
  benchmark: 'juice-cultural-judge',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 4 and Table 9 span-level cultural error detection F1 (%, scaled from [0, 1]) across 1,050 cross-cultural query-response pairs, joined with Table 10 country-language F1 and Table 11 sentence classification metrics.',
  parts: {
    usEn: { name: 'US English', unit: '%', better: 'higher' },
    krKo: { name: 'Korea Native', unit: '%', better: 'higher' },
    krEn: { name: 'Korea English', unit: '%', better: 'higher' },
    idId: { name: 'Indonesia Native', unit: '%', better: 'higher' },
    idEn: { name: 'Indonesia English', unit: '%', better: 'higher' },
    bdBn: { name: 'Bangladesh Native', unit: '%', better: 'higher' },
    bdEn: { name: 'Bangladesh English', unit: '%', better: 'higher' },
  },
  stats: {
    precision: { name: 'Span Precision', unit: '%', better: 'higher' },
    recall: { name: 'Span Recall', unit: '%', better: 'higher' },
    sentAcc: { name: 'Sentence Accuracy', unit: '%', better: 'higher' },
    sentF1: { name: 'Sentence F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t4 = tables.find((t) => /^Table\s*4\b/i.test(t.caption.trim()));
    if (!t4) throw new Error('juice-cultural-judge: Table 4 not found');
    const t9 = tables.find((t) => /^Table\s*9\b/i.test(t.caption.trim()));
    const t10 = tables.find((t) => /^Table\s*10\b/i.test(t.caption.trim()));
    const t11 = tables.find((t) => /^Table\s*11\b/i.test(t.caption.trim()));

    const partsByModel = new Map<string, Record<string, number>>();
    if (t10) {
      const pkeys = ['usEn', 'krKo', 'krEn', 'idId', 'idEn', 'bdBn', 'bdEn'] as const;
      for (const r of t10.rows.slice(2)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        if (!key) continue;
        const rec: Record<string, number> = {};
        pkeys.forEach((pk, i) => {
          const v = firstNum(r[1 + i]);
          if (v !== undefined) rec[pk] = round(v * 100, 2);
        });
        if (Object.keys(rec).length) partsByModel.set(key, rec);
      }
    }

    const sentByModel = new Map<string, { sentAcc?: number; sentF1?: number }>();
    if (t11) {
      for (const r of t11.rows.slice(1)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        const acc = firstNum(r[1]);
        const f1 = firstNum(r[4]);
        if (key && (acc !== undefined || f1 !== undefined)) {
          sentByModel.set(key, {
            ...(acc !== undefined ? { sentAcc: round(acc * 100, 2) } : {}),
            ...(f1 !== undefined ? { sentF1: round(f1 * 100, 2) } : {}),
          });
        }
      }
    }

    const seen = new Set<string>();
    const out: LeaderboardRow[] = [];
    for (const tbl of [t4, ...(t9 ? [t9] : [])]) {
      for (const r of tbl.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const key = raw.toLowerCase();
        if (seen.has(key)) continue;
        const f1 = firstNum(r[3]);
        if (f1 === undefined) continue;
        seen.add(key);

        const model = MODEL_MAP[key] ?? raw;
        const metrics: Record<string, number> = { ...(partsByModel.get(key) ?? {}) };
        const prec = firstNum(r[1]);
        const rec = firstNum(r[2]);
        const sent = sentByModel.get(key);
        if (prec !== undefined) metrics.precision = round(prec * 100, 2);
        if (rec !== undefined) metrics.recall = round(rec * 100, 2);
        if (sent?.sentAcc !== undefined) metrics.sentAcc = sent.sentAcc;
        if (sent?.sentF1 !== undefined) metrics.sentF1 = sent.sentF1;

        out.push({
          model,
          score: round(f1 * 100, 2),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }
    return out;
  },
};

export default board;
