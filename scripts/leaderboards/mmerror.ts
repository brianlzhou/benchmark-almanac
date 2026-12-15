import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.03331';

const MODEL_MAP: Record<string, string> = {
  'Claude-Opus-4.5': 'Claude Opus 4.5',
  'Gemini-3-Pro-Preview': 'Gemini 3 Pro',
  'Doubao-Seed-2.0-pro': 'Doubao-Seed-2.0 Pro',
};

const PART_KEYS = ['ml', 'pe', 'cm', 'bh', 'ee', 'da'] as const;

export default {
  benchmark: 'mmerror',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MMErroR (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1, 2 and 4.`,
  headline: 'MMErroR Error Type Classification (ETC) overall accuracy (%) across 1,997 multimodal reasoning traces spanning six domains from Table 1, with macro ETC accuracy and Error Presence Detection (EPD) accuracy from Table 2 in stats.',
  parts: {
    ml: 'Mathematics & Logic',
    pe: 'Physics & Engineering',
    cm: 'Chemistry & Materials',
    bh: 'Biology & Healthcare',
    ee: 'Earth & Environment',
    da: 'Data Analysis',
  },
  stats: {
    stepKnownAcc: { name: 'VQA+Err+StepKnow accuracy', unit: '%', better: 'higher', note: 'Correction accuracy on the 200-example subset in Table 4, with the error and its step given.' },
    macroAcc: { name: 'ETC Macro Accuracy', unit: '%', better: 'higher' },
    epdOverall: { name: 'EPD Overall Accuracy', unit: '%', better: 'higher' },
    epdMacro: { name: 'EPD Macro Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /ETC evaluation/i.test(x.caption));
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /EPD evaluation/i.test(x.caption));
    if (!t1) throw new Error('mmerror: Table 1 not found');

    const epdByModel = new Map<string, { overall?: number; macro?: number }>();
    if (t2) {
      for (const r of t2.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        const ov = firstNum(r[8]);
        if (!raw || ov === undefined) continue;
        epdByModel.set(raw, { overall: round(ov, 2), macro: firstNum(r[7]) !== undefined ? round(firstNum(r[7])!, 2) : undefined });
      }
    }

    const correction = tables.find(t => /^Table 4:/.test(t.caption) && t.rows[0]?.[3] === 'VQA+Err+StepKnow');
    const stepKnown = new Map(correction?.rows.slice(1).map(r => [r[0], firstNum(r[3])]));
    let open: boolean | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (raw === 'Open-weights Vision-Language Models') open = true;
      if (raw === 'Proprietary Vision-Language Models') open = false;
      if (!raw || isRefRow(raw) || /Human|Random|Baselines|Vision-Language Models$/i.test(raw)) continue;
      const overall = firstNum(r[8]);
      if (overall === undefined) continue;
      let base = raw;
      let setting: string | undefined;
      const em = base.match(/^(.+?)\s*\((xhigh|high|medium|low)\)$/i);
      if (em) {
        base = em[1].trim();
        setting = em[2].toLowerCase();
      }
      const metrics: Record<string, number> = {};
      const corrected = stepKnown.get(raw);
      if (corrected !== undefined) metrics.stepKnownAcc = corrected;
      for (let i = 0; i < PART_KEYS.length; i++) {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[PART_KEYS[i]] = round(v, 2);
      }
      const macro = firstNum(r[7]);
      if (macro !== undefined) metrics.macroAcc = round(macro, 2);
      const epd = epdByModel.get(raw);
      if (epd?.overall !== undefined) metrics.epdOverall = epd.overall;
      if (epd?.macro !== undefined) metrics.epdMacro = epd.macro;
      rows.push({
        model: guardSnapshot(MODEL_MAP[base] ?? base),
        score: round(overall, 2),
        ...(open !== undefined ? { open } : {}),
        ...(setting ? { setting } : {}),
        metrics,
      });
    }
    if (rows.length < 12) throw new Error(`mmerror: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
