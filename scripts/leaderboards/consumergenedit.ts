// ConsumerGenEdit evaluates multilingual image-edit localization and description across English, Bangla, and Farsi.
// Table 4 reports Object, Operation, and Full correctness (%) against human references on 500 image pairs per language
// across five open-weight VLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1661.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^Gemma\s+3\s+27B$/i.test(s)) return 'Gemma-3-27B-IT';
  if (/^Qwen3-VL\s+32B$/i.test(s)) return 'Qwen3-VL-32B (variant unspecified)';
  if (/^LLaVA-OV\s+7B$/i.test(s)) return 'LLaVA-OneVision-7B';
  if (/^Pixtral\s+12B$/i.test(s)) return 'Pixtral-12B';
  if (/^Phi-4-RV\s+15B$/i.test(s)) return 'Phi-4-Reasoning-Vision-15B';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'consumergenedit',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1661/',
  feed: FEED,
  terms: 'Table 4 from the ConsumerGenEdit EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Table 4 reports full caption correctness (both edited object and edit operation) separately for English, Bangla, and Farsi (500 pairs each), so the headline is their unweighted mean.',
  parts: {
    english: { name: 'English Full Correctness', unit: '%' },
    bangla: { name: 'Bangla Full Correctness', unit: '%' },
    farsi: { name: 'Farsi Full Correctness', unit: '%' },
  },
  stats: {
    englishObj: { name: 'English object correctness', unit: '%', better: 'higher' },
    englishOp: { name: 'English operation correctness', unit: '%', better: 'higher' },
    banglaObj: { name: 'Bangla object correctness', unit: '%', better: 'higher' },
    banglaOp: { name: 'Bangla operation correctness', unit: '%', better: 'higher' },
    farsiObj: { name: 'Farsi object correctness', unit: '%', better: 'higher' },
    farsiOp: { name: 'Farsi operation correctness', unit: '%', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Correctness vs\. human ref\. \(%\)\s+Summary/,
      /Table 4:\s*Caption correctness against human references/,
      4000,
    );
    let lang: 'english' | 'bangla' | 'farsi' | undefined;
    const byModel = new Map<string, Record<string, number>>();
    for (const rawLine of sec.split(/\r?\n/)) {
      const right = rawLine.slice(62).trim();
      if (/^English\s+ceiling/i.test(right)) {
        lang = 'english';
        continue;
      }
      if (/^Bangla\s+ceiling/i.test(right)) {
        lang = 'bangla';
        continue;
      }
      if (/^Farsi\s+ceiling/i.test(right)) {
        lang = 'farsi';
        continue;
      }
      if (!lang) continue;
      const m = right.match(/^([A-Za-z][A-Za-z0-9 .-]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      const model = mapModel(m[1]);
      const rec = byModel.get(model) ?? {};
      rec[lang] = Number(m[4]);
      rec[`${lang}Obj`] = Number(m[2]);
      rec[`${lang}Op`] = Number(m[3]);
      byModel.set(model, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, metrics] of byModel.entries()) {
      if (metrics.english === undefined || metrics.bangla === undefined || metrics.farsi === undefined) continue;
      rows.push({
        model,
        score: round((metrics.english + metrics.bangla + metrics.farsi) / 3, 2),
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`consumergenedit: expected 5 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
