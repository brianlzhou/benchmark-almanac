import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.20183';

function mapMethod(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  const modeM = s.match(/^(.+?)\s*\((TI2AV|T2AV)\)$/i);
  const base = (modeM ? modeM[1] : s).trim();
  const setting = modeM ? modeM[2].toUpperCase() : undefined;
  const normalized =
    /^Seedance-2\.0$/i.test(base) ? 'Dreamina Seedance 2.0'
      : /^Sora-2$/i.test(base) ? 'Sora 2'
      : base;
  return { model: normalized, ...(setting ? { setting } : {}) };
}

const board: Leaderboard = {
  benchmark: 'msavbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 overall multi-shot audio-video generation score (%) across Global, Cross-Shot, and Intra-Shot evaluation dimensions on MSAVBench.',
  aliases: {
    HappyHorse: 'happyhorse-1-0',
  },
  stats: {
    narrative: { name: 'Narrative Coherence', unit: '%', better: 'higher' },
    syncOffset: { name: 'AV Sync Offset', unit: 'score', better: 'lower' },
    visualQuality: { name: 'Visual Quality', unit: '%', better: 'higher' },
    crossLayout: { name: 'Cross-Shot Layout', unit: '%', better: 'higher' },
    visualConsistency: { name: 'Visual Consistency', unit: '%', better: 'higher' },
    intraLayout: { name: 'Intra-Shot Layout', unit: '%', better: 'higher' },
    audioQuality: { name: 'Audio Quality', unit: 'score', better: 'higher' },
    ocrAcc: { name: 'OCR Accuracy', unit: '%', better: 'higher' },
    wer: { name: 'Word Error Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));
    if (!t2) throw new Error('msavbench: Table 2 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:Closed-source|Open-source)/i.test(raw)) continue;
      const score = firstNum(r[15]);
      if (score === undefined) continue;

      const { model, setting } = mapMethod(raw);
      const metrics: Record<string, number> = {};
      const pctCols: [string, number][] = [
        ['narrative', 1], ['visualQuality', 5], ['crossLayout', 6],
        ['visualConsistency', 7], ['intraLayout', 10], ['ocrAcc', 13],
      ];
      for (const [k, ci] of pctCols) {
        const v = firstNum(r[ci]);
        if (v !== undefined) metrics[k] = round(v * 100, 2);
      }
      const sync = firstNum(r[4]);
      const pq = firstNum(r[12]);
      const wer = firstNum(r[14]);
      if (sync !== undefined) metrics.syncOffset = sync;
      if (pq !== undefined) metrics.audioQuality = pq;
      if (wer !== undefined) metrics.wer = round(wer * 100, 2);

      out.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
