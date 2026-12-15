import { pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-short.27.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.acl-short.27/';

const LANG_KEYS = ['northern_sami', 'si', 'ta', 'ar', 'br_pt', 'cz', 'ja', 'ko', 'pt', 'ro', 'en', 'es', 'fr'] as const;

export default {
  benchmark: 'musts',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MUSTS (ACL Anthology 2025.acl-short.27, Table 2), licensed under CC BY 4.0.',
  headline:
    'Average Spearman rank correlation (r, higher is better) across all 13 MUSTS languages from Table 2. Masked language models use Smooth Inverse Frequency weighting (with word vector average in stats) and prompted LLMs use the canonical zero-shot prompt (with few-shot variants in stats). Supervised models fine-tuned on MUSTS training data (Sections 3.2.1 and 3.2.2) are kept separate from off-the-shelf unsupervised checkpoints, and ambiguous Mistral-8B-Instruct is kept unaliased.',
  parts: {
    northern_sami: { name: 'Northern Sami', group: 'Low-resource', unit: 'score', better: 'higher' },
    si: { name: 'Sinhala', group: 'Low-resource', unit: 'score', better: 'higher' },
    ta: { name: 'Tamil', group: 'Low-resource', unit: 'score', better: 'higher' },
    ar: { name: 'Arabic', group: 'Mid-resource', unit: 'score', better: 'higher' },
    br_pt: { name: 'Brazilian Portuguese', group: 'Mid-resource', unit: 'score', better: 'higher' },
    cz: { name: 'Czech', group: 'Mid-resource', unit: 'score', better: 'higher' },
    ja: { name: 'Japanese', group: 'Mid-resource', unit: 'score', better: 'higher' },
    ko: { name: 'Korean', group: 'Mid-resource', unit: 'score', better: 'higher' },
    pt: { name: 'Portuguese', group: 'Mid-resource', unit: 'score', better: 'higher' },
    ro: { name: 'Romanian', group: 'Mid-resource', unit: 'score', better: 'higher' },
    en: { name: 'English', group: 'High-resource', unit: 'score', better: 'higher' },
    es: { name: 'Spanish', group: 'High-resource', unit: 'score', better: 'higher' },
    fr: { name: 'French', group: 'High-resource', unit: 'score', better: 'higher' },
  },
  stats: {
    word_vector_avg: { name: 'Word Vector Avg. Spearman', unit: 'score', better: 'higher' },
    fs_en: { name: 'Few-Shot English Spearman', unit: 'score', better: 'higher' },
    fs_mono: { name: 'Few-Shot Monolingual Spearman', unit: 'score', better: 'higher' },
    fs_cot: { name: 'Few-Shot CoT Spearman', unit: 'score', better: 'higher' },
  },
  aliases: {
    'XLM-R Large': 'xlm-r-large',
    RemBERT: 'rembert',
    LaBSE: 'labse',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'NV-Embed-v2': 'nv-embed-v2',
    'gte-Qwen2-7B-instruct': 'gte-qwen2-7b-instruct',
    'gte-Qwen2-1.5B-instruct': 'gte-qwen2-1-5b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Low-resource\s+Mid-resource\s+High-resource/i,
      /Table 2:\s*Spearman \(r\) correlation/i,
      5500,
    );
    const rows: LeaderboardRow[] = [];
    const wvaByModel = new Map<string, number>();
    const llmByModel = new Map<string, LeaderboardRow>();
    let section = '';

    for (const line of sec.split(/\r?\n/)) {
      if (/§3\.1\.1\s+Word Vector Average/i.test(line)) {
        section = 'word-vector-avg';
        continue;
      }
      if (/§3\.1\.2\s+Smooth Inverse Frequency/i.test(line)) {
        section = 'sif';
        continue;
      }
      if (/§3\.1\.3\s+Sentence Encoders/i.test(line)) {
        section = 'sentence-encoder';
        continue;
      }
      if (/§3\.1\.4\s+LLM Prompting/i.test(line)) {
        section = 'llm-prompting';
        continue;
      }
      if (/§3\.1\.5\s+Top LLM-based Encoders/i.test(line)) {
        section = 'unsupervised-encoder';
        continue;
      }
      if (/§3\.2\.1\s+Training Transformers/i.test(line)) {
        section = 'ft-transformer';
        continue;
      }
      if (/§3\.2\.2\s+Training LLM-based Encoders/i.test(line)) {
        section = 'ft-encoder';
        continue;
      }

      const m = line.match(/^\s*([A-Za-z0-9][A-Za-z0-9._\-\s]+?)\s+((?:0\.\d{3}\s+){13}0\.\d{3})\s*$/);
      if (!m || !section) continue;
      const rawLabel = m[1].trim();
      const nums = m[2].trim().split(/\s+/).map(Number);
      const metrics: Record<string, number> = {};
      for (let i = 0; i < LANG_KEYS.length; i++) metrics[LANG_KEYS[i]] = nums[i];

      if (section === 'word-vector-avg') {
        wvaByModel.set(rawLabel, nums[13]);
      } else if (section === 'sif') {
        const wva = wvaByModel.get(rawLabel);
        if (wva !== undefined) metrics.word_vector_avg = wva;
        rows.push({ model: rawLabel, score: nums[13], metrics });
      } else if (section === 'llm-prompting') {
        const pm = rawLabel.match(/^(Llama-3\.1-8B-Instruct|Mistral-8B-Instruct)\s+(ZS|FS-En|FS-Mono|FS-CoT)$/);
        if (!pm) continue;
        const model = pm[1];
        const variant = pm[2];
        if (variant === 'ZS') {
          const row: LeaderboardRow = { model, score: nums[13], metrics };
          rows.push(row);
          llmByModel.set(model, row);
        } else {
          const target = llmByModel.get(model);
          if (!target || !target.metrics) continue;
          if (variant === 'FS-En') target.metrics.fs_en = nums[13];
          else if (variant === 'FS-Mono') target.metrics.fs_mono = nums[13];
          else if (variant === 'FS-CoT') target.metrics.fs_cot = nums[13];
        }
      } else if (section === 'ft-transformer' || section === 'ft-encoder') {
        rows.push({
          model: `${rawLabel} (fine-tuned)`,
          score: nums[13],
          metrics,
        });
      } else {
        rows.push({
          model: rawLabel,
          score: nums[13],
          metrics,
        });
      }
    }

    if (rows.length !== 19) {
      throw new Error(`musts: expected 19 rows in Table 2, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
