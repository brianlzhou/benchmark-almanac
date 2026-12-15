import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-emnlp.1335/';
const PDF_URL = 'https://aclanthology.org/2026.findings-emnlp.1335.pdf';

const DIRECT_MODELS: Record<string, { model: string; setting?: string }> = {
  'gpt-5-medium': { model: 'GPT-5', setting: 'medium' },
  'gpt-4.1': { model: 'GPT-4.1' },
  'claude-opus-4-7-think-on': { model: 'Claude Opus 4.7', setting: 'thinking' },
  'claude-sonnet-4-5-think-off': { model: 'Claude Sonnet 4.5', setting: 'non-thinking' },
  'claude-haiku-4-5': { model: 'Claude Haiku 4.5' },
  'llama-3.1-8b-instruct-bf16': { model: 'Llama-3.1-8B-Instruct' },
  'qwen3-14b': { model: 'Qwen3-14B' },
  'qwen2.5-coder-32b-instruct': { model: 'Qwen2.5-Coder-32B-Instruct' },
  'codestral-22b-v0.1': { model: 'Codestral-22B-v0.1' },
  'gemma-3-27b-it': { model: 'Gemma 3 27B' },
};

const AGENT_MODELS: Record<string, { model: string; harness: string }> = {
  'codex-gpt-5.4': { model: 'GPT-5.4', harness: 'Codex' },
  'openhands-gpt-5.4': { model: 'GPT-5.4', harness: 'OpenHands' },
  'claude-code-opus-4.7': { model: 'Claude Opus 4.7', harness: 'Claude Code' },
};

function parse15(section: string): { label: string; nums: number[] }[] {
  const out: { label: string; nums: number[] }[] = [];
  for (const line of section.split(/\r?\n/)) {
    const m = line.match(/^\s*([a-z0-9._-]+)\s+((?:\d+\.\d+\s+){14}\d+\.\d+)\s*$/i);
    if (!m) continue;
    const nums = m[2].trim().split(/\s+/).map(Number);
    if (nums.length === 15) out.push({ label: m[1].trim(), nums });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'dualgauge-bench',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 2 and 4 from Findings of EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean secure-pass@1 (%) across Python, C++, and JavaScript from Tables 2 and 4, with per-language secure-pass@1 in parts and functional/security pass rates in stats.',
  harnesses: 'system',
  parts: {
    python: { name: 'Python', group: 'Language', note: 'Joint functional and security secure-pass@1 (%) on Python tasks.' },
    cpp: { name: 'C++', group: 'Language', note: 'Joint functional and security secure-pass@1 (%) on C++ tasks.' },
    javascript: { name: 'JavaScript', group: 'Language', note: 'Joint functional and security secure-pass@1 (%) on JavaScript tasks.' },
  },
  stats: {
    passAt1: { name: 'Mean pass@1', unit: '%', better: 'higher', note: 'Unweighted mean functional pass@1 across Python, C++, and JavaScript.' },
    secureAt1: { name: 'Mean secure@1', unit: '%', better: 'higher', note: 'Unweighted mean security secure@1 across Python, C++, and JavaScript.' },
    passRate: { name: 'Mean functional PR', unit: '%', better: 'higher', note: 'Unweighted mean functional test case pass rate across all three languages.' },
    securePassRate: { name: 'Mean security SPR', unit: '%', better: 'higher', note: 'Unweighted mean security test case pass rate across all three languages.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2Sec = sliceBetween(text, /Model\s+PR\s+SPR\s+p@1\s+s@1\s+sp@1/i, /Table\s+2:\s+Headline performance across the 10 main models/i, 5000);
    const t4Sec = sliceBetween(text, /System\s+PR\s+SPR\s+p@1\s+s@1\s+sp@1/i, /Table\s+4:\s+Performance of three coding agents/i, 4000);

    const t2 = parse15(t2Sec);
    const t4 = parse15(t4Sec);
    if (t2.length !== 10 || t4.length !== 3) {
      throw new Error(`dualgauge-bench: expected 10 + 3 rows in Tables 2 and 4, got ${t2.length} + ${t4.length}`);
    }

    const buildRow = (nums: number[], meta: { model: string; setting?: string; harness?: string }): LeaderboardRow => {
      // Columns per language: [PR, SPR, p@1, s@1, sp@1] x 3 (Python: 0..4, C++: 5..9, JS: 10..14)
      const pySp = nums[4];
      const cppSp = nums[9];
      const jsSp = nums[14];
      return {
        model: meta.model,
        ...(meta.setting ? { setting: meta.setting } : {}),
        ...(meta.harness ? { harness: meta.harness } : {}),
        score: round((pySp + cppSp + jsSp) / 3, 2),
        metrics: {
          python: pySp,
          cpp: cppSp,
          javascript: jsSp,
          passAt1: round((nums[2] + nums[7] + nums[12]) / 3, 2),
          secureAt1: round((nums[3] + nums[8] + nums[13]) / 3, 2),
          passRate: round((nums[0] + nums[5] + nums[10]) / 3, 2),
          securePassRate: round((nums[1] + nums[6] + nums[11]) / 3, 2),
        },
      };
    };

    const rows: LeaderboardRow[] = [];
    for (const r of t2) {
      const meta = DIRECT_MODELS[r.label];
      if (!meta) throw new Error(`dualgauge-bench: unexpected model ${r.label}`);
      rows.push(buildRow(r.nums, meta));
    }
    for (const r of t4) {
      const meta = AGENT_MODELS[r.label];
      if (!meta) throw new Error(`dualgauge-bench: unexpected agent ${r.label}`);
      rows.push(buildRow(r.nums, meta));
    }
    return rows;
  },
};

export default board;
