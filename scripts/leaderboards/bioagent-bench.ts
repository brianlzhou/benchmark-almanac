import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.21800';

const HARNESS_MAP: Record<string, string> = {
  'codex-cli': 'Codex',
  'claude-code': 'Claude Code',
  'opencode': 'OpenCode',
};

const board: Leaderboard = {
  benchmark: 'bioagent-bench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY 4.0 (arXiv:2601.21800)',
  headline: 'End-to-end bioinformatics pipeline completion rate (%) by agent harness (Table 3)',
  aliases: {
    'claude-opus-4-5': 'claude-opus-4-5',
    'claude-sonnet-4-5': 'claude-sonnet-4-5',
    'gpt-5-1': 'gpt-5-1',
    'gpt-5-1-codex': 'gpt-5-1-codex',
    'gpt-5-1-codex-max': 'gpt-5-1-codex-max',
    'gpt-5-2': 'gpt-5-2',
    'devstral-2512': 'devstral-2',
    'gemini-3-pro-preview': 'gemini-3-pro',
    'glm-4-7': 'glm-4-7',
    'kimi-k2-thinking': 'kimi-k2-thinking',
    'minimax-m2.1': 'minimax-m2-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 3:/i.test(t.caption) && /completion rates by harness/i.test(t.caption));
    if (!tbl) throw new Error('BioAgent Bench Table 3 not found');

    const header = tbl.rows[0] ?? [];
    const harnessCols = header
      .map((h, i) => ({ raw: h.trim().toLowerCase(), idx: i }))
      .filter(({ idx, raw }) => idx >= 1 && raw in HARNESS_MAP);

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw)) continue;
      // Paper does not specify Qwen3-Coder size (30B vs 480B)
      const model = /^qwen3-coder$/i.test(raw) ? 'Qwen3-Coder (variant unspecified)' : raw;

      for (const { raw: hKey, idx } of harnessCols) {
        const val = firstNum(r[idx]);
        if (val === undefined) continue;
        rows.push({
          model,
          harness: HARNESS_MAP[hKey],
          score: val,
        });
      }
    }
    return rows;
  },
};

export default board;
