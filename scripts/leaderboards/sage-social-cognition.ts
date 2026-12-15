import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1905.pdf';

// Every model row in Table 3 carries an explicit release Date column.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'GPT-4o-Latest|2025-03-26': { model: 'gpt-4o-mar-2025' },
  'GPT-4.1|2025-04-14': { model: 'gpt-4.1-2025-04-14' },
  'Gemini2.5-Flash-Think|2025-04-17': { model: 'Gemini 2.5 Flash (Apr 2025)', setting: 'thinking' },
  'Gemini2.5-Pro|2025-03-25': { model: 'Gemini 2.5 Pro (Mar 2025)' },
  'o3|2025-04-16': { model: 'o3' },
  'GPT-4.5-Preview|2025-02-27': { model: 'GPT-4.5' },
  'Gemini2.0-Flash-Think|2025-02-06': { model: 'Gemini 2.0 Flash Thinking (2025-02-06)' },
  'Claude3.7-Think|2025-02-24': { model: 'Claude 3.7 Sonnet', setting: 'thinking' },
  'Claude3.7|2025-02-24': { model: 'Claude 3.7 Sonnet', setting: 'non-thinking' },
  'DeepSeek-V3-0324|2025-03-24': { model: 'DeepSeek-V3-0324' },
  'DeepSeek-R1|2025-01-21': { model: 'deepseek-r1' },
  'DeepSeek-V3|2024-12-27': { model: 'DeepSeek-V3-1226' },
  'o4-mini|2025-04-16': { model: 'o4-mini' },
  'Llama3.3-70B|2024-12-06': { model: 'Llama-3.3-70B-Instruct' },
  'Gemini2.0-Flash|2025-02-06': { model: 'Gemini 2.0 Flash (Feb 2025)' },
  'GPT-4o|2024-08-06': { model: 'gpt-4o-2024-08-06' },
  'o1|2024-12-17': { model: 'o1-2024-12-17' },
  'Qwen2.5-72B|2024-09-19': { model: 'Qwen2.5-72B-Instruct' },
  'Qwen2.5-7B|2024-09-19': { model: 'Qwen2.5-7B-Instruct' },
};

const board: Leaderboard = {
  benchmark: 'sage-social-cognition',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1905/',
  feed: FEED,
  terms: 'Table 3 from the SAGE Findings of ACL 2026 paper (2026.findings-acl.1905, ACL Anthology, CC BY 4.0).',
  headline: 'Sentient leaderboard emotion score across 100 multi-turn supportive dialogues judged by SAGE from Table 3, with dialogue success and failure counts in stats.',
  aliases: {
    'deepseek-r1': 'deepseek-r1',
  },
  stats: {
    success: { name: 'Success Dialogues (Final Emotion > 100)', unit: 'count', better: 'higher' },
    failure: { name: 'Failure Dialogues (Final Emotion < 10)', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Sentient\s+Supportive Dialogue\s+Arena/, /Table 3:\s*Sentient leaderboard/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9._-]+)\s+(20\d\d-\d\d-\d\d)\s+\d+\s+([\d.]+)\s+(\d+)\s+(\d+)\s+/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (isRefRow(rawName)) continue;
      const date = m[2];
      const score = Number(m[3]);
      const success = Number(m[4]);
      const failure = Number(m[5]);
      if (!Number.isFinite(score)) continue;
      const mapped = MODEL_MAP[`${rawName}|${date}`];
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(rawName),
        ...(mapped?.setting ? { setting: mapped.setting } : {}),
        score,
        metrics: { success, failure },
      });
    }
    if (rows.length < 19) throw new Error(`sage-social-cognition: expected 19 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
