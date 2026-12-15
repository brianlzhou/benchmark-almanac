import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/QingAnLiu/VISTA-Bench';
const FEED = 'https://raw.githubusercontent.com/QingAnLiu/VISTA-Bench/main/README.md';

export default {
  benchmark: 'vista-bench-visualized-text',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official Visualized-Text VISTA-Bench repository README (arXiv:2602.04802).',
  headline: 'Overall Visualized-Text (VT) accuracy (%) across multimodal perception, reasoning, knowledge, and unimodal knowledge tasks from the official VISTA-Bench README, with Text-input accuracy in stats.',
  parts: {
    mmPerception: 'Multimodal Perception (VT)',
    mmReasoning: 'Multimodal Reasoning (VT)',
    mmKnowledge: 'Multimodal Knowledge (VT)',
    uniKnowledge: 'Unimodal Knowledge (VT)',
  },
  stats: {
    overallText: { name: 'Overall Text-input accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseHtmlTables(md);
    const t = tables.find(
      (g) => g.length >= 20 && g.some((r) => /^Model$/i.test(r[0] ?? '') && /Overall/i.test(r.join(' '))) && g.some((r) => /^VT$/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('vista-bench-visualized-text: Modality Comparison HTML table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t) {
      if (r.length < 11) continue;
      const raw = cleanCell(r[0] ?? '');
      if (!raw || raw.startsWith('▼') || /^Model$|^VT$|^Modality/i.test(raw) || isRefRow(raw)) continue;
      const vt = firstNum(r[9]);
      if (vt === undefined) continue;
      const metrics: Record<string, number> = {};
      const mp = firstNum(r[1]); if (mp !== undefined) metrics.mmPerception = mp;
      const mr = firstNum(r[3]); if (mr !== undefined) metrics.mmReasoning = mr;
      const mk = firstNum(r[5]); if (mk !== undefined) metrics.mmKnowledge = mk;
      const uk = firstNum(r[7]); if (uk !== undefined) metrics.uniKnowledge = uk;
      const txt = firstNum(r[10]); if (txt !== undefined) metrics.overallText = txt;
      rows.push({ model: guardSnapshot(raw), score: vt, metrics });
    }
    if (rows.length < 20) throw new Error(`vista-bench-visualized-text: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
