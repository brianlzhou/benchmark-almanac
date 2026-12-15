// The source reports no overall score. The headline is the plain mean of the 5 parts, computed by this importer.
// ActivityNet tests video activity classification and temporal activity detection. Table 2 reports activity
// detection mean average precision (mAP %) across five temporal overlap thresholds (alpha = 0.1 to 0.5) for
// four baseline models: Motion Features (iDT-FV), Deep Features (AlexNet), Spatial Features, and MF+DF+SF.
// Untrimmed and trimmed test classification mAP from Table 1 are kept as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content_cvpr_2015/papers/Heilbron_ActivityNet_A_Large-Scale_2015_CVPR_paper.pdf';

const modelNames: Record<string, string> = {
  MF: 'Motion Features (iDT-FV)',
  DF: 'Deep Features (AlexNet)',
  SF: 'Spatial Features (ImageNet)',
  'MF+DF+SF': 'MF+DF+SF',
};

const board: Leaderboard = {
  benchmark: 'activitynet',
  static: 'paper',
  url: 'https://activitynet.github.io/',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/CVPR2015.',
  headline: 'The paper reports no overall detection average across thresholds, so this is the plain mean of detection mAP across the five overlap thresholds in Table 2.',
  parts: {
    alpha01: { name: 'Detection mAP (alpha=0.1)', unit: '%' },
    alpha02: { name: 'Detection mAP (alpha=0.2)', unit: '%' },
    alpha03: { name: 'Detection mAP (alpha=0.3)', unit: '%' },
    alpha04: { name: 'Detection mAP (alpha=0.4)', unit: '%' },
    alpha05: { name: 'Detection mAP (alpha=0.5)', unit: '%' },
  },
  stats: {
    untrimmedTest: { name: 'Untrimmed classification test mAP', unit: '%', better: 'higher' },
    trimmedTest: { name: 'Trimmed classification test mAP', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const t1 = pdf.split('Table 1. Summary of classification results.')[0]?.split('Per feature type')[1];
    const t2 = pdf.split('Table 2. Summary of activity detection results.')[0]?.split('\f').at(-1);
    if (!t1 || !t2?.includes('MF+DF+SF')) throw new Error('Missing ActivityNet Tables 1 or 2');

    const cls = new Map<string, { untrimmedTest: number; trimmedTest: number }>();
    for (const key of Object.keys(modelNames)) {
      const escaped = key.replace(/\+/g, '\\+');
      const m = t1.match(new RegExp(`\\b${escaped}\\s+\\d+\\.\\d+%\\s+(\\d+\\.\\d+)%\\s+\\d+\\.\\d+%\\s+(\\d+\\.\\d+)%`));
      if (!m) throw new Error(`Missing Table 1 row for ${key}`);
      cls.set(key, { untrimmedTest: Number(m[1]), trimmedTest: Number(m[2]) });
    }

    const detRows: Record<string, number[]> = {};
    // MF values are split across lines right above DF in pdftotext layout
    const mfNums = [...t2.split(/\bDF\b/)[0].matchAll(/(\d+\.\d+)%/g)].map((m) => Number(m[1]));
    if (mfNums.length !== 5) throw new Error(`Expected 5 MF detection values, got ${mfNums.length}`);
    detRows.MF = mfNums;

    for (const key of ['DF', 'SF', 'MF+DF+SF']) {
      const escaped = key.replace(/\+/g, '\\+');
      const m = t2.match(new RegExp(`\\b${escaped}\\s+(\\d+\\.\\d+)%\\s+(\\d+\\.\\d+)%\\s+(\\d+\\.\\d+)%\\s+(\\d+\\.\\d+)%\\s+(\\d+\\.\\d+)%`));
      if (!m) throw new Error(`Missing Table 2 row for ${key}`);
      detRows[key] = m.slice(1).map(Number);
    }

    const rows: LeaderboardRow[] = Object.entries(modelNames).map(([key, model]) => {
      const [alpha01, alpha02, alpha03, alpha04, alpha05] = detRows[key];
      const score = Number(((alpha01 + alpha02 + alpha03 + alpha04 + alpha05) / 5).toFixed(2));
      return {
        model,
        score,
        metrics: { alpha01, alpha02, alpha03, alpha04, alpha05, ...cls.get(key)! },
      };
    });
    return checked(rows, 4);
  },
};

export default board;
