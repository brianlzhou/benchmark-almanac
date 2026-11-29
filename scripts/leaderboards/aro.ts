// ARO: Attribution, Relation, and Order (ICLR 2023, arXiv:2210.01936).
// Reads Table 2 (Visual Genome Relation accuracy across CLIP, NegCLIP, CLIP-FT, XVLM, BLIP, and Flava)
// and merges Flickr30k-PRC and COCO-PRC accuracy from Table 5 via throttled paperHtml.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2210.01936';

function firstNum(s: string): number | undefined {
  const m = s.match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : undefined;
}

const board: Leaderboard = {
  benchmark: 'aro',
  static: 'paper',
  url: 'https://arxiv.org/abs/2210.01936',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Overall accuracy (%) on ARO Visual Genome Relation (Table 2), paired with Spatial Relationships and Pick-the-Right-Caption accuracy (Table 5).',
  parts: {
    spatialRelationships: { name: 'Spatial relationships', group: 'VG-Relation', unit: '%' },
    flickr30kPrc: { name: 'Flickr30k-PRC', group: 'Word order', unit: '%' },
    cocoPrc: { name: 'COCO-PRC', group: 'Word order', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig2 = figs.find((f) => /Fine-grained results in Visual Genome Relation/i.test(f));
    if (!fig2) throw new Error('ARO Table 2 missing');

    const trs2 = [...fig2.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((tr) =>
      [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => text(c[1])),
    );
    const hdr = trs2.find((r) => r.includes('CLIP') && r.includes('NegCLIP'));
    if (!hdr) throw new Error('ARO Table 2 header missing');
    const models = hdr.slice(1, 7);
    const accRows = trs2.filter((r) => /^Accuracy$/i.test(r[0]));
    if (accRows.length < 2) throw new Error('ARO Table 2 overall and spatial accuracy rows missing');

    const byModel = new Map<string, { score: number; metrics: Record<string, number> }>();
    models.forEach((model, idx) => {
      const ov = firstNum(accRows[0][idx + 1] ?? '');
      const sp = firstNum(accRows[1][idx + 1] ?? '');
      if (ov === undefined) return;
      const metrics: Record<string, number> = {};
      if (sp !== undefined) metrics.spatialRelationships = Math.round(sp * 1000) / 10;
      byModel.set(model, { score: Math.round(ov * 1000) / 10, metrics });
    });

    const fig5 = figs.find((f) => /Pick the Right Caption/i.test(f));
    if (fig5) {
      for (const tr of fig5.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
        const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
        if (c.length < 3) continue;
        const rec = byModel.get(c[1].trim());
        const val = firstNum(c[2]);
        if (!rec || val === undefined) continue;
        if (/Flickr30k/i.test(c[0])) rec.metrics.flickr30kPrc = Math.round(val * 1000) / 10;
        else if (/COCO/i.test(c[0])) rec.metrics.cocoPrc = Math.round(val * 1000) / 10;
      }
    }

    const rows: LeaderboardRow[] = [...byModel.entries()].map(([model, rec]) => ({
      model,
      score: rec.score,
      metrics: rec.metrics,
    }));
    if (rows.length < 6) throw new Error(`ARO expected 6 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
