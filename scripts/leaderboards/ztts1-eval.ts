import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2606.24320';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

function parseTtsTable(
  rows: string[][],
  isClean: boolean,
): Map<string, { enWer: number; hardEnWer?: number; enUtmos: number; enSim: number }> {
  const map = new Map<string, { enWer: number; hardEnWer?: number; enUtmos: number; enSim: number }>();
  let curModel = '';
  for (const r of rows) {
    const c0 = (r[0] ?? '').trim();
    const c1 = (r[1] ?? '').trim();
    if (/^(Model|Reference|Open-source|Closed-source|Ground truth)/i.test(c0)) {
      if (/Ground truth/i.test(c0)) curModel = 'Ground truth';
      continue;
    }
    let metric = '';
    let dataIdx = 2;
    if (/^(WER|UTMOS|Spk)/i.test(c0)) {
      metric = c0;
      dataIdx = 1;
    } else if (c0 && /^(WER|UTMOS|Spk)/i.test(c1)) {
      curModel = c0;
      metric = c1;
      dataIdx = 2;
    } else {
      continue;
    }
    if (!curModel || /Ground truth/i.test(curModel) || isRefRow(curModel)) continue;
    const v0 = firstNum(r[dataIdx]);
    if (v0 === undefined) continue;
    if (!map.has(curModel)) map.set(curModel, { enWer: NaN, enUtmos: NaN, enSim: NaN });
    const entry = map.get(curModel)!;
    if (/^WER/i.test(metric)) {
      entry.enWer = v0;
      if (isClean) {
        const hardEn = firstNum(r[dataIdx + 1]);
        if (hardEn !== undefined) entry.hardEnWer = hardEn;
      }
    } else if (/^UTMOS/i.test(metric)) {
      entry.enUtmos = v0;
    } else if (/^Spk/i.test(metric)) {
      entry.enSim = v0;
    }
  }
  return map;
}

export default {
  benchmark: 'ztts1-eval',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from ZTTS1-Eval (arXiv:2606.24320, Tables III, IV and V), licensed under CC BY-SA 4.0.',
  parts: {
    clean_en_wer: { name: 'Clean English WER', group: 'WER', unit: '%', better: 'lower' },
    clean_hard_en_wer: { name: 'Clean Hard English WER', group: 'WER', unit: '%', better: 'lower' },
    itw_en_wer: { name: 'In-the-Wild English WER', group: 'WER', unit: '%', better: 'lower' },
  },
  stats: {
    activeParams: { name: 'Active parameters', unit: 'billions' },
    clean_en_utmos: { name: 'Clean English MSR-UTMOS', unit: 'score', better: 'higher' },
    clean_en_sim: { name: 'Clean English Speaker Similarity', unit: '%', better: 'higher' },
    itw_en_utmos: { name: 'In-the-Wild English MSR-UTMOS', unit: 'score', better: 'higher' },
    itw_en_sim: { name: 'In-the-Wild English Speaker Similarity', unit: '%', better: 'higher' },
  },
  headline:
    'Mean English zero-shot TTS Word Error Rate (WER, %) averaged across Clean English, Clean Hard English, and In-the-Wild English prompts from Tables III and IV of ZTTS1-Eval (arXiv:2606.24320), with MSR-UTMOS and speaker similarity in stats. Lower is better. Ground truth reference row is excluded.',
  aliases: {
    'Fish S2 Pro': 'fish-audio-s2-pro',
    'VoxCPM 2': 'voxcpm2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tClean = tables.find(
      (t) => /TABLE III\s*:\s*ZTTS1-Eval Clean/i.test(t.caption),
    );
    const tItw = tables.find(
      (t) => /TABLE IV\s*:\s*ZTTS1-Eval In-the-wild/i.test(t.caption),
    );
    if (!tClean || !tItw) throw new Error('ztts1-eval: Tables III/IV not found');

    const configuration = tables.find((t) => /^TABLE V\s*:\s*ZONOS2 8B Configuration/.test(t.caption));
    const active = configuration?.rows.find(([label]) => label === 'Active Parameters')?.[1].match(/^([\d.]+)M$/);
    const total = configuration?.rows.find(([label]) => label === 'Total Parameters')?.[1].match(/^([\d.]+)B$/);
    if (!active || !total) throw new Error('ztts1-eval: missing ZONOS2 parameter counts');
    const availability = new Map<string, boolean>();
    for (const table of [tClean, tItw]) {
      let open: boolean | undefined;
      for (const [label, metric] of table.rows) {
        if (/^(Open|Closed)-source models$/.test(label)) open = label === 'Open-source models';
        if (open === undefined || !/^WER/.test(metric)) continue;
        if (availability.has(label) && availability.get(label) !== open)
          throw new Error('ztts1-eval: inconsistent source groups for ' + label);
        availability.set(label, open);
      }
    }

    const clean = parseTtsTable(tClean.rows, true);
    const itw = parseTtsTable(tItw.rows, false);

    const rows: LeaderboardRow[] = [];
    for (const [model, c] of clean) {
      const w = itw.get(model);
      if (!w || !Number.isFinite(c.enWer) || c.hardEnWer === undefined || !Number.isFinite(w.enWer)) {
        continue;
      }
      const metrics: Record<string, number> = {
        clean_en_wer: c.enWer,
        clean_hard_en_wer: c.hardEnWer,
        itw_en_wer: w.enWer,
      };
      if (Number.isFinite(c.enUtmos)) metrics.clean_en_utmos = c.enUtmos;
      if (Number.isFinite(c.enSim)) metrics.clean_en_sim = c.enSim;
      if (Number.isFinite(w.enUtmos)) metrics.itw_en_utmos = w.enUtmos;
      if (Number.isFinite(w.enSim)) metrics.itw_en_sim = w.enSim;
      // Section 6 identifies Quality Mode as a conditioning token of the same model.
      const zonos = model === 'ZONOS2 8B' || model === 'ZONOS2 8B Quality Mode';
      if (zonos) metrics.activeParams = Number(active[1]) / 1000;
      const open = availability.get(model);
      if (open === undefined) throw new Error('ztts1-eval: missing source group for ' + model);
      rows.push({
        model,
        open,
        ...(zonos ? { params: Number(total[1]) } : {}),
        score: round((c.enWer + c.hardEnWer + w.enWer) / 3, 2),
        metrics,
      });
    }
    if (rows.length < 7) throw new Error(`ztts1-eval: expected >=7 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
