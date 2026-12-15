import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Qwen3-VL-30B-A3B-Inst\.$/i.test(s)) return 'Qwen3-VL-30B-A3B-Instruct';
  if (/^Qwen3-VL-30B-A3B-Think\.$/i.test(s)) return 'Qwen3-VL-30B-A3B-Thinking';
  if (/^EASEL-9B\s*\(w\/o C2\)$/i.test(s)) return 'EASEL-9B-wo-C2';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'easel-painting',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.25417',
  feed: 'https://arxiv.org/html/2608.25417',
  terms: 'Tables 2 and 3 from the EASEL paper (arXiv:2608.25417, CC BY 4.0).',
  headline: 'Overall Final canvas reconstruction similarity across Programmatic, Spatial Geometry, Abstract, and Natural categories, scaled to percentages.',
  aliases: {
    'Llama 3.2 Vision 90B': 'llama-3-2-90b',
    'Llama 3.2 Vision 11B': 'llama-3-2-11b',
  },
  parts: {
    programmatic: 'Programmatic',
    spatial: 'Spatial Geometry',
    abstract: 'Abstract/Cartoon',
    natural: 'Natural',
  },
  stats: {
    edgeIoU: { name: 'Edge IoU', unit: 'score', better: 'higher', note: 'Table 2 reports this reconstruction measure for the best multimodal model only.' },
    at50: { name: 'Score at 50% Budget', unit: '%', better: 'higher' },
    auc: { name: 'Trajectory AUC', unit: '%', better: 'higher' },
    best: { name: 'Peak Trajectory Score', unit: '%', better: 'higher' },
    fbGap: { name: 'Final-Best Regression Gap', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.25417');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /standard reconstruction results/i.test(t.caption));
    if (!tbl) throw new Error('EASEL Table 3 not found');
    const anchors = tables.find((t) => /Table 2: Reconstruction score anchors/.test(t.caption) && t.rows[0]?.[2]?.startsWith('Edge IoU'));
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const fin = firstNum(r[5]);
      if (fin === undefined) continue;
      const anchor = anchors?.rows.find((a) => a[0] === raw + ' (best MLLM)' && firstNum(a[1]) === fin);
      const edgeIoU = firstNum(anchor?.[2]);
      const prog = firstNum(r[1]);
      const spatial = firstNum(r[2]);
      const abs = firstNum(r[3]);
      const nat = firstNum(r[4]);
      const at50 = firstNum(r[6]);
      const auc = firstNum(r[7]);
      const best = firstNum(r[8]);
      const fbGap = firstNum(r[9]);
      rows.push({
        model: normalizeModel(raw),
        score: round(fin * 100, 1),
        metrics: {
          ...(edgeIoU !== undefined ? { edgeIoU } : {}),
          ...(prog !== undefined ? { programmatic: round(prog * 100, 1) } : {}),
          ...(spatial !== undefined ? { spatial: round(spatial * 100, 1) } : {}),
          ...(abs !== undefined ? { abstract: round(abs * 100, 1) } : {}),
          ...(nat !== undefined ? { natural: round(nat * 100, 1) } : {}),
          ...(at50 !== undefined ? { at50: round(at50 * 100, 1) } : {}),
          ...(auc !== undefined ? { auc: round(auc * 100, 1) } : {}),
          ...(best !== undefined ? { best: round(best * 100, 1) } : {}),
          ...(fbGap !== undefined ? { fbGap: round(fbGap * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
