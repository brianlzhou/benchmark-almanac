// Afri-MCQA evaluates multimodal LLMs on 7,500 culturally grounded multiple-choice VQA items across 15 African languages.
// Table 6 reports Location/Language Aware Native Text MC-VQA accuracy per language and overall average across all 7 models;
// Tables 5, 7, 8, and 13 report English text, image-only text, and audio MC-VQA tracks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  guardSnapshot,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1869.pdf';

const TEXT_MODELS = [
  'Gemma-3-12B-IT',
  'Gemma-3-27B-IT',
  'Gemma-3n-E2B-IT',
  'Gemma-3n-E4B-IT',
  'Qwen2.5-Omni-3B',
  'Qwen2.5-Omni-7B',
  guardSnapshot('Gemini 2.5 Pro'),
] as const;

const AUDIO_MODELS = [
  'Gemma-3n-E2B-IT',
  'Gemma-3n-E4B-IT',
  'Qwen2.5-Omni-3B',
  'Qwen2.5-Omni-7B',
  guardSnapshot('Gemini 2.5 Pro'),
] as const;

const LANG_MAP: Record<string, string> = {
  'Ethiopia-amh': 'amh',
  'Nigeria-hau': 'hau',
  'Nigeria-ibo': 'ibo',
  'Uganda-lug': 'lug',
  'Ethiopia-orm': 'orm',
  'Rwanda-kin': 'kin',
  'Kenya-kik': 'kik',
  'Somali-som': 'som',
  'Eritrea-tir': 'tir',
  'Ghana-twi': 'twi',
  'Nigeria-yor': 'yor',
  'Botswana-tsn': 'tsn',
  'Malawi-nya': 'nya',
  'S.Africa-zul': 'zul',
  'Lesotho-sot': 'sot',
};

function parseAvgLine(section: string, expectedCount: number): number[] {
  const m = section.match(/^\s*Average\s+(.+)$/m);
  if (!m) throw new Error('afri-mcqa: Average row not found');
  const cleaned = m[1].replace(/(\d)\.\s+(\d)/g, '$1.$2');
  const nums = cleaned.trim().split(/\s+/).map(Number).filter(Number.isFinite);
  if (nums.length !== expectedCount) {
    throw new Error(`afri-mcqa: expected ${expectedCount} Average values, got ${nums.length}`);
  }
  return nums;
}

const board: Leaderboard = {
  benchmark: 'afri-mcqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1869/',
  feed: FEED,
  terms: 'Tables 5, 6, 7, 8, and 13 from the Afri-MCQA ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'The paper reports text and audio modalities separately across languages, so the headline is the Table 6 location-aware native text MC-VQA average across all 15 African languages.',
  parts: {
    amh: { name: 'Amharic (Ethiopia)', unit: '%' },
    hau: { name: 'Hausa (Nigeria)', unit: '%' },
    ibo: { name: 'Igbo (Nigeria)', unit: '%' },
    lug: { name: 'Luganda (Uganda)', unit: '%' },
    orm: { name: 'Oromo (Ethiopia)', unit: '%' },
    kin: { name: 'Kinyarwanda (Rwanda)', unit: '%' },
    kik: { name: 'Kikuyu (Kenya)', unit: '%' },
    som: { name: 'Somali (Somalia)', unit: '%' },
    tir: { name: 'Tigrinya (Eritrea)', unit: '%' },
    twi: { name: 'Twi (Ghana)', unit: '%' },
    yor: { name: 'Yoruba (Nigeria)', unit: '%' },
    tsn: { name: 'Setswana (Botswana)', unit: '%' },
    nya: { name: 'Chichewa (Malawi)', unit: '%' },
    zul: { name: 'Zulu (South Africa)', unit: '%' },
    sot: { name: 'Sesotho (Lesotho)', unit: '%' },
  },
  stats: {
    englishTextAcc: {
      name: 'English text MC-VQA',
      unit: '%',
      better: 'higher',
      note: 'Average location-aware English text MC-VQA accuracy across all 15 languages (Table 5).',
    },
    imageOnlyEnglishTextAcc: {
      name: 'Image-only English text MC-VQA',
      unit: '%',
      better: 'higher',
      note: 'Average English text MC-VQA accuracy without location hints (Table 7).',
    },
    imageOnlyNativeTextAcc: {
      name: 'Image-only native text MC-VQA',
      unit: '%',
      better: 'higher',
      note: 'Average native text MC-VQA accuracy without location hints (Table 8).',
    },
    audioEnglishAcc: {
      name: 'English audio MC-VQA',
      unit: '%',
      better: 'higher',
      note: 'Average location-aware African-accented English audio MC-VQA accuracy across 13 languages (Table 13).',
    },
    audioNativeAcc: {
      name: 'Native audio MC-VQA',
      unit: '%',
      better: 'higher',
      note: 'Average location-aware native-language audio MC-VQA accuracy across 15 languages (Table 13).',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec5 = sliceBetween(text, /Country-Lang\s+G-12B\s+G-27B/, /Table 5:\s*Text Prompt/, 4000);
    const sec6 = sliceBetween(text, /Table 5:\s*Text Prompt/, /Table 6:\s*Text Prompt/, 4000);
    const sec7 = sliceBetween(text, /Table 6:\s*Text Prompt/, /Table 7:\s*Prompt - Image only/, 4500);
    const sec8 = sliceBetween(text, /Table 7:\s*Prompt - Image only/, /Table 8:\s*Image only-native/, 4500);
    const sec13 = sliceBetween(text, /Table 12:\s*Image only-native/, /Table 13:\s*Audio-Loc-Lang Aware/, 5000);

    const engTextAvg = parseAvgLine(sec5, 7);
    const natTextAvg = parseAvgLine(sec6, 7);
    const imgEngAvg = parseAvgLine(sec7, 7);
    const imgNatAvg = parseAvgLine(sec8, 7);
    const audioAvg = parseAvgLine(sec13, 10);

    const langScores: Record<string, number>[] = TEXT_MODELS.map(() => ({}));
    for (const line of sec6.split(/\r?\n/)) {
      const m = line.trim().match(/^(\S+)\s+((?:\d+(?:\.\d+)?\s+){6}\d+(?:\.\d+)?)$/);
      if (!m) continue;
      const key = LANG_MAP[m[1]];
      if (!key) continue;
      const vals = m[2].trim().split(/\s+/).map(Number);
      vals.forEach((v, idx) => {
        langScores[idx][key] = v;
      });
    }

    const audioByModel = new Map<string, { audioEnglishAcc: number; audioNativeAcc: number }>();
    AUDIO_MODELS.forEach((m, idx) => {
      audioByModel.set(m, {
        audioEnglishAcc: audioAvg[idx],
        audioNativeAcc: audioAvg[idx + 5],
      });
    });

    const rows: LeaderboardRow[] = TEXT_MODELS.map((model, idx) => ({
      model,
      score: natTextAvg[idx],
      metrics: {
        ...langScores[idx],
        englishTextAcc: engTextAvg[idx],
        imageOnlyEnglishTextAcc: imgEngAvg[idx],
        imageOnlyNativeTextAcc: imgNatAvg[idx],
        ...(audioByModel.get(model) ?? {}),
      },
    }));

    if (rows.length !== 7) throw new Error(`afri-mcqa: expected 7 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
