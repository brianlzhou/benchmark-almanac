import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.22576';

function markDaggers(html: string): string {
  return html.replace(/<sup[^>]*>(?:\s*<span[^>]*>)?\s*†\s*(?:<\/span>\s*)?<\/sup>/gi, ' [DAG]');
}

function normModel(raw: string): { model: string; setting?: string } {
  const hasDag = raw.includes('[DAG]');
  const s = cleanText(raw.replace(/\[DAG\]/g, ''));
  if (s === 'GPT-5.2') return { model: 'GPT-5.2', setting: hasDag ? 'high' : 'no-reasoning' };
  if (s === 'Qwen3-235b-a22b') return { model: 'Qwen3-235B-A22B', setting: hasDag ? 'thinking' : 'non-thinking' };
  if (s === 'Qwen3-8B' || s === 'Qwen3-14B' || s === 'Qwen3-32B') {
    return { model: s, setting: hasDag ? 'thinking' : undefined };
  }
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'capitu',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Single-turn, difficulty-level, and multi-turn Brazilian Portuguese instruction-following results (Tables 6, 7, and 8) in CAPITU (arXiv:2603.22576, CC BY 4.0).',
  headline: 'Single-turn Strict prompt-level accuracy (%) across 200 verifiable Brazilian Portuguese prompts grounded in canonical Brazilian literature, alongside difficulty breakdowns and multi-turn persistence.',
  parts: {
    loose: { name: 'Loose Accuracy', unit: '%', better: 'higher', note: 'Single-turn loose prompt-level accuracy (%, Table 6).' },
    instruction: { name: 'Instruction Accuracy', unit: '%', better: 'higher', note: 'Single-turn instruction-level compliance accuracy (%, Table 6).' },
    coherence: { name: 'Coherence', unit: '%', better: 'higher', note: 'GPT-4o-mini coherence score scaled to % (Table 6).' },
    finalScore: { name: 'Combined Final Score', unit: '%', better: 'higher', note: '2:1 weighted instruction-compliance and coherence final score (%, Table 6).' },
    easy: { name: 'Easy Strict', unit: '%', better: 'higher', note: 'Strict accuracy (%) on 70 Easy single-constraint prompts (Table 7).' },
    medium: { name: 'Medium Strict', unit: '%', better: 'higher', note: 'Strict accuracy (%) on 70 Medium two-constraint prompts (Table 7).' },
    hard: { name: 'Hard Strict', unit: '%', better: 'higher', note: 'Strict accuracy (%) on 60 Hard 3 to 4 constraint prompts (Table 7).' },
    multiTurn: { name: 'Multi-Turn Conversation', unit: '%', better: 'higher', note: 'All-three-turns strict conversation accuracy (%) across 100 dialogues (Table 8).' },
    turn1: { name: 'Turn 1 Strict', unit: '%', better: 'higher', note: 'Multi-turn Turn 1 strict accuracy (%, Table 8).' },
    turn2: { name: 'Turn 2 Strict', unit: '%', better: 'higher', note: 'Multi-turn Turn 2 strict accuracy (%, Table 8).' },
    turn3: { name: 'Turn 3 Strict', unit: '%', better: 'higher', note: 'Multi-turn Turn 3 strict accuracy (%, Table 8).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tagged = markDaggers(html);
    const t6 = findTable(tagged, /Table\s+6\s*:.*Single-turn results on CAPITU/i);
    const t7 = findTable(tagged, /Table\s+7\s*:.*Strict accuracy.*by difficulty level/i);
    const t8 = findTable(tagged, /Table\s+8\s*:.*Multi-turn evaluation/i);

    const keyOf = (m: { model: string; setting?: string }) => `${m.model}::${m.setting ?? ''}`;

    const diffMap = new Map<string, { easy?: number; medium?: number; hard?: number }>();
    for (const r of t7.rows) {
      if (r.length < 4) continue;
      const raw = r[0] || '';
      if (!raw || /^(Model|Proprietary|Open-Weight|Portuguese|\[DAG\])/i.test(cleanText(raw))) continue;
      const easy = num(r[1]);
      if (easy == null) continue;
      diffMap.set(keyOf(normModel(raw)), { easy, medium: num(r[2]), hard: num(r[3]) });
    }

    const mtMap = new Map<string, { conv?: number; t1?: number; t2?: number; t3?: number }>();
    for (const r of t8.rows) {
      if (r.length < 5) continue;
      const raw = r[0] || '';
      if (!raw || /^(Model|Proprietary|Open-Weight|Portuguese|\[DAG\])/i.test(cleanText(raw))) continue;
      const conv = num(r[1]);
      if (conv == null) continue;
      mtMap.set(keyOf(normModel(raw)), { conv, t1: num(r[2]), t2: num(r[3]), t3: num(r[4]) });
    }

    const entries: LeaderboardRow[] = [];
    for (const r of t6.rows) {
      if (r.length < 6) continue;
      const raw = r[0] || '';
      if (!raw || /^(Model|Proprietary|Open-Weight|Portuguese|\[DAG\])/i.test(cleanText(raw))) continue;
      const strict = num(r[1]);
      if (strict == null) continue;
      const m = normModel(raw);
      const k = keyOf(m);
      const d = diffMap.get(k);
      const mt = mtMap.get(k);
      const metrics: Record<string, number> = {};
      const loose = num(r[2]); if (loose != null) metrics.loose = loose;
      const inst = num(r[3]); if (inst != null) metrics.instruction = inst;
      const coh = num(r[4]); if (coh != null) metrics.coherence = coh;
      const fin = num(r[5]); if (fin != null) metrics.finalScore = fin;
      if (d?.easy != null) metrics.easy = d.easy;
      if (d?.medium != null) metrics.medium = d.medium;
      if (d?.hard != null) metrics.hard = d.hard;
      if (mt?.conv != null) metrics.multiTurn = mt.conv;
      if (mt?.t1 != null) metrics.turn1 = mt.t1;
      if (mt?.t2 != null) metrics.turn2 = mt.t2;
      if (mt?.t3 != null) metrics.turn3 = mt.t3;
      entries.push({
        model: m.model,
        ...(m.setting ? { setting: m.setting } : {}),
        score: strict,
        metrics,
      });
    }
    return entries;
  },
};

export default board;
