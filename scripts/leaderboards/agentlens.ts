import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact model and serving specs from Table 9 (Appendix D)
const MODEL_SPEC: Record<string, { model: string; setting?: string; trials?: number }> = {
  'Opus 4.7 (xhigh)': { model: 'Claude Opus 4.7', setting: 'xhigh' },
  'Opus 4.7': { model: 'Claude Opus 4.7', setting: 'high' },
  'Sonnet 4.6': { model: 'Claude Sonnet 4.6', setting: 'high' },
  'Haiku 4.5': { model: 'Claude Haiku 4.5', setting: 'high' },
  'GPT-5.5': { model: 'GPT-5.5', setting: 'high' },
  'GLM-5.1 self-hosted': { model: 'GLM-5.1-AWQ', setting: 'self-hosted, thinking enabled', trials: 5 },
  'DeepSeek V4 Flash': { model: 'DeepSeek V4 Flash', setting: 'high' },
  'DeepSeek V4 Pro': { model: 'DeepSeek V4 Pro', setting: 'high' },
  'GLM-5.1': { model: 'GLM-5.1', setting: 'high' },
  'Gemini 3.1 Pro Preview': { model: 'Gemini 3.1 Pro', setting: 'high' },
  'Gemini 3 Flash': { model: 'Gemini 3 Flash', setting: 'high' },
  'MiniMax 2.7': { model: 'MiniMax M2.7', setting: 'high' },
  'Qwen 3.6 Plus': { model: 'Qwen 3.6 Plus', setting: 'high' },
  'Mimo V2.5 Pro': { model: 'MiMo-V2.5-Pro', setting: 'high' },
  'Kimi K2.6': { model: 'Kimi K2.6', setting: 'high' },
};

const board: Leaderboard = {
  benchmark: 'agentlens',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-industry.94/',
  feed: 'https://aclanthology.org/2026.emnlp-industry.94.pdf',
  terms: 'Tables 6 and 9 from the AgentLens paper in EMNLP 2026 Industry Track (CC BY 4.0).',
  headline: 'Composite Quality Index (QI, 0 to 100 scale) on the 32-trajectory Java coding-assistant benchmark judged by GPT-5.4 from Table 6.',
  harnesses: 'system',
  stats: {
    formalPass: { name: 'Formal Verification Pass Rate', unit: '%', better: 'higher', note: 'Formal verifier pass rate (F) from Table 6.' },
    endResult: { name: 'End Result', unit: 'score', better: 'higher', note: 'LLM-judge End Result score (E) from Table 6.' },
    instrCompliance: { name: 'Instruction Compliance', unit: 'score', better: 'higher', note: 'LLM-judge Instruction Compliance score (I) from Table 6.' },
    pitfalls: { name: 'Pitfalls', unit: 'score', better: 'higher', note: 'LLM-judge Pitfalls score (Pi) from Table 6.' },
    pleasantness: { name: 'Pleasantness', unit: 'score', better: 'higher', note: 'LLM-judge Pleasantness score (Pl) from Table 6.' },
    toolCalls: { name: 'Tool Calls', unit: 'score', better: 'higher', note: 'LLM-judge Tool Calls score (T) from Table 6.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+QI\s+F\s+E\s+I\s+Pi\s+Pl\s+T/, /Table\s+6:\s*Leaderboard on the 32-trajectory/, 5000);
    let harness = 'Claude Code';
    const out: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      // Table 6 sits in the right column of a 2-column page (starts around col 56)
      const col = rawLine.length > 56 ? rawLine.slice(55) : rawLine;
      if (/Harness:\s*Claude Code/i.test(col)) {
        harness = 'Claude Code';
        continue;
      }
      if (/Harness:\s*EA\b/i.test(col)) {
        harness = 'Explyt Agent';
        continue;
      }
      const m = col.match(/^\s*([A-Za-z][^0-9\n]*?(?:[0-9.]+(?:\s*(?:\([^)]+\)|self-hosted|Pro Preview|Flash|Plus|Pro))?)?[∗*]?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const key = cleanCell(m[1].replace(/[∗*]+$/g, ''));
      const spec = MODEL_SPEC[key];
      const model = spec ? spec.model : guardSnapshot(key);
      out.push({
        model,
        harness,
        ...(spec?.setting ? { setting: spec.setting } : {}),
        ...(spec?.trials ? { trials: spec.trials } : {}),
        score: Number(m[2]),
        metrics: {
          formalPass: Number(m[3]),
          endResult: Number(m[4]),
          instrCompliance: Number(m[5]),
          pitfalls: Number(m[6]),
          pleasantness: Number(m[7]),
          toolCalls: Number(m[8]),
        },
      });
    }
    if (out.length !== 17) throw new Error(`agentlens: expected 17 rows, got ${out.length}`);
    return out;
  },
};

export default board;
