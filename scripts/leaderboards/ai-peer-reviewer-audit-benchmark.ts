import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'ai-peer-reviewer-audit-benchmark',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.17052',
  feed: 'https://arxiv.org/html/2611.17052',
  terms: 'Table 2 from the AI Peer Reviewer Audit Benchmark paper (arXiv:2611.17052, CC BY 4.0).',
  headline: 'Mean injected-error detection rate averaged across the Astrophysics and Machine Learning preprint corpora from Table 2, with per-corpus rates in parts.',
  stats: {
    astroCorpusCost: { name: 'Astrophysics corpus reviewer cost', unit: 'usd', note: 'Table 12 reports API charges for all 60 paper versions. Self-hosting costs are excluded.' },
    astroCostPerPaper: { name: 'Astrophysics reviewer cost per paper', unit: 'usd', note: 'Reviewer-side API charges per paper version in Table 12.' },
  },
  parts: {
    astroRate: { name: 'Astrophysics Corpus Detection Rate', unit: '%' },
    mlRate: { name: 'Machine Learning Corpus Detection Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.17052');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Error detection rate/i.test(t.caption));
    if (!tbl) throw new Error('AI Peer Reviewer Audit Table 2 not found');
    const byKey = new Map<string, { model: string; style: string; astro?: number; ml?: number }>();
    let corpus: 'astro' | 'ml' = 'astro';
    for (const r of tbl.rows) {
      const cat = r[0]?.trim() ?? '';
      const rev = r[1]?.trim() ?? '';
      if (/astrophysics corpus/i.test(cat)) { corpus = 'astro'; continue; }
      if (/machine[- ]learning corpus|ml corpus/i.test(cat)) { corpus = 'ml'; continue; }
      if (!rev || /^reviewer$/i.test(rev) || /skepthical|stanford|paperaudit|claude code/i.test(rev) || isRefRow(rev)) continue;
      const tot = firstNum(r[6]);
      if (tot === undefined) continue;
      const style = /structured/i.test(cat) ? 'Structured' : /free-form/i.test(cat) ? 'Free-form' : 'External';
      const key = rev + '|' + style;
      const rec = byKey.get(key) ?? { model: rev, style };
      if (corpus === 'astro') rec.astro = tot;
      else rec.ml = tot;
      byKey.set(key, rec);
    }
    // The other two single-LLM costs average three providers. They cannot price individual models.
    const costs = tables.find(t => /^Table 12: Reviewer-side cost/.test(t.caption) && /astrophysics corpus/.test(t.caption));
    if (costs?.rows[0]?.slice(1, 3).join('|') !== 'Corpus cost (USD)|USD / paper') throw new Error('Expected Table 12 reviewer costs');
    const self = costs.rows.filter(r => r[0] === 'OpenReviewer-8B (self-hosted)');
    if (self.length !== 1 || !self[0].slice(1, 3).every(v => /^\d+(\.\d+)?$/.test(v))) throw new Error('Invalid OpenReviewer costs');
    const rows: LeaderboardRow[] = [];
    for (const rec of byKey.values()) {
      if (rec.astro === undefined || rec.ml === undefined) continue;
      rows.push({
        model: guardSnapshot(rec.model),
        setting: rec.style,
        score: round((rec.astro + rec.ml) / 2, 1),
        metrics: {
          ...(rec.model === 'OpenReviewer-8B' && rec.style === 'External'
            ? { astroCorpusCost: Number(self[0][1]), astroCostPerPaper: Number(self[0][2]) } : {}),
          astroRate: rec.astro,
          mlRate: rec.ml,
        },
      });
    }
    return rows;
  },
};

export default board;
