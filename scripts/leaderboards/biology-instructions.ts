// The source reports no overall score. The headline is the plain mean across the 4 omics task averages (DNA, RNA, Protein, Multi-molecule) in %, computed by this importer.
// Reads Tables 4 to 7 from the Biology-Instructions arXiv HTML paper, skipping unnamed "ours" and Literature SOTA rows.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2412.19191';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'biology-instructions',
  url: 'https://arxiv.org/abs/2412.19191',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'The paper reports DNA, RNA, Protein, and Multi-molecule task tables separately, so this is the plain mean across all four omics groups.',
  parts: {
    dna: 'DNA tasks mean',
    rna: 'RNA tasks mean',
    protein: 'Protein tasks mean',
    multiMolecule: 'Multi-molecule tasks mean',
  },
  aliases: {
    'LLaMA3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama2-7B-Chat': 'llama-2-chat-7b',
    'GLM-4-9B-Chat': 'glm-4-9b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const all = paperTables(html).map(grid);
    const dna = all.find((t) => t[0]?.[0] === 'Model/Task' && t[0]?.includes('EA (hk)') && t[0]?.includes('CPD'));
    const rna = all.find((t) => t[0]?.[0] === 'Model/Task' && t[0]?.includes('APA') && t[0]?.includes('CRI-On'));
    const prot = all.find((t) => t[0]?.[0] === 'Model/Task' && t[0]?.includes('EC') && t[0]?.includes('Ther'));
    const multi = all.find((t) => t[0]?.[0] === 'Model/Task' && t[0]?.includes('EPI') && t[0]?.includes('RPI'));
    if (!dna || !rna || !prot || !multi) throw new Error('Biology-Instructions omics tables missing');

    const weights = new Map<string, boolean>();
    const extractMeans = (t: string[][]): Map<string, number> => {
      const m = new Map<string, number>();
      let open: boolean | undefined;
      for (const r of t.slice(6)) {
        if (r[0] === r[1]) {
          open = /^Open[- ]source LLM$/i.test(r[0]) ? true : /^Closed[- ]source LLM$/i.test(r[0]) ? false : undefined;
          continue;
        }
        const name = r[0]?.replace(/\s*\([^)]*\)\s*$/, '').trim();
        if (!name || r[0] === r[1] || /^ours\b/i.test(name) || /^sota$/i.test(name)) continue;
        const vals = r.slice(1).map((c) => num(c)).filter((v): v is number => v !== undefined);
        if (vals.length < t[0].length - 1) continue;
        if (open !== undefined) {
          if (weights.has(name) && weights.get(name) !== open) throw new Error('Inconsistent group for ' + name);
          weights.set(name, open);
        }
        m.set(name, r2(vals.reduce((a, b) => a + b, 0) / vals.length));
      }
      return m;
    };

    const mDna = extractMeans(dna);
    const mRna = extractMeans(rna);
    const mProt = extractMeans(prot);
    const mMulti = extractMeans(multi);

    const rows: LeaderboardRow[] = [];
    for (const [model, d] of mDna.entries()) {
      const r = mRna.get(model);
      const p = mProt.get(model);
      const u = mMulti.get(model);
      if (r === undefined || p === undefined || u === undefined) continue;
      rows.push({
        model,
        ...(weights.has(model) ? { open: weights.get(model) } : {}),
        score: r2((d + r + p + u) / 4),
        metrics: { dna: d, rna: r, protein: p, multiMolecule: u },
      });
    }
    return checked(rows, 10);
  },
};

export default board;
