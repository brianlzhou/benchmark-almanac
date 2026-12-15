// PPTEval / PPTAgent (arXiv:2501.03936, ISCAS, EMNLP 2025): document-to-presentation evaluation on
// 50 documents across 5 domains (50 reference presentations). Table 3 compares three systems
// (DocPres, KCTV and PPTAgent) using exact snapshots reported in Section 4.2: GPT-4o-2024-08-06,
// Qwen2.5-72B-Instruct and Qwen2-VL-72B-Instruct. PPTEval scores Content, Design and Coherence on 1 to 5.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2501.03936';

function mapBackbone(raw: string): string | null {
  const s = raw.replace(/\s+/g, '');
  if (s === '–' || s === '-' || s === '—') return null;
  if (s.startsWith('GPT-4o')) return 'GPT-4o-2024-08-06';
  if (s.startsWith('Qwen2.5')) return 'Qwen2.5-72B-Instruct';
  if (s.startsWith('Qwen2-VL')) return 'Qwen2-VL-72B-Instruct';
  throw new Error(`PPTEval unexpected backbone cell: ${raw}`);
}

function optNum(raw: string): number | undefined {
  const s = raw.trim();
  if (s === '–' || s === '-' || s === '—') return undefined;
  return numberCell(s);
}

const board: Leaderboard = {
  benchmark: 'ppteval-pptagent',
  url: `${FEED}#S4.T3`,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  harnesses: 'system',
  parts: {
    content: { name: 'Content', unit: 'score', better: 'higher', group: 'Dimension' },
    design: { name: 'Design', unit: 'score', better: 'higher', group: 'Dimension' },
    coherence: { name: 'Coherence', unit: 'score', better: 'higher', group: 'Dimension' },
  },
  stats: {
    successRate: { name: 'Success rate', unit: '%', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    perplexity: { name: 'Perplexity', unit: 'score', better: 'lower' },
    fid: { name: 'FID', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    if (!html.includes('GPT-4o-2024-08-06') || !html.includes('Qwen2.5-72B-Instruct') || !html.includes('Qwen2-VL-72B-Instruct')) {
      throw new Error('PPTEval Section 4.2 snapshot declarations changed');
    }
    const parts = html.split('id="S4.T3"');
    if (parts.length !== 2) throw new Error('PPTEval Table 3 not found');
    const ts = paperTables(parts[1].split('</figure>')[0]);
    if (!ts.length) throw new Error('PPTEval Table 3 parse failed');
    const g = grid(ts[0]);
    if (g.length !== 12 || g[1][0] !== 'Language Model' || g[1][1] !== 'Vision Model') {
      throw new Error(`PPTEval Table 3 shape changed: rows=${g.length}, hdr=${g[1]?.join('|')}`);
    }

    const rows: LeaderboardRow[] = [];
    let harness = '';
    for (const r of g.slice(2)) {
      const c0 = r[0].trim();
      if (c0.startsWith('DocPres')) { harness = 'DocPres'; continue; }
      if (c0.startsWith('KCTV')) { harness = 'KCTV'; continue; }
      if (c0.startsWith('PPTAgent')) { harness = 'PPTAgent'; continue; }
      if (!harness) throw new Error(`PPTEval row before system header: ${c0}`);
      const lm = mapBackbone(c0);
      const vm = mapBackbone(r[1]);
      if (!lm) throw new Error(`PPTEval missing LM in ${r.join('|')}`);
      const metrics: Record<string, number> = {
        content: numberCell(r[6]),
        design: numberCell(r[7]),
        coherence: numberCell(r[8]),
      };
      const sr = optNum(r[2]);
      const ppl = optNum(r[3]);
      const rougeL = optNum(r[4]);
      const fid = optNum(r[5]);
      if (sr !== undefined) metrics.successRate = sr;
      if (ppl !== undefined) metrics.perplexity = ppl;
      if (rougeL !== undefined) metrics.rougeL = rougeL;
      if (fid !== undefined) metrics.fid = fid;

      const score = numberCell(r[9]);
      const avg = (metrics.content + metrics.design + metrics.coherence) / 3;
      if (Math.abs(score - avg) > 0.02) {
        throw new Error(`PPTEval avg mismatch for ${harness} ${lm}: ${score} vs ${avg}`);
      }
      const row: LeaderboardRow = { model: lm, harness, score, metrics };
      if (vm && vm !== lm) row.models = [lm, vm];
      rows.push(row);
    }
    return checked(rows, 7);
  },
};

export default board;
