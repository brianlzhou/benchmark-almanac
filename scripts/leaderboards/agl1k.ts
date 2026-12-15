import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.03227';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Gemini 3 Pro': 'gemini-3-pro',
  'Gemini 2.0 Flash-Lite': 'gemini-2-0-flash-lite',
  'Phi-4-MM1': 'phi-4-multimodal',
  'Kimi-Audio': 'kimi-audio-7b-instruct',
  'Gemma-3n-E4B-it': 'gemma-3n-e4b',
  'MiniCPM-o-2.6': 'minicpm-o-2-6',
  'MiMo-Audio-7B-Instruct': 'mimo-audio-7b-instruct',
};

export default {
  benchmark: 'agl1k',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from AGL1K (arXiv:2601.03227, Table 1), under the arXiv.org perpetual non-exclusive license.',
  parts: {
    continent_acc: { name: 'Continent Accuracy', group: 'Hierarchy', unit: '%', better: 'higher' },
    city_acc: { name: 'City Accuracy', group: 'Hierarchy', unit: '%', better: 'higher' },
    within_1km: { name: 'Within 1 km', group: 'Radius', unit: '%', better: 'higher' },
    within_10km: { name: 'Within 10 km', group: 'Radius', unit: '%', better: 'higher' },
    within_500km: { name: 'Within 500 km', group: 'Radius', unit: '%', better: 'higher' },
  },
  stats: {
    geo_score: { name: 'Geo-Score', unit: 'score', better: 'higher' },
    mean_distance_km: { name: 'Mean Distance Error (km)', unit: 'score', better: 'lower' },
    speech_distance_km: { name: 'Speech Distance Error (km)', unit: 'score', better: 'lower' },
    nonspeech_distance_km: { name: 'Non-Speech Distance Error (km)', unit: 'score', better: 'lower' },
    reject_rate: { name: 'Reject Rate', unit: '%', better: 'lower' },
  },
  headline:
    'Country-level audio geo-localization accuracy (%) on the 1,000 environmental audio recordings of AGL1K from Table 1 of arXiv:2601.03227, with proportions scaled to percentages. Higher is better. The RANDOM baseline is excluded, and undated or size-unspecified models remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        t.rows.some((r) => r.some((c) => /Country\s+acc/i.test(c))) &&
        t.rows.some((r) => r.some((c) => /Gemini\s+3\s+Pro/i.test(c))),
    );
    if (!tbl) throw new Error('agl1k: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      if (r.length < 12) continue;
      const rawName = (r[0] ?? '').trim();
      if (!rawName || isRefRow(rawName) || /^Model$/i.test(rawName)) continue;

      const geoScore = firstNum(r[1]);
      const distanceKm = firstNum(r[2]);
      const contAcc = firstNum(r[3]);
      const countryAcc = firstNum(r[4]);
      const cityAcc = firstNum(r[5]);
      const rejectRate = firstNum(r[6]);
      const acc1 = firstNum(r[7]);
      const acc10 = firstNum(r[8]);
      const acc500 = firstNum(r[9]);
      const speechDis = firstNum(r[10]);
      const nonSpeechDis = firstNum(r[11]);

      if (
        geoScore === undefined ||
        distanceKm === undefined ||
        contAcc === undefined ||
        countryAcc === undefined ||
        cityAcc === undefined ||
        rejectRate === undefined ||
        acc1 === undefined ||
        acc10 === undefined ||
        acc500 === undefined ||
        speechDis === undefined ||
        nonSpeechDis === undefined
      ) {
        continue;
      }

      let model = guardSnapshot(rawName);
      let setting: string | undefined;

      if (/^GPT-4o\s+Audio\s+Preview$/i.test(rawName)) {
        model = 'GPT-4o Audio Preview (snapshot unspecified)';
      } else if (/^Qwen3-Omni$/i.test(rawName)) {
        model = 'Qwen3-Omni (variant unspecified)';
      } else if (/^Qwen2\.5-Omni$/i.test(rawName)) {
        model = 'Qwen2.5-Omni (size unspecified)';
      } else if (/^Mimo-Audio$/i.test(rawName)) {
        model = 'MiMo-Audio-7B-Instruct';
        setting = 'Non-thinking';
      } else if (/^Mimo-Audio-Think$/i.test(rawName)) {
        model = 'MiMo-Audio-7B-Instruct';
        setting = 'Thinking';
      }

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(countryAcc * 100, 2),
        metrics: {
          continent_acc: round(contAcc * 100, 2),
          city_acc: round(cityAcc * 100, 2),
          within_1km: round(acc1 * 100, 2),
          within_10km: round(acc10 * 100, 2),
          within_500km: round(acc500 * 100, 2),
          geo_score: round(geoScore, 2),
          mean_distance_km: round(distanceKm, 2),
          speech_distance_km: round(speechDis, 2),
          nonspeech_distance_km: round(nonSpeechDis, 2),
          reject_rate: round(rejectRate * 100, 2),
        },
      });
    }

    if (rows.length !== 16) {
      throw new Error(`agl1k: expected 16 rows from Table 1, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
