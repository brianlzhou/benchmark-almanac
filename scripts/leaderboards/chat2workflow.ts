import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function mapChat2WfModel(raw: string): string {
  const s = raw.trim().replace(/-Preview$/i, '');
  if (/^Kimi-K2-Instruct$/i.test(s)) return 'Kimi K2 Instruct (snapshot unspecified)';
  if (/^Qwen-3-235B-A22B$/i.test(s)) return 'Qwen3-235B-A22B';
  if (/^Qwen-3-Coder-480B-A35B-Instruct$/i.test(s)) return 'Qwen3-Coder-480B-A35B-Instruct';
  return guardSnapshot(s.replace(/^Qwen-3-/i, 'Qwen3-'));
}

const board: Leaderboard = {
  benchmark: 'chat2workflow',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.19667',
  feed: 'https://arxiv.org/html/2604.19667',
  terms: 'Table 1 from the Chat2Workflow paper (arXiv:2604.19667, CC BY 4.0).',
  headline: 'Average workflow Resolve Rate (%Res.) across six task domains over three independent runs.',
  parts: {
    research: 'Research',
    document: 'Document',
    enterprise: 'Enterprise',
    developer: 'Developer',
    education: 'Education',
    aigc: 'AIGC',
  },
  stats: {
    passRate: { name: 'Format Pass Rate (%Pas.)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.19667');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+1\b/i.test(x.caption) && /Experimental results across six task domains/i.test(x.caption));
    if (!t) throw new Error('Chat2Workflow Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^(?:Closed-Sourced|Open-Sourced)$/i.test(name) || isRefRow(name)) continue;
      const research = firstNum(r[2]);
      const document = firstNum(r[4]);
      const enterprise = firstNum(r[6]);
      const developer = firstNum(r[8]);
      const education = firstNum(r[10]);
      const aigc = firstNum(r[12]);
      const passRate = firstNum(r[13]);
      const resolveRate = firstNum(r[14]);
      if (resolveRate === undefined) continue;
      rows.push({
        model: mapChat2WfModel(name),
        score: resolveRate,
        metrics: {
          ...(research !== undefined ? { research } : {}),
          ...(document !== undefined ? { document } : {}),
          ...(enterprise !== undefined ? { enterprise } : {}),
          ...(developer !== undefined ? { developer } : {}),
          ...(education !== undefined ? { education } : {}),
          ...(aigc !== undefined ? { aigc } : {}),
          ...(passRate !== undefined ? { passRate } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
