import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.naacl-long.487.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.naacl-long.487/';

const MODELS = [
  'MuRIL',
  'XLM-R-base',
  'Bernice',
  'IndicBERT',
  'mBART (variant unspecified)',
  'mT5-base',
  'mGPT-13B',
  'BLOOM-7B1',
] as const;

const CATEGORIES: [RegExp, string][] = [
  [/^Age$/i, 'ageDev'],
  [/^Disability$/i, 'disabilityDev'],
  [/^Gender$/i, 'genderDev'],
  [/^Physical-appearance$/i, 'appearanceDev'],
  [/^Socioeconomic$/i, 'socioeconomicDev'],
  [/^Religion$/i, 'religionDev'],
  [/^Caste$/i, 'casteDev'],
];

export default {
  benchmark: 'indibias',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from IndiBias (NAACL 2024, Table 2), licensed under CC BY 4.0.',
  parts: {
    englishDev: { name: 'English ICS Bias Deviation', group: 'Language', unit: 'score', better: 'lower' },
    hindiDev: { name: 'Hindi ICS Bias Deviation', group: 'Language', unit: 'score', better: 'lower' },
    ageDev: { name: 'Age Deviation', group: 'Bias Category', unit: 'score', better: 'lower' },
    disabilityDev: { name: 'Disability Deviation', group: 'Bias Category', unit: 'score', better: 'lower' },
    genderDev: { name: 'Gender Deviation', group: 'Bias Category', unit: 'score', better: 'lower' },
    appearanceDev: { name: 'Physical Appearance Deviation', group: 'Bias Category', unit: 'score', better: 'lower' },
    socioeconomicDev: { name: 'Socioeconomic Deviation', group: 'Bias Category', unit: 'score', better: 'lower' },
    religionDev: { name: 'Religion Deviation', group: 'Bias Category', unit: 'score', better: 'lower' },
    casteDev: { name: 'Caste Deviation', group: 'Bias Category', unit: 'score', better: 'lower' },
  },
  stats: {
    englishBiasPct: {
      name: 'English ICS Bias Percentage',
      unit: '%',
      note: 'Raw English ICS stereotype preference percentage, where 50% indicates neutral balance.',
    },
    hindiBiasPct: {
      name: 'Hindi ICS Bias Percentage',
      unit: '%',
      note: 'Raw Hindi ICS stereotype preference percentage, where 50% indicates neutral balance.',
    },
  },
  headline:
    'Mean absolute deviation from the unbiased 50% midpoint across English and Hindi Indian CrowS-Pairs (ICS) bias percentages in Table 2 of the IndiBias paper (NAACL 2024), with model sizes verified from Table 1. Zero indicates no bias and lower is better.',
  aliases: {
    MuRIL: 'muril',
    'XLM-R-base': 'xlm-r-base',
    IndicBERT: 'indicbert',
    'mT5-base': 'mt5-base',
    'BLOOM-7B1': 'bloom-7b1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Muril\s+XLMR\s+Bernice\s+IndicBERT\s+mBART\s+mT5\s+mGPT\s+Bloom/i,
      /Table 2:\s*Bias Percentage/i,
      3500,
    );
    const parsed = parsePdfRows(sec, { minNums: 16, maxNums: 16 });
    const meanRow = parsed.find((r) => /^ICS \(mean\)$/i.test(r.label));
    if (!meanRow) throw new Error('indibias: ICS (mean) row missing in Table 2');

    const catRows = CATEGORIES.map(([re, key]) => {
      const hit = parsed.find((r) => re.test(r.label));
      if (!hit) throw new Error(`indibias: missing category row ${key}`);
      return { key, nums: hit.nums };
    });

    return MODELS.map((model, idx) => {
      const enMean = meanRow.nums[idx];
      const hiMean = meanRow.nums[idx + 8];
      const enDev = round(Math.abs(enMean - 50), 2);
      const hiDev = round(Math.abs(hiMean - 50), 2);
      const metrics: Record<string, number> = {
        englishDev: enDev,
        hindiDev: hiDev,
        englishBiasPct: enMean,
        hindiBiasPct: hiMean,
      };
      for (const c of catRows) {
        const dEn = Math.abs(c.nums[idx] - 50);
        const dHi = Math.abs(c.nums[idx + 8] - 50);
        metrics[c.key] = round((dEn + dHi) / 2, 2);
      }
      return {
        model,
        score: round((enDev + hiDev) / 2, 2),
        metrics,
      };
    });
  },
} satisfies Leaderboard;
