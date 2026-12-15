import { pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2022.acl-long.298.pdf';
const PAPER_URL = 'https://aclanthology.org/2022.acl-long.298/';

const MODELS = ['DeepL', 'Google Translate', 'M2M100-418M', 'M2M100-1.2B', 'mBART-large-50', 'mBART-50-MTM', 'OPUS-MT'] as const;

export default {
  benchmark: 'dibimt',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from DiBiMT (ACL Anthology 2022.acl-long.298, Table 3), licensed under CC BY 4.0.',
  parts: {
    de: { name: 'German (DE)', group: 'Language', unit: '%', better: 'higher' },
    es: { name: 'Spanish (ES)', group: 'Language', unit: '%', better: 'higher' },
    it: { name: 'Italian (IT)', group: 'Language', unit: '%', better: 'higher' },
    ru: { name: 'Russian (RU)', group: 'Language', unit: '%', better: 'higher' },
    zh: { name: 'Chinese (ZH)', group: 'Language', unit: '%', better: 'higher' },
  },
  headline:
    'Mean word-sense disambiguation translation accuracy (%) averaged across five target languages (DE, ES, IT, RU, ZH) in Table 3 of the DiBiMT paper (ACL Anthology 2022.acl-long.298), with per-language accuracy in parts. Higher is better.',
  aliases: {
    'mBART-large-50': 'mbart-large-50',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /DeepL\s+Google\s+M2M100/i, /Table 3:\s*General results/i, 1500);
    const byLang: Record<string, number[]> = {};
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(DE|ES|IT|RU|ZH|Mean)\s+((?:\d+\.\d+\s+){7}\d+\.\d+)\s*$/);
      if (!m) continue;
      byLang[m[1]] = m[2].trim().split(/\s+/).map(Number);
    }
    if (!byLang.Mean || !byLang.DE || !byLang.ZH) throw new Error('dibimt: Table 3 rows incomplete');
    return MODELS.map((model, i) => ({
      model,
      score: byLang.Mean[i],
      metrics: {
        de: byLang.DE[i],
        es: byLang.ES[i],
        it: byLang.IT[i],
        ru: byLang.RU[i],
        zh: byLang.ZH[i],
      },
    }));
  },
} satisfies Leaderboard;
