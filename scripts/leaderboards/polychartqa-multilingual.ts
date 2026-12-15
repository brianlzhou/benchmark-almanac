import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.acl-long.2043.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2507.11939';

export default {
  benchmark: 'polychartqa-multilingual',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from PolyChartQA (ACL Anthology 2026.acl-long.2043, Table 3), licensed under CC BY 4.0.',
  parts: {
    en: { name: 'English', group: 'Language', unit: '%', better: 'higher' },
    zh: { name: 'Chinese', group: 'Language', unit: '%', better: 'higher' },
    fr: { name: 'French', group: 'Language', unit: '%', better: 'higher' },
    es: { name: 'Spanish', group: 'Language', unit: '%', better: 'higher' },
    ru: { name: 'Russian', group: 'Language', unit: '%', better: 'higher' },
    ja: { name: 'Japanese', group: 'Language', unit: '%', better: 'higher' },
    ar: { name: 'Arabic', group: 'Language', unit: '%', better: 'higher' },
    ur: { name: 'Urdu', group: 'Language', unit: '%', better: 'higher' },
    hindi: { name: 'Hindi', group: 'Language', unit: '%', better: 'higher' },
    bn: { name: 'Bengali', group: 'Language', unit: '%', better: 'higher' },
  },
  stats: {
    avg_non_en: { name: 'Average (Excluding English)', unit: '%', better: 'higher' },
  },
  headline:
    'Overall type-aware relaxed accuracy (%) across all 10 languages (Avg. w/ EN) on PolyChartQA-Test in Table 3 of ACL Anthology 2026.acl-long.2043. Per Appendix E, open-source models use official Instruct checkpoints and Phi-4 Vision is Phi-4 Multimodal. Undated GPT-4o and Gemini 2.5 Pro checkpoints are guarded.',
  aliases: {
    'InternVL-2.5-2B': 'internvl2-5-2b',
    'InternVL-3-2B': 'internvl3-2b',
    'Qwen2-VL-2B': 'qwen2-vl-2b-instruct',
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    'Phi-3.5-Vision-4.2B': 'phi-3-5-vision-instruct',
    'DeepSeek-VL2-4.5B': 'deepseek-vl2',
    'Phi-4-Multimodal': 'phi-4-multimodal',
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'InternVL-2.5-8B': 'internvl2-5-8b',
    'InternVL-3-8B': 'internvl3-8b',
    'Llama-3.2-Vision-11B': 'llama-3-2-11b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+#Params\s+EN\s+ZH\s+FR\s+ES\s+RU\s+JA\s+AR\s+UR\s+HI\s+BN/i,
      /Table 3:\s*Overall performance on/i,
      7000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(-|\d+(?:\.\d+)?B)\s+((?:\d+\.\d+\s+){11}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]).replace(/\s*\([^)]*\d{4}[a-z]?\)\s*$/i, '').trim();
      const size = m[2].trim();
      const [en, zh, fr, es, ru, ja, ar, ur, hi, bn, avgEn, avgNonEn] = m[3].trim().split(/\s+/).map(Number);

      let model = rawName;
      if (/^Phi-4 Vision$/i.test(rawName)) {
        model = 'Phi-4-Multimodal';
      } else if (/^LLaVA-v1\.6$/i.test(rawName)) {
        model = 'LLaVA-v1.6-7B (backbone unspecified)';
      } else if (size !== '-' && !rawName.endsWith(size)) {
        model = `${rawName}-${size}`;
      }

      rows.push({
        model: guardSnapshot(model),
        score: avgEn,
        metrics: {
          en,
          zh,
          fr,
          es,
          ru,
          ja,
          ar,
          ur,
          hindi: hi,
          bn,
          avg_non_en: avgNonEn,
        },
      });
    }
    if (rows.length !== 26) throw new Error(`polychartqa-multilingual: expected 26 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
