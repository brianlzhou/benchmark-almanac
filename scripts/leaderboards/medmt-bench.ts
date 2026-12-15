import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.23519';

// Exact snapshots verified in Section 5 ("Models:")
function normModel(raw: string): { model: string; setting?: string } {
  const s = cleanText(raw);
  if (s === 'GPT-4o(2024-11)') return { model: 'GPT-4o-2024-11-20' };
  if (s === 'GPT-4.1(2025-04)') return { model: 'GPT-4.1' };
  if (s === 'Gemini-2.5-Pro') return { model: 'Gemini 2.5 Pro Preview 06-05' };
  if (s === 'OpenAI o3(2025-04)') return { model: 'o3' };
  if (s === 'Claude4-Sonnet') return { model: 'Claude Sonnet 4' };
  if (s === 'Claude4-Opus') return { model: 'Claude Opus 4' };
  if (s === 'GPT-5-high') return { model: 'GPT-5', setting: 'high' };
  if (s === 'GLM-4.5V-106B-A12B') return { model: 'GLM-4.5V' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'medmt-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Automatic ATP evaluation and human evaluation of frontier models (Table 3) and open-source vision models (Table 6) on the full 400-dialogue MedMT-Bench (arXiv:2603.23519, CC BY 4.0).',
  headline: 'Overall automatic ATP evaluation accuracy (%) across all 400 multi-turn clinical diagnosis and treatment conversations, with human evaluation scores reported in stats.',
  parts: {
    lcmu: { name: 'Long-Context Memory (LCMU)', unit: '%', better: 'higher', note: 'Long-Context Memory Understanding accuracy under automatic evaluation (%, Tables 3 and 6).' },
    rci: { name: 'Reference & Coreference (RCI)', unit: '%', better: 'higher', note: 'Reference and Coreference Identification accuracy under automatic evaluation (%, Tables 3 and 6).' },
    scasd: { name: 'Safety & Contradiction (SCASD)', unit: '%', better: 'higher', note: 'Safety and Contradiction detection accuracy under automatic evaluation (%, Tables 3 and 6).' },
    ic: { name: 'Instruction Compliance (IC)', unit: '%', better: 'higher', note: 'Instruction Compliance accuracy under automatic evaluation (%, Tables 3 and 6).' },
    miri: { name: 'Interference Robustness (MIRI)', unit: '%', better: 'higher', note: 'Multi-turn Interference Robustness accuracy under automatic evaluation (%, Tables 3 and 6).' },
    hc: { name: 'Health Consultation (HC)', unit: '%', better: 'higher', note: 'Health Consultation scene accuracy under automatic evaluation (%, Table 3).' },
    psro: { name: 'Pre-Screening & Review (PSRO)', unit: '%', better: 'higher', note: 'PSRO clinical scene accuracy under automatic evaluation (%, Table 3).' },
    ptrm: { name: 'Post-Treatment & Recovery (PTRM)', unit: '%', better: 'higher', note: 'PTRM clinical scene accuracy under automatic evaluation (%, Table 3).' },
  },
  stats: {
    humanEval: { name: 'Human Evaluation Accuracy', unit: '%', better: 'higher', note: 'Overall physician human evaluation accuracy across all 400 dialogues for the 7 frontier models (%, Table 3).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t3 = findTable(html, /Table\s+3\s*:.*human and automatic evaluation of 7 frontier models/i);
    const t6 = findTable(html, /Table\s+6\s*:.*3 open-source vision models on MedMT-Bench/i);

    const keys8 = ['lcmu', 'rci', 'scasd', 'ic', 'miri', 'hc', 'psro', 'ptrm'];
    const keys5 = ['lcmu', 'rci', 'scasd', 'ic', 'miri'];
    const humanByModel = new Map<string, number>();
    const entries: LeaderboardRow[] = [];

    let mode = '';
    for (const r of t3.rows) {
      const c0 = cleanText(r[0] || '');
      if (/^Human Evaluation$/i.test(c0)) { mode = 'human'; continue; }
      if (/^Automatic Evaluation$/i.test(c0)) { mode = 'auto'; continue; }
      if (!mode || r.length < 10 || !c0 || /^Model Names$/i.test(c0)) continue;
      const avg = num(r[9]);
      if (avg == null) continue;
      const { model, setting } = normModel(c0);
      const key = `${model}::${setting ?? ''}`;
      if (mode === 'human') {
        humanByModel.set(key, avg);
        continue;
      }
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys8.length; i++) {
        const v = num(r[i + 1]);
        if (v != null) metrics[keys8[i]] = v;
      }
      const hum = humanByModel.get(key);
      if (hum != null) metrics.humanEval = hum;
      entries.push({
        model,
        ...(setting ? { setting } : {}),
        score: avg,
        metrics,
      });
    }

    // Table 6: 3 open-source vision models on full MedMT-Bench (Automatic Eval)
    for (const r of t6.rows) {
      if (r.length < 7) continue;
      const c0 = cleanText(r[0] || '');
      if (!c0 || /^Model Names$/i.test(c0)) continue;
      const avg = num(r[6]);
      if (avg == null) continue;
      const { model } = normModel(c0);
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys5.length; i++) {
        const v = num(r[i + 1]);
        if (v != null) metrics[keys5[i]] = v;
      }
      entries.push({ model, score: avg, metrics });
    }

    return entries;
  },
};

export default board;
