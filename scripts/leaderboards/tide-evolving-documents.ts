import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/icsetepa44/TIDE';
const FEED = 'https://raw.githubusercontent.com/icsetepa44/TIDE/main/README.md';

export default {
  benchmark: 'tide-evolving-documents',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official TIDE repository README (arXiv:2608.08512).',
  headline: 'ICL (gold-context) macro-averaged strict accuracy (%) on TIDE evolving legal documents from the official TIDE README, with Parametric and RAG accuracy in stats.',
  stats: {
    detection: { name: 'Parametric detection on perturbed items', unit: '%', better: 'higher' },
    identification: { name: 'Parametric identification on perturbed items', unit: '%', better: 'higher' },
    additionalCredit: { name: 'Additional rubric credit on flagged items', unit: 'score' },
    parametric: { name: 'Parametric accuracy', unit: '%', better: 'higher' },
    rag: { name: 'RAG accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 8 && /^Model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /Parametric/i.test(cleanCell(g[0]?.[3] ?? '')) && /ICL/i.test(cleanCell(g[0]?.[5] ?? '')),
    );
    if (!t) throw new Error('tide-evolving-documents: Leaderboard table not found');
    const perturbed = tables.find(g => cleanCell(g[0][1] ?? '') === 'Det. (Param.)' && cleanCell(g[0][2] ?? '') === 'Ident. (Param.)');
    const results = new Map<string, Record<string, number>>();
    for (const r of perturbed?.slice(1) ?? []) {
      const model = cleanCell(r[0]);
      if (!model || model === 'Mean') continue;
      const detection = firstNum(r[1]);
      const identification = firstNum(r[2].split('<sub>')[0]);
      const credit = r[2].match(/<sub>\+([\d.]+)<\/sub>/);
      if (results.has(model)) throw new Error('Duplicate TIDE perturbed result');
      results.set(model, {
        ...(detection !== undefined ? { detection } : {}),
        ...(identification !== undefined ? { identification } : {}),
        ...(credit ? { additionalCredit: Number(credit[1]) } : {}),
      });
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[1] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[5]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = { ...results.get(cleanCell(r[1])) };
      const p = firstNum(r[3]); if (p !== undefined) metrics.parametric = p;
      const rag = firstNum(r[4]); if (rag !== undefined) metrics.rag = rag;
      rows.push({ model, score, metrics });
    }
    if (rows.length !== 9) throw new Error(`tide-evolving-documents: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
