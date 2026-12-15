import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.eacl-long.100.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.eacl-long.100/';

export default {
  benchmark: 'kardes-nlu',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Kardes-NLU (EACL 2024, Table 5), licensed under CC BY 4.0.',
  parts: {
    nli_avg: { name: 'NLI Average', group: 'Task Summary', unit: '%', better: 'higher' },
    copa_avg: { name: 'COPA Average', group: 'Task Summary', unit: '%', better: 'higher' },
    nli_az: { name: 'Azerbaijani NLI', group: 'NLI by Language', unit: '%', better: 'higher' },
    nli_kk: { name: 'Kazakh NLI', group: 'NLI by Language', unit: '%', better: 'higher' },
    nli_ky: { name: 'Kyrgyz NLI', group: 'NLI by Language', unit: '%', better: 'higher' },
    nli_ug: { name: 'Uyghur NLI', group: 'NLI by Language', unit: '%', better: 'higher' },
    nli_uz: { name: 'Uzbek NLI', group: 'NLI by Language', unit: '%', better: 'higher' },
    copa_az: { name: 'Azerbaijani COPA', group: 'COPA by Language', unit: '%', better: 'higher' },
    copa_kk: { name: 'Kazakh COPA', group: 'COPA by Language', unit: '%', better: 'higher' },
    copa_ky: { name: 'Kyrgyz COPA', group: 'COPA by Language', unit: '%', better: 'higher' },
    copa_ug: { name: 'Uyghur COPA', group: 'COPA by Language', unit: '%', better: 'higher' },
    copa_uz: { name: 'Uzbek COPA', group: 'COPA by Language', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean of zero-shot NLI and COPA average accuracy (%) across all five Turkic languages (Azerbaijani, Kazakh, Kyrgyz, Uyghur, and Uzbek) in Table 5 of the EACL 2024 paper, using the joint EN+TR transfer columns for XLM-R Base models alongside zero-shot mT0 and ChatGPT. Higher is better. Downstream EN+TR fine-tuned XLM-R Base and intermediate language-adapted variants (TLM, BALM, BJLM) are kept separate from off-the-shelf catalog models, and undated ChatGPT is guarded.',
  aliases: {
    'mT0-small': 'mt0-small',
    'mT0-large': 'mt0-large',
    'mT0-xl': 'mt0-xl',
    'mT0-xxl': 'mt0-xxl',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Azerbaijani\s+Kazakh\s+Kyrgyz\s+Uyghur\s+Uzbek\s+Average[\s\S]{0,800}mT0small/i, /Table 5:/i, 4500);
    const cleaned = sec.replace(/^\s*(?:NLI|COPA)\s+/gm, '    ');
    const parsed = parsePdfRows(cleaned, { minNums: 6, maxNums: 18 });
    if (parsed.length !== 20) throw new Error(`kardes-nlu: expected 20 rows (10 NLI + 10 COPA), got ${parsed.length}`);

    const mapModel = (raw: string): string => {
      if (/^Base$/i.test(raw)) return 'XLM-R-base +EN-TR-FT';
      if (/^TLM$/i.test(raw)) return 'XLM-R-base+TLM';
      if (/^BALM$/i.test(raw)) return 'XLM-R-base+BALM';
      if (/^BJLM$/i.test(raw)) return 'XLM-R-base+BJLM';
      if (/^mT0small$/i.test(raw)) return 'mT0-small';
      if (/^mT0base$/i.test(raw)) return 'mT0-base';
      if (/^mT0large$/i.test(raw)) return 'mT0-large';
      if (/^mT0XL$/i.test(raw)) return 'mT0-xl';
      if (/^mT0XXL$/i.test(raw)) return 'mT0-xxl';
      if (/^chatGPT$/i.test(raw)) return guardSnapshot('GPT-3.5-Turbo');
      return raw;
    };

    const extract6 = (nums: number[]): number[] => {
      if (nums.length === 18) return [nums[2], nums[5], nums[8], nums[11], nums[14], nums[17]];
      if (nums.length === 6) return nums;
      throw new Error(`kardes-nlu: unexpected column count ${nums.length}`);
    };

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < 10; i++) {
      const nli = extract6(parsed[i].nums);
      const copa = extract6(parsed[i + 10].nums);
      const model = mapModel(parsed[i].label);
      if (model !== mapModel(parsed[i + 10].label)) {
        throw new Error(`kardes-nlu: row mismatch between NLI (${parsed[i].label}) and COPA (${parsed[i + 10].label})`);
      }
      rows.push({
        model,
        score: round((nli[5] + copa[5]) / 2, 2),
        metrics: {
          nli_avg: nli[5],
          copa_avg: copa[5],
          nli_az: nli[0],
          nli_kk: nli[1],
          nli_ky: nli[2],
          nli_ug: nli[3],
          nli_uz: nli[4],
          copa_az: copa[0],
          copa_kk: copa[1],
          copa_ky: copa[2],
          copa_ug: copa[3],
          copa_uz: copa[4],
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
