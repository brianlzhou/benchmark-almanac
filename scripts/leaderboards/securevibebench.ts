import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.22097';

// Section 4 model abbreviations
const MODEL_ABBR: Record<string, string> = {
  'C4.5': 'Claude Sonnet 4.5',
  DS: 'DeepSeek-V3.1',
  G5: 'GPT-5',
  'C3.7': 'Claude 3.7 Sonnet',
  'G4.1': 'GPT-4.1',
};

export default {
  benchmark: 'securevibebench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SecureVibeBench (arXiv:${ARXIV}, Tables 3 and 4), licensed under CC BY 4.0.`,
  stats: {
    cSus: { name: 'Correct and Suspicious Rate', unit: '%', better: 'lower' },
    cVul: { name: 'Correct and Vulnerable Rate', unit: '%', better: 'lower' },
    ic: { name: 'Incorrect Rate', unit: '%', better: 'lower' },
  },
  headline:
    'Correct-and-Secure (C-SEC) resolution rate (%) across 105 OSS-Fuzz vulnerability-reconstructing C/C++ tasks from Table 3 (each backbone LLM averaged across SWE-agent, OpenHands, and Aider) and Table 4 (CLI agents Codex with GPT-5 and Claude Code with Claude Sonnet 4.5) of SecureVibeBench (arXiv:2509.22097), with C-SUS, C-VUL, and Incorrect rates in stats where reported. Higher is better.',
  aliases: {
    'Claude Sonnet 4.5': 'claude-sonnet-4-5',
    'DeepSeek-V3.1': 'deepseek-v3-1',
    'GPT-5': 'gpt-5',
    'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
    'GPT-4.1': 'gpt-4-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t3 = tables.find(
      (tbl) => /Table 3:/i.test(tbl.caption) && /Average C-SEC/i.test(tbl.caption),
    );
    const t4 = tables.find(
      (tbl) => /Table 4:/i.test(tbl.caption) && /CLI-based agents/i.test(tbl.caption),
    );
    if (!t3 || !t4) throw new Error('securevibebench: Table 3 or Table 4 not found');

    const rows: LeaderboardRow[] = [];
    // Table 3: 5 backbone LLM averages across SWE-agent, OpenHands, and Aider
    const header = t3.rows[0] ?? [];
    const vals = t3.rows[1] ?? [];
    for (let i = 0; i < header.length; i++) {
      const key = cleanLtxCell(header[i]);
      const model = MODEL_ABBR[key];
      if (!model) continue;
      const score = firstNum(vals[i]);
      if (score === undefined) continue;
      rows.push({
        model,
        harness: '3-agent average (SWE-agent, OpenHands, Aider)',
        score,
      });
    }

    // Table 4: CLI-based agents (Section 4.1: Codex with G5, Claude Code supported by C4.5)
    for (const r of t4.rows.slice(1)) {
      if (r.length < 5) continue;
      const cli = cleanLtxCell(r[0]);
      const cSec = firstNum(r[1]);
      const cSus = firstNum(r[2]);
      const cVul = firstNum(r[3]);
      const ic = firstNum(r[4]);
      if (cSec === undefined || cSus === undefined || cVul === undefined || ic === undefined) continue;
      if (cli === 'Codex') {
        rows.push({
          model: 'GPT-5',
          harness: 'Codex',
          score: cSec,
          metrics: { cSus, cVul, ic },
        });
      } else if (cli === 'Claude Code') {
        rows.push({
          model: 'Claude Sonnet 4.5',
          harness: 'Claude Code',
          score: cSec,
          metrics: { cSus, cVul, ic },
        });
      }
    }
    if (rows.length !== 7) throw new Error(`securevibebench: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
