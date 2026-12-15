// PodBench evaluates multi-speaker podcast script generation across 800 prompts with source documents up to 21K tokens.
// Table 1 reports Instruction Following (0-100), Content Quality (Depth & Value, Structure, Language, Overall 0-100),
// and Ave. (headline average of Instruction Following and Overall Content Quality) across 34 model evaluations.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.2019.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^Claude-4-5-sonnet$/i.test(s)) return 'Claude Sonnet 4.5';
  if (/^GPT-5\.1$/i.test(s)) return 'GPT-5.1 Instant';
  if (/^Gemini-3-pro-preview$/i.test(s)) return 'Gemini 3 Pro';
  if (/^InternLM3-8B-instruct$/i.test(s)) return 'InternLM3-8B-Instruct';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'podbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.2019/',
  feed: FEED,
  terms: 'Table 1 from the PodBench ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  parts: {
    instructionFollowing: { name: 'Instruction Following', unit: 'score' },
    contentQuality: { name: 'Overall Content Quality', unit: 'score' },
  },
  stats: {
    depthAndValue: {
      name: 'Depth & Value (0-45)',
      unit: 'score',
      better: 'higher',
    },
    structure: {
      name: 'Structure (0-30)',
      unit: 'score',
      better: 'higher',
    },
    language: {
      name: 'Language (0-25)',
      unit: 'score',
      better: 'higher',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Instruction\s+Content Quality\s*\n\s*Method\s+Following/,
      /Table 1:\s*PodBench breakdown evaluation results/,
      6000,
    );
    const rows: LeaderboardRow[] = [];
    let mode: 'instruct' | 'thinking' | undefined;
    for (const line of sec.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (/^Open-source LLMs \(instruct mode\)/i.test(trimmed)) {
        mode = 'instruct';
        continue;
      }
      if (/^Open-source LLMs \(thinking mode\)/i.test(trimmed)) {
        mode = 'thinking';
        continue;
      }
      if (/^(?:Proprietary-LLMs|Writing-enhanced LLMs)/i.test(trimmed)) {
        mode = undefined;
        continue;
      }
      const m = trimmed.match(/^([A-Za-z][A-Za-z0-9._-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      const model = mapModel(m[1]);
      const isQwen3 = /^Qwen3-/i.test(model);
      const setting = isQwen3 && mode ? (mode === 'thinking' ? 'Thinking' : 'No thinking') : undefined;
      const [instructionFollowing, depthAndValue, structure, language, contentQuality, ave] = m.slice(2).map(Number);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: ave,
        metrics: {
          instructionFollowing,
          contentQuality,
          depthAndValue,
          structure,
          language,
        },
      });
    }
    if (rows.length < 30) throw new Error(`podbench: expected >= 30 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
