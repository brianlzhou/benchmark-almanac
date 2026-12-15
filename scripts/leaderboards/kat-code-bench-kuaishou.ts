import type { Leaderboard, LeaderboardRow } from './types.ts';
import { verifyCardTable } from '../lib/boards/verified-card-table.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// HTML table 1 Row 8 and header 0. KAT-Code-Bench evaluation settings footnote. Figure #S6.T4 Table 4, span.ltx_tr indices 0 and 13. Section 6, evaluation protocol, paragraph S6.p1.1.

const rows: LeaderboardRow[] = [
  {"harness": "Claude Code 2.1.195", "model": "KAT-Coder-V2.5-Dev", "score": 46.21, "setting": "Dev card · pass@1, temperature 1.0, top_p 0.95, 256k context"},
  {"harness": "Claude Code", "model": "KAT Coder V2.5", "score": 53.1, "setting": "KAT-Coder-V2.5 report"},
];

const board: Leaderboard = {
  benchmark: "kat-code-bench-kuaishou",
  url: "https://arxiv.org/abs/2607.05471",
  feed: "https://arxiv.org/html/2607.05471",
  terms: "Kuaishou publishes the comparisons in its KAT-Coder-V2.5 report and its KAT-Coder-V2.5-Dev model card.",
  static: "paper",
  headline: "Kuaishou reports two KAT Code Bench comparisons using Claude Code. Only the Dev card specifies the harness version and decoding settings.",
  reference: ["Claude Code", "Claude Code 2.1.195"],
  async fetch() {
    await paperChartRows(board.feed, "1d83c724470bb9ca48952055f9f34c500ed80613006683d723e918a6418fb1c3", []);
    await verifyCardTable("https://huggingface.co/Kwaipilot/KAT-Coder-V2.5-Dev", "KAT-Code-Bench", "KAT-Code-Bench: agent=claude_code@2.1.195, pass@k=1, temperature=1.0, top_p=0.95, 256k ctx.", "cca3a37b26e578983108b32b7479743cbbff757f00b3b2eb1dcb98a9c5667c04");
    return structuredClone(rows);
  },
};
export default board;
