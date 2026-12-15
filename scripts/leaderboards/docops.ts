import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://docopsbench.github.io';
const pct = (v: number) => Math.round(v * 1000) / 10;

export default {
  benchmark: 'docops',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official DocOps project leaderboard (arXiv:2607.19865).',
  headline: 'Document operations success rate (%) under the common Terminus-2 agent harness from the official DocOps leaderboard, with DocTools, Codex, and Claude Code harness scores in stats.',
  stats: {
    docTools: { name: 'DocTools harness', unit: '%', better: 'higher' },
    codexWithSkill: { name: 'Codex w/ Skill', unit: '%', better: 'higher' },
    codexNoSkill: { name: 'Codex w/o Skill', unit: '%', better: 'higher' },
    claudeCodeWithSkill: { name: 'Claude Code w/ Skill', unit: '%', better: 'higher' },
    claudeCodeNoSkill: { name: 'Claude Code w/o Skill', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 8 && /LLM Agent/i.test(g[0]?.[0] ?? '') && /Terminus-2/i.test(g[0]?.[2] ?? ''),
    );
    if (!t) throw new Error('docops: main leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.slice(1)) {
      if (r.length === 1) {
        const group = cleanCell(r[0]);
        open = group === 'Open-source models' ? true : group === 'Closed-source models' ? false : undefined;
      }
      if (r.length < 7) continue;
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const t2 = firstNum(r[2]);
      if (t2 === undefined) continue;
      const metrics: Record<string, number> = {};
      const dt = firstNum(r[1]); if (dt !== undefined) metrics.docTools = pct(dt);
      const cs = firstNum(r[3]); if (cs !== undefined) metrics.codexWithSkill = pct(cs);
      const cn = firstNum(r[4]); if (cn !== undefined) metrics.codexNoSkill = pct(cn);
      const ccs = firstNum(r[5]); if (ccs !== undefined) metrics.claudeCodeWithSkill = pct(ccs);
      const ccn = firstNum(r[6]); if (ccn !== undefined) metrics.claudeCodeNoSkill = pct(ccn);
      rows.push({ model, open, score: pct(t2), metrics });
    }
    if (rows.length < 8) throw new Error(`docops: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
