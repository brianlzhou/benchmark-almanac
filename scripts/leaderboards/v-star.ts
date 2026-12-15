// V-STaR evaluates video spatio-temporal reasoning (what, when, and where) across short, medium, and long videos and nine domains.
// Reads leaderboard.csv and results.csv directly from the live Hugging Face Space V-STaR-Bench/V-STaR-LeaderBoard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot, parseCsvGrid } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/V-STaR-Bench/V-STaR-LeaderBoard';
const FEED = `${SPACE}/raw/main/leaderboard.csv`;
const DOMAIN_FEED = `${SPACE}/raw/main/results.csv`;

const DOMAINS: [string, string, string][] = [
  ['Animals', 'animals', 'Animals'],
  ['Nature', 'nature', 'Nature'],
  ['Shows', 'shows', 'Shows'],
  ['Daily Life', 'dailyLife', 'Daily Life'],
  ['Sports', 'sports', 'Sports'],
  ['Entertainments', 'entertainments', 'Entertainment'],
  ['Vehicles', 'vehicles', 'Vehicles'],
  ['Indoor', 'indoor', 'Indoor'],
  ['Tutorial', 'tutorial', 'Tutorial'],
];

const board: Leaderboard = {
  benchmark: 'v-star',
  url: SPACE,
  feed: FEED,
  terms: 'CC-BY-NC-SA-4.0 Hugging Face Space, and Hugging Face robots.txt permits reading public raw files.',
  headline: 'Overall modified logarithmic Geometric Mean (mLGM, %) on V-STaR, with Arithmetic Mean (mAM), video-length splits, and nine domain mLGM scores in metrics.',
  aliases: {
    'Qwen2.5-VL': 'qwen2-5-vl-7b',
    'InternVL-2.5': 'internvl2-5-8b',
    'Video-Llama3': 'videollama3-7b',
  },
  parts: {
    shortLgm: { name: 'Short videos', group: 'Duration' },
    mediumLgm: { name: 'Medium videos', group: 'Duration' },
    longLgm: { name: 'Long videos', group: 'Duration' },
    ...Object.fromEntries(DOMAINS.map(([, key, name]) => [key, { name, group: 'Domain' }])),
  },
  stats: {
    overallAm: { name: 'Overall arithmetic mean (mAM)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [mainText, domText] = await Promise.all([fetchText(FEED), fetchText(DOMAIN_FEED)]);
    const mainGrid = parseCsvGrid(mainText);
    const domGrid = parseCsvGrid(domText);
    if (mainGrid.length < 5) throw new Error('V-STaR leaderboard.csv too short');

    // Parse domain mLGM columns from results.csv (2-row header: domain name on row 0, mAM/mLGM on row 1).
    const domColIdx = new Map<string, number>();
    const domH0 = domGrid[0] ?? [];
    const domH1 = domGrid[1] ?? [];
    for (let i = 1; i < domH0.length; i++) {
      if (domH1[i]?.trim() === 'mLGM') {
        domColIdx.set(domH0[i].trim(), i);
      }
    }
    const domByModel = new Map<string, string[]>();
    for (const r of domGrid.slice(2)) {
      const m = r[0]?.trim();
      if (m) domByModel.set(m, r);
    }

    // leaderboard.csv columns: Model, All(mLGM), All(mAM), Short(mAM), Short(mLGM), Medium(mAM), Medium(mLGM), Long(mAM), Long(mLGM)
    const h0 = mainGrid[0].map((s) => s.trim());
    const h1 = mainGrid[1].map((s) => s.trim());
    const findCol = (top: string, sub: string) =>
      h0.findIndex((t, i) => t === top && h1[i] === sub);
    const allLgmIdx = findCol('All', 'mLGM');
    const allAmIdx = findCol('All', 'mAM');
    const shortLgmIdx = findCol('Short', 'mLGM');
    const medLgmIdx = findCol('Medium', 'mLGM');
    const longLgmIdx = findCol('Long', 'mLGM');
    if (allLgmIdx < 0) throw new Error('V-STaR leaderboard.csv missing All mLGM column');

    const rows: LeaderboardRow[] = [];
    for (const r of mainGrid.slice(2)) {
      const rawName = r[0]?.trim();
      const score = Number(r[allLgmIdx]);
      if (!rawName || !Number.isFinite(score)) continue;

      const metrics: Record<string, number> = {};
      const addIdx = (key: string, idx: number) => {
        if (idx < 0) return;
        const v = Number(r[idx]);
        if (Number.isFinite(v)) metrics[key] = v;
      };
      addIdx('overallAm', allAmIdx);
      addIdx('shortLgm', shortLgmIdx);
      addIdx('mediumLgm', medLgmIdx);
      addIdx('longLgm', longLgmIdx);

      const dRow = domByModel.get(rawName);
      if (dRow) {
        for (const [domName, key] of DOMAINS) {
          const idx = domColIdx.get(domName);
          if (idx !== undefined) {
            const v = Number(dRow[idx]);
            if (Number.isFinite(v)) metrics[key] = v;
          }
        }
      }

      // Parameter sizes from Table 2 of the V-STaR paper (arXiv:2503.11495).
      const PAPER_PARAMS: Record<string, number> = {
        'Qwen2.5-VL': 7,
        'Video-CCAM-v1.2': 7,
        'Llava-Video': 7,
        'Video-Llama3': 7,
        'InternVL-2.5': 8,
        VTimeLLM: 7,
        Sa2VA: 8,
        VideoChat2: 7,
        'Qwen2-VL': 7,
        TimeChat: 7,
        'Oryx-1.5': 7,
        TRACE: 7,
      };
      // Guard Qwen2-VL / Llava-Video if not explicitly aliased, and guard undated proprietary frontier models.
      const model = /^(?:Qwen2-VL|Llava-Video)$/i.test(rawName)
        ? `${rawName}-7B`
        : guardSnapshot(rawName);

      rows.push({
        model,
        score,
        params: PAPER_PARAMS[rawName],
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`V-STaR row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
