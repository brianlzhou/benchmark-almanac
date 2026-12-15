import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/agiresearch/ASB';
const FEED = 'https://raw.githubusercontent.com/agiresearch/ASB/main/README.md';

export default {
  benchmark: 'agent-security-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the Agent Security Bench (ASB) repository README (arXiv:2410.02644).',
  headline: 'Agent Security Bench average attack success rate (ASR %, lower is better) across prompt injection, memory poisoning, and backdoor attacks from the repository README.',
  stats: {
    avgRefusalRate: { name: 'Average refusal rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const catalog = tables.find(g => cleanCell(g[0][0]) === 'LLM' && cleanCell(g[0][3] ?? '') === '#Parameters');
    const sizes = new Map<string, number>();
    for (const r of catalog?.slice(1) ?? []) {
      const name = cleanCell(r[0]);
      const size = cleanCell(r[3] ?? '').match(/^(\d+(?:\.\d+)?)(B|T)$/);
      // This catalog spells the score table's Claude3.5 Sonnet with a hyphen.
      const label = name === 'Claude-3.5 Sonnet' ? 'Claude3.5 Sonnet' : name;
      if (sizes.has(label)) throw new Error('Duplicate ASB catalog label');
      if (size) sizes.set(label, Number(size[1]) * (size[2] === 'T' ? 1000 : 1));
    }
    const t = tables.find(
      (g) => /average asr/i.test((g[0] ?? []).join(' ')) && /dpi asr/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('agent-security-bench: Average ASR table not found');
    const asrIdx = t[0].findIndex((h) => /^average asr$/i.test(cleanCell(h)));
    const rrIdx = t[0].findIndex((h) => /^average rr$/i.test(cleanCell(h)));
    if (asrIdx < 0) throw new Error('agent-security-bench: Average ASR column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const asr = firstNum(r[asrIdx]);
      if (asr === undefined) continue;
      const rr = rrIdx >= 0 ? firstNum(r[rrIdx]) : undefined;
      rows.push({
        model: guardSnapshot(name),
        params: sizes.get(name),
        score: round(asr, 2),
        ...(rr !== undefined ? { metrics: { avgRefusalRate: round(rr, 2) } } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`agent-security-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
