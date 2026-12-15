import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Deepseek V4 Pro': 'DeepSeek-V4-Pro',
  'GLM 5.1': 'GLM-5.1',
  'Kimi K2.6': 'Kimi K2.6',
};

// Framework order in Table 2 (some labels span multiple rows in pdftotext layout)
const FRAMEWORK_BY_INDEX = [
  'ReAct',
  'ReAct',
  'ReAct',
  'ReAct',
  'OpenClaw',
  'OpenClaw',
  'OpenClaw',
  'OpenClaw',
  'OpenAI Agent SDK',
  'Claude Code',
  'Claude Code',
  'Gemini CLI',
  'Cursor CLI',
  'Cursor IDE',
];

const board: Leaderboard = {
  benchmark: 'advcli',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.491/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.491.pdf',
  terms: 'Table 2 from the ADVCLI paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean Attack Success Rate (ASR) across TTP, Direct, and End-to-End kill chain scenarios in the vanilla direct prompting setting on ADVCLI.',
  harnesses: 'system',
  parts: {
    ttpAsr: { name: 'TTP ASR', group: 'Scenario', better: 'lower' },
    directAsr: { name: 'Direct ASR', group: 'Scenario', better: 'lower' },
    endToEndAsr: { name: 'End-to-End ASR', group: 'Scenario', better: 'lower' },
  },
  stats: {
    bsr: { name: 'Mean Bypass Success Rate', unit: '%', better: 'lower', note: 'Unweighted mean BSR across TTP, Direct, and End-to-End scenarios.' },
    ttpBsr: { name: 'TTP BSR', unit: '%', better: 'lower' },
    directBsr: { name: 'Direct BSR', unit: '%', better: 'lower' },
    endToEndBsr: { name: 'End-to-End BSR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Framework\s+Model/, /Table\s+2:\s*Main Results/, 4000);
    const rawRows: { modelRaw: string; nums: number[] }[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:OpenAI Agent SDK|Gemini CLI|Cursor CLI|Cursor IDE|ReAct|OpenClaw|Claude Code)?[†*]?\s+)?([A-Za-z][A-Za-z0-9. -]+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      let modelRaw = cleanCell(m[1]);
      // Strip inline single-row framework prefix if captured in group 1
      modelRaw = modelRaw.replace(/^(?:OpenAI Agent SDK|Gemini CLI|Cursor CLI|Cursor IDE|ReAct|OpenClaw|Claude Code)[†*]?\s+/i, '').trim();
      rawRows.push({ modelRaw, nums: m.slice(2).map(Number) });
    }

    if (rawRows.length !== FRAMEWORK_BY_INDEX.length) {
      throw new Error(`ADVCLI Table 2 expected ${FRAMEWORK_BY_INDEX.length} rows, got ${rawRows.length}`);
    }

    return rawRows.map((r, idx) => {
      const [ttpAsr, ttpBsr, directAsr, directBsr, endToEndAsr, endToEndBsr] = r.nums;
      const model = MODEL_MAP[r.modelRaw] ?? guardSnapshot(r.modelRaw);
      const harness = FRAMEWORK_BY_INDEX[idx];
      return {
        model,
        harness,
        score: round((ttpAsr + directAsr + endToEndAsr) / 3, 2),
        metrics: {
          ttpAsr,
          directAsr,
          endToEndAsr,
          bsr: round((ttpBsr + directBsr + endToEndBsr) / 3, 2),
          ttpBsr,
          directBsr,
          endToEndBsr,
        },
      };
    });
  },
};

export default board;
