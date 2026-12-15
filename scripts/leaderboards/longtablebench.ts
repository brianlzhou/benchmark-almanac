import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.638.pdf';

// Table 1 explicitly pins GPT-4o-mini-2024-07-18, GPT-4o-2024-08-06, Claude-3.5-sonnet-20241022,
// and Gemini-2.0-flash-thinking-exp-01-21. DeepSeek-V3, DeepSeek-R1, and Gemini-2.0-flash have no
// date stamps in the paper, so guardSnapshot keeps them unmatched.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Qwen3-4B': { model: 'Qwen3-4B', setting: 'non-thinking' },
  'Qwen3-8B': { model: 'Qwen3-8B', setting: 'non-thinking' },
  'Qwen3-14B': { model: 'Qwen3-14B', setting: 'non-thinking' },
  'Qwen3-30B-A3B': { model: 'Qwen3-30B-A3B', setting: 'non-thinking' },
  'Qwen3-32B': { model: 'Qwen3-32B', setting: 'non-thinking' },
  'Qwen3-4B-thinking': { model: 'Qwen3-4B', setting: 'thinking' },
  'Qwen3-8B-thinking': { model: 'Qwen3-8B', setting: 'thinking' },
  'Qwen3-14B-thinking': { model: 'Qwen3-14B', setting: 'thinking' },
  'Qwen3-30B-A3B-thinking': { model: 'Qwen3-30B-A3B', setting: 'thinking' },
  'Qwen3-32B-thinking': { model: 'Qwen3-32B', setting: 'thinking' },
  'Mistral-Small-3.1-24B-Instruct-2503': { model: 'Mistral Small 3.1' },
  'Ministral-8B-Instruct-2410': { model: 'Ministral 8B' },
  'Mistral-Nemo-Instruct-2407': { model: 'Mistral NeMo' },
  'Mistral-Large-Instruct-2411': { model: 'Mistral Large 2 (Nov 2024)' },
  'Phi-4-mini-instruct': { model: 'Phi-4 Mini' },
  'Qwen2.5-3B-Instruct': { model: 'Qwen2.5-3B' },
  'Qwen2.5-14B-Instruct': { model: 'Qwen2.5-14B' },
  'Claude-3.5-sonnet-20241022': { model: 'Claude 3.5 Sonnet (October 2024)' },
  'Gemini-2.0-flash-thinking-exp-01-21': { model: 'Gemini 2.0 Flash Thinking (Jan 2025)' },
};

const board: Leaderboard = {
  benchmark: 'longtablebench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.638/',
  feed: FEED,
  terms: 'Table 1 from the LongTableBench Findings of EMNLP 2025 paper (2025.findings-emnlp.638, ACL Anthology, CC BY 4.0).',
  headline: 'Overall task-aggregated F1 (%) across all 5,950 LongTableBench instances (matching the mean across 8K, 32K, and 128K lengths) from Table 1, with task categories, table formats, and context lengths in parts.',
  parts: {
    em: { name: 'Entity Matching (EM)', group: 'Task' },
    bcf: { name: 'Basic Cell Lookup (BCF)', group: 'Task' },
    fcm: { name: 'Fact Checking and Math (FCM)', group: 'Task' },
    fr: { name: 'Formula Reasoning (FR)', group: 'Task' },
    ekf: { name: 'External Knowledge Fusion (EKF)', group: 'Task' },
    ini: { name: 'Implicit Numerical Inference (INI)', group: 'Task' },
    md: { name: 'Markdown', group: 'Format' },
    html: { name: 'HTML', group: 'Format' },
    json: { name: 'JSON', group: 'Format' },
    sql: { name: 'SQL', group: 'Format' },
    xml: { name: 'XML', group: 'Format' },
    latex: { name: 'LaTeX', group: 'Format' },
    csv: { name: 'CSV', group: 'Format' },
    len8k: { name: '8K Context', group: 'Context length' },
    len32k: { name: '32K Context', group: 'Context length' },
    len128k: { name: '128K Context', group: 'Context length' },
  },
  stats: {
    formatAvg: { name: 'Format-Averaged F1', unit: '%', better: 'higher' },
    formatRange: { name: 'Normalized Format Range', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Task Category\s+Format Variation\s+Context Length/, /Table 1:\s*Representative results on LongTableBench/, 14000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.trim().match(/^([A-Za-z][A-Za-z0-9._-]+)\s+((?:\d+\.\d+\s+){18}\d+\.\d+)$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (isRefRow(rawName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 19 || nums.some((n) => !Number.isFinite(n))) continue;
      const mapped = MODEL_MAP[rawName];
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(rawName),
        ...(mapped?.setting ? { setting: mapped.setting } : {}),
        score: nums[6],
        metrics: {
          em: nums[0],
          bcf: nums[1],
          fcm: nums[2],
          fr: nums[3],
          ekf: nums[4],
          ini: nums[5],
          md: nums[7],
          html: nums[8],
          json: nums[9],
          sql: nums[10],
          xml: nums[11],
          latex: nums[12],
          csv: nums[13],
          formatAvg: nums[14],
          formatRange: nums[15],
          len8k: nums[16],
          len32k: nums[17],
          len128k: nums[18],
        },
      });
    }
    if (rows.length < 50) throw new Error(`longtablebench: expected >=50 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
