import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.14966';

export default {
  benchmark: 'skillhorizon',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SkillHorizon (arXiv:${ARXIV}) HTML Tables 1 and 7.`,
  headline: 'SkillHorizon overall end-to-end task success rate (TS %) across seven business environments and 64K to 1M workload bands from Table 1, with local-goal completion (LGC) in stats.',
  stats: {
    stageOutputLimit: { name: 'Maximum output per stage', unit: 'tokens', note: 'This generation limit includes reported reasoning tokens where applicable.' },
    lgc: { name: 'Overall local-goal completion (LGC)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 1\b/i.test(x.caption) && /Overall/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('skillhorizon: Table 1 not found');
    const ovIdx = t.rows[0].findIndex((h) => /^Overall$/i.test(h));
    if (ovIdx < 0) throw new Error('skillhorizon: Overall column not found');

    const byModel = new Map<string, { ts?: number; lgc?: number }>();
    let curModel = '';
    for (const r of t.rows.slice(1)) {
      const mCell = (r[0] ?? '').trim();
      if (mCell) curModel = mCell;
      if (!curModel || isRefRow(curModel)) continue;
      const metric = (r[1] ?? '').trim();
      const val = firstNum(r[ovIdx]);
      if (val === undefined) continue;
      const rec = byModel.get(curModel) ?? {};
      if (/^TS\b/i.test(metric)) rec.ts = round(val, 1);
      else if (/^LGC\b/i.test(metric)) rec.lgc = round(val, 1);
      byModel.set(curModel, rec);
    }
    const settings = tables.find(t => /^Table 7:/.test(t.caption) && t.rows[0]?.[2] === 'Max. output tokens');
    if (!settings) throw new Error('skillhorizon: Table 7 not found');
    // The five-model roster in section 3.1 and the requested model identifiers in Appendix B.
    const identifiers: Record<string, string> = {
      'Grok 4.6': 'grok-4.6',
      'Qwen3.8-Flash': 'qwen3.8-flash',
      'DeepSeek V4.1 Flash': 'deepseek-flash',
      'Gemini 3.8 Flash': 'gemini-3.8-flash',
      'GPT-5.6 Sol': 'gpt-5.6-sol',
    };
    const limits = new Map(settings.rows.slice(1).map(r => [r[0], firstNum(r[2])]));
    const rows: LeaderboardRow[] = [];
    for (const [name, rec] of byModel) {
      if (rec.ts === undefined) continue;
      const stageOutputLimit = limits.get(identifiers[name]);
      if (stageOutputLimit === undefined) throw new Error('skillhorizon: unknown model identifier for ' + name);
      rows.push({
        model: guardSnapshot(name),
        score: rec.ts,
        metrics: { ...(rec.lgc !== undefined ? { lgc: rec.lgc } : {}), stageOutputLimit },
      });
    }
    if (rows.length < 4) throw new Error(`skillhorizon: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
