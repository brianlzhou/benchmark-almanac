import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.26680';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'DeepSeek-v3.2') return 'DeepSeek-V3.2';
  if (s === 'Gemini-3 Flash') return 'Gemini 3 Flash';
  if (s === 'Qwen3-max') return 'Qwen3-Max';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'alpsbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'General-purpose LLM evaluation across Tasks 1 to 4 (Table 2) in AlpsBench (arXiv:2603.26680, CC BY 4.0).',
  headline: 'Unweighted mean score (%) across the four personalized memory-lifecycle tasks: Extraction, Updating, Retrieval (mean across 100 to 1,000 distractors), and Utilization (mean across five dimensions).',
  parts: {
    extraction: { name: 'Task 1 Extraction', unit: '%', better: 'higher', note: 'Personalized information extraction F1 scaled to % (Table 2).' },
    update: { name: 'Task 2 Update', unit: '%', better: 'higher', note: 'Personalized memory update F1 scaled to % (Table 2).' },
    retrieval: { name: 'Task 3 Retrieval', unit: '%', better: 'higher', note: 'Mean recall (%) across 100, 300, 500, 700, and 1,000 distractor memories (Table 2).' },
    utilization: { name: 'Task 4 Utilization', unit: '%', better: 'higher', note: 'Mean score (%) across PA, PF, VRA, CF, and EI (1 to 5 scaled by 20) utilization dimensions (Table 2).' },
    pa: { name: 'Persona Awareness', unit: '%', better: 'higher', note: 'Task 4 Persona Awareness score scaled to % (Table 2).' },
    pf: { name: 'Preference Following', unit: '%', better: 'higher', note: 'Mean of Task 4 General and Interactive Preference Following scaled to % (Table 2).' },
    vra: { name: 'Value & Rule Alignment', unit: '%', better: 'higher', note: 'Task 4 Value & Rule Alignment scaled to % (Table 2).' },
    cf: { name: 'Consistency & Factuality', unit: '%', better: 'higher', note: 'Task 4 Consistency & Factuality scaled to % (Table 2).' },
    ei: { name: 'Emotional Intelligence', unit: '%', better: 'higher', note: 'Mean of English and Chinese Emotional Intelligence scores (1 to 5 scale multiplied by 20, Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\.?\s*Tasks\s+1-4/i);
    const entries: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      if (r.length < 15) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model$/i.test(raw)) continue;
      const t1 = num(r[1]), t2v = num(r[2]);
      const r100 = num(r[3]), r300 = num(r[4]), r500 = num(r[5]), r700 = num(r[6]), r1000 = num(r[7]);
      const pa = num(r[8]), pfGen = num(r[9]), pfInt = num(r[10]), vra = num(r[11]), cf = num(r[12]);
      const eiEn = num(r[13]), eiCn = num(r[14]);
      if (t1 == null || t2v == null || r100 == null || r300 == null || r500 == null || r700 == null || r1000 == null ||
          pa == null || pfGen == null || pfInt == null || vra == null || cf == null || eiEn == null || eiCn == null) continue;

      const extraction = Math.round(t1 * 10000) / 100;
      const update = Math.round(t2v * 10000) / 100;
      const retrieval = Math.round(((r100 + r300 + r500 + r700 + r1000) / 5) * 10000) / 100;
      const paPct = Math.round(pa * 10000) / 100;
      const pfPct = Math.round(((pfGen + pfInt) / 2) * 10000) / 100;
      const vraPct = Math.round(vra * 10000) / 100;
      const cfPct = Math.round(cf * 10000) / 100;
      const eiPct = Math.round(((eiEn + eiCn) / 2) * 20 * 100) / 100;
      const utilization = Math.round(((paPct + pfPct + vraPct + cfPct + eiPct) / 5) * 100) / 100;
      const overall = Math.round(((extraction + update + retrieval + utilization) / 4) * 100) / 100;

      entries.push({
        model: normModel(raw),
        score: overall,
        metrics: {
          extraction,
          update,
          retrieval,
          utilization,
          pa: paPct,
          pf: pfPct,
          vra: vraPct,
          cf: cfPct,
          ei: eiPct,
        },
      });
    }
    return entries;
  },
};

export default board;
