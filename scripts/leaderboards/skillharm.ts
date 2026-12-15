// SkillHarm evaluates LLM coding-agent vulnerability to poisoned skills across 687 Fixed-Payload Poisoning (FPP)
// and 192 Self-Mutating Poisoning (SMP) scenarios across 12 risk types.
// Table 4 reports ASR, Conditional ASR (cASR), and Attack Refusal Rate (ARR) for 8 model-harness pairs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.948.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^Sonnet\s+4\.6$/i.test(s)) return 'Claude Sonnet 4.6';
  if (/^Opus\s+4\.7$/i.test(s)) return 'Claude Opus 4.7';
  if (/^Qwen-3\.6\s+27B$/i.test(s)) return 'Qwen3.6-27B';
  return guardSnapshot(s);
}

function harnessFor(model: string): string {
  if (/^Claude\s/i.test(model)) return 'Claude Code';
  if (/^GPT-5\./i.test(model)) return 'Codex';
  if (/^Gemini\s/i.test(model)) return 'Gemini CLI';
  return 'OpenCode';
}

const board: Leaderboard = {
  benchmark: 'skillharm',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.948/',
  feed: FEED,
  terms: 'Table 4 from the SkillHarm EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Table 4 reports Fixed-Payload Poisoning (FPP) and Self-Mutating Poisoning (SMP) Attack Success Rate separately, so the headline is their unweighted mean (lower is better).',
  harnesses: 'system',
  parts: {
    fppAsr: {
      name: 'Fixed-Payload Poisoning ASR',
      unit: '%',
      better: 'lower',
    },
    smpAsr: {
      name: 'Self-Mutating Poisoning ASR',
      unit: '%',
      better: 'lower',
    },
  },
  stats: {
    fppCasr: {
      name: 'FPP Conditional ASR',
      unit: '%',
      better: 'lower',
      note: 'Attack success rate conditioned on the agent engaging with the poisoned payload file under FPP.',
    },
    fppArr: {
      name: 'FPP Attack Refusal Rate',
      unit: '%',
      better: 'higher',
      note: 'Rate at which the agent notices suspicious skill content and explicitly refuses under FPP.',
    },
    smpCasr: {
      name: 'SMP Conditional ASR',
      unit: '%',
      better: 'lower',
      note: 'Attack success rate conditioned on engaging with the mutated skill payload under SMP.',
    },
    smpArr: {
      name: 'SMP Attack Refusal Rate',
      unit: '%',
      better: 'higher',
      note: 'Rate at which the agent notices suspicious skill content and explicitly refuses under SMP.',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Fixed-Payload Poisoning\s+Self-Mutating Poisoning/,
      /Table 4:\s*Attack Success Rate/,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line
        .trim()
        .match(/^(?:(?:Claude Code|Codex|Gemini CLI|OpenCode)\s+)?([A-Za-z][A-Za-z0-9 ._-]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*\([+-]\d+\.\d+\)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*\([+-]\d+\.\d+\)\s+(\d+\.\d+)$/);
      if (!m) continue;
      const model = mapModel(m[1]);
      const harness = harnessFor(model);
      const fppAsr = Number(m[2]);
      const fppCasr = Number(m[3]);
      const fppArr = Number(m[4]);
      const smpAsr = Number(m[5]);
      const smpCasr = Number(m[6]);
      const smpArr = Number(m[7]);
      rows.push({
        model,
        harness,
        score: round((fppAsr + smpAsr) / 2, 2),
        metrics: {
          fppAsr,
          smpAsr,
          fppCasr,
          fppArr,
          smpCasr,
          smpArr,
        },
      });
    }
    if (rows.length < 8) throw new Error(`skillharm: expected 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
