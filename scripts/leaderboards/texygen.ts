import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const REPO = 'https://github.com/geek-ai/Texygen';
const FEED = 'https://raw.githubusercontent.com/geek-ai/Texygen/master/README.md';

function parseMdTable(lines: string[], startIdx: number): string[][] {
  const out: string[][] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line.startsWith('|')) break;
    const cells = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.replace(/\u00a0/g, ' ').trim());
    if (cells.every((c) => /^[-:]+$/.test(c))) continue;
    out.push(cells);
  }
  return out;
}

export default {
  benchmark: 'texygen',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official Texygen repository README (Zhu et al., SIGIR 2018, arXiv:1802.01886).',
  headline: 'BLEU-4 generation quality score (higher is better) on COCO image captions from the official Texygen README, with BLEU-2, BLEU-3, BLEU-5, and Self-BLEU diversity scores in stats.',
  stats: {
    bleu2: { name: 'BLEU-2', unit: 'score', better: 'higher' },
    bleu3: { name: 'BLEU-3', unit: 'score', better: 'higher' },
    bleu5: { name: 'BLEU-5', unit: 'score', better: 'higher' },
    selfBleu2: { name: 'Self-BLEU-2', unit: 'score', better: 'lower' },
    selfBleu3: { name: 'Self-BLEU-3', unit: 'score', better: 'lower' },
    selfBleu4: { name: 'Self-BLEU-4', unit: 'score', better: 'lower' },
    selfBleu5: { name: 'Self-BLEU-5', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split(/\r?\n/);
    const tables: string[][][] = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim().startsWith('|') && (i === 0 || !lines[i - 1].trim().startsWith('|'))) {
        tables.push(parseMdTable(lines, i));
      }
    }
    const bleu = tables.find((t) => t.some((r) => /^BLEU4$/i.test(r[0] ?? '')));
    const sbleu = tables.find((t) => t.some((r) => /^S-BLEU4$/i.test(r[0] ?? '')));
    if (!bleu) throw new Error('texygen: BLEU table not found in README');
    const hdr = bleu[0];
    const rowOf = (tbl: string[][] | undefined, key: string) => tbl?.find((r) => r[0]?.toUpperCase() === key);
    const b2 = rowOf(bleu, 'BLEU2');
    const b3 = rowOf(bleu, 'BLEU3');
    const b4 = rowOf(bleu, 'BLEU4');
    const b5 = rowOf(bleu, 'BLEU5');
    const sb2 = rowOf(sbleu, 'S-BLEU2');
    const sb3 = rowOf(sbleu, 'S-BLEU3');
    const sb4 = rowOf(sbleu, 'S-BLEU4');
    const sb5 = rowOf(sbleu, 'S-BLEU5');
    if (!b4) throw new Error('texygen: BLEU4 row not found');
    const rows: LeaderboardRow[] = [];
    for (let c = 1; c < hdr.length; c++) {
      const model = (hdr[c] ?? '').trim();
      const score = num(b4[c]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const v2 = num(b2?.[c]); if (v2 !== undefined) metrics.bleu2 = v2;
      const v3 = num(b3?.[c]); if (v3 !== undefined) metrics.bleu3 = v3;
      const v5 = num(b5?.[c]); if (v5 !== undefined) metrics.bleu5 = v5;
      const sv2 = num(sb2?.[c]); if (sv2 !== undefined) metrics.selfBleu2 = sv2;
      const sv3 = num(sb3?.[c]); if (sv3 !== undefined) metrics.selfBleu3 = sv3;
      const sv4 = num(sb4?.[c]); if (sv4 !== undefined) metrics.selfBleu4 = sv4;
      const sv5 = num(sb5?.[c]); if (sv5 !== undefined) metrics.selfBleu5 = sv5;
      rows.push({ model, score, metrics });
    }
    if (rows.length !== 6) throw new Error(`texygen: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
