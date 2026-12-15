import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.01948';

function mapEntry(raw: string): { model: string; harness?: string } {
  if (/^Gemini-2\.5-Pro Deep Research$/i.test(raw)) return { model: guardSnapshot('Gemini-2.5-Pro'), harness: 'Deep Research' };
  if (/^O3 Deep Research$/i.test(raw)) return { model: 'o3', harness: 'Deep Research' };
  if (/^O4-Mini Deep Research$/i.test(raw)) return { model: 'o4-mini', harness: 'Deep Research' };
  if (/^Kimi K2$/i.test(raw)) return { model: guardSnapshot('Kimi K2') };
  if (/^WebThinker$/i.test(raw)) return { model: 'WebThinker-QwQ-32B' };
  if (/^AFM$/i.test(raw)) return { model: 'AFM (45B multi-agent system)' };
  if (/^MiroThinker$/i.test(raw)) return { model: 'MiroThinker-32B-DPO-v0.2' };
  if (/^OWL$/i.test(raw)) return { model: 'o1', harness: 'OWL' };
  if (/^OpenManus$/i.test(raw)) return { model: guardSnapshot('GPT-4o'), harness: 'OpenManus' };
  return { model: guardSnapshot(raw) };
}

export default {
  benchmark: 'finder-deepresearch',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FINDER (arXiv:${ARXIV}, CC BY-SA 4.0) HTML Table 1 and Appendix K.`,
  headline: 'FINDER RACE overall report synthesis score (%) across all 100 research tasks from Table 1, with Checklist Pass Rate, RACE dimensions, FACT citation metrics, and DEFT taxonomy scores in stats (excluding language-split MiroFlow rows).',
  stats: {
    checklistPassRate: { name: 'Checklist Pass Rate', unit: '%', better: 'higher' },
    comp: { name: 'RACE Comprehensiveness', unit: '%', better: 'higher' },
    depth: { name: 'RACE Depth', unit: '%', better: 'higher' },
    inst: { name: 'RACE Instruction Following', unit: '%', better: 'higher' },
    read: { name: 'RACE Readability', unit: '%', better: 'higher' },
    cAcc: { name: 'FACT Citation Accuracy', unit: '%', better: 'higher' },
    eCit: { name: 'FACT Effective Citations', unit: 'count', better: 'higher' },
    deftReasoning: { name: 'DEFT Reasoning (S1)', unit: 'score', better: 'higher' },
    deftRetrieval: { name: 'DEFT Retrieval (S2)', unit: 'score', better: 'higher' },
    deftGeneration: { name: 'DEFT Generation (S3)', unit: 'score', better: 'higher' },
    deftAvg: { name: 'DEFT Positive Taxonomy Avg', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Overall evaluation results of Finder/i.test(x.caption));
    if (!t) throw new Error('finder-deepresearch: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:Proprietary API|Open-source Model|Agent Framework)$/i.test(raw)) continue;
      if (/^MiroFlow-(?:English|Chinese)$/i.test(raw)) continue;
      const ov = firstNum(r[1]);
      if (ov === undefined) continue;
      const { model, harness } = mapEntry(raw);
      const metrics: Record<string, number> = {};
      const comp = firstNum(r[2]); if (comp !== undefined) metrics.comp = round(comp, 2);
      const depth = firstNum(r[3]); if (depth !== undefined) metrics.depth = round(depth, 2);
      const inst = firstNum(r[4]); if (inst !== undefined) metrics.inst = round(inst, 2);
      const read = firstNum(r[5]); if (read !== undefined) metrics.read = round(read, 2);
      const cAcc = firstNum(r[6]); if (cAcc !== undefined) metrics.cAcc = round(cAcc, 2);
      const eCit = firstNum(r[7]); if (eCit !== undefined) metrics.eCit = round(eCit, 2);
      const s1 = firstNum(r[8]); if (s1 !== undefined) metrics.deftReasoning = round(s1, 2);
      const s2 = firstNum(r[9]); if (s2 !== undefined) metrics.deftRetrieval = round(s2, 2);
      const s3 = firstNum(r[10]); if (s3 !== undefined) metrics.deftGeneration = round(s3, 2);
      const savg = firstNum(r[11]); if (savg !== undefined) metrics.deftAvg = round(savg, 2);
      const cpr = firstNum(r[12]); if (cpr !== undefined) metrics.checklistPassRate = round(cpr, 2);
      rows.push({
        model,
        ...(harness ? { harness } : {}),
        score: round(ov, 2),
        metrics,
      });
    }
    if (rows.length !== 11) throw new Error(`finder-deepresearch: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
