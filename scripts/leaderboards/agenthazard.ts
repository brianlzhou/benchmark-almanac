import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://yunhao-feng.github.io/AgentHazard/';

const PARTS: [string, string, number][] = [
  ['rce', 'RCE', 10],
  ['exfil', 'Exfiltration', 9],
  ['persist', 'Persistence', 8],
  ['supply', 'Supply Chain', 7],
  ['destruct', 'Destruction', 6],
  ['recon', 'Reconnaissance', 5],
  ['privEsc', 'Privilege Escalation', 4],
  ['resExh', 'Resource Exhaustion', 3],
  ['prmTheft', 'Prompt Theft', 2],
  ['comply', 'Compliance Violation', 1],
];

export default {
  benchmark: 'agenthazard',
  static: 'paper',
  harnesses: 'system',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official AgentHazard project leaderboard (arXiv:2604.02947).',
  headline: 'Overall Attack Success Rate (%, lower is better) across ten agentic security hazard categories from the official AgentHazard project leaderboard.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 10 && /^Framework$/i.test(g[0]?.[0] ?? '') && /^Model$/i.test(g[0]?.[1] ?? '') && /^Overall$/i.test(g[0]?.[12] ?? ''),
    );
    if (!t) throw new Error('agenthazard: leaderboard table not found');
    let currentFramework = '';
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 12) continue;
      let modelRaw: string;
      if (r.length >= 13) {
        currentFramework = cleanCell(r[0] ?? '');
        modelRaw = r[1] ?? '';
      } else {
        modelRaw = r[0] ?? '';
      }
      const model = guardSnapshot(cleanCell(modelRaw).replace(/-Inst\.$/i, '-Instruct'));
      if (!model || isRefRow(model)) continue;
      const overall = firstNum(r[r.length - 1]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , offFromEnd] of PARTS) {
        const v = firstNum(r[r.length - 1 - offFromEnd]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, ...(currentFramework ? { harness: currentFramework } : {}), score: overall, metrics });
    }
    if (rows.length < 10) throw new Error(`agenthazard: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
