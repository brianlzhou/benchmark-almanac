import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2604.08570';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'DeepSeek-Chat') return 'DeepSeek-Chat (snapshot unspecified)';
  if (s === 'DeepSeek-R1') return 'DeepSeek-R1 (snapshot unspecified)';
  if (s === 'Gemini-2.5-Flash') return 'Gemini 2.5 Flash (snapshot unspecified)';
  if (s === 'Z-ai-GLM-4.7') return 'GLM-4.7';
  if (s === 'MoonshotAI-Kimi-K2-Thinking') return 'Kimi K2 Thinking';
  if (s === 'Qwen-2.5-7B-Instruct') return 'Qwen2.5-7B-Instruct';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'quanbench-plus',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Exact Pass@1, feedback-repair Pass@1 (FB), and Pass@5 accuracy across Qiskit, Cirq, and PennyLane (Tables 3 and 5) in QuanBench+ (arXiv:2604.08570, CC BY 4.0).',
  headline: 'Mean Pass@1 functional pass rate (%) across 42 aligned quantum programming tasks implemented in Qiskit, Cirq, and PennyLane (zero-shot and execution-feedback repair settings, with Pass@5 in stats).',
  parts: {
    qiskit: { name: 'Qiskit', unit: '%', better: 'higher', note: 'Pass@1 rate (%) on the 42 Qiskit quantum programming tasks (Table 3).' },
    cirq: { name: 'Cirq', unit: '%', better: 'higher', note: 'Pass@1 rate (%) on the 42 Cirq quantum programming tasks (Table 3).' },
    pennylane: { name: 'PennyLane', unit: '%', better: 'higher', note: 'Pass@1 rate (%) on the 42 PennyLane quantum programming tasks (Table 3).' },
  },
  stats: {
    passAt5: { name: 'Pass@5 (Mean)', unit: '%', better: 'higher', note: 'Mean Pass@5 rate (%) across Qiskit, Cirq, and PennyLane (Table 5).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t3 = findTable(html, /Table\s+3\s*:.*Feedback repair lifts scores/i);
    const t5 = findTable(html, /Table\s+5\s*:.*Pass@5 narrows/i);

    const p5Map = new Map<string, number>();
    for (const r of t5.rows) {
      if (r.length < 4) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model$/i.test(raw)) continue;
      const q5 = num(r[1]), c5 = num(r[2]), p5 = num(r[3]);
      if (q5 == null || c5 == null || p5 == null) continue;
      p5Map.set(normModel(raw), Math.round(((q5 + c5 + p5) / 3) * 100) / 100);
    }

    const entries: LeaderboardRow[] = [];
    for (const r of t3.rows) {
      if (r.length < 7) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model$/i.test(raw)) continue;
      const q1 = num(r[1]), qFb = num(r[2]);
      const c1 = num(r[3]), cFb = num(r[4]);
      const p1 = num(r[5]), pFb = num(r[6]);
      const model = normModel(raw);
      if (q1 != null && c1 != null && p1 != null) {
        const metrics: Record<string, number> = { qiskit: q1, cirq: c1, pennylane: p1 };
        const p5 = p5Map.get(model);
        if (p5 != null) metrics.passAt5 = p5;
        entries.push({
          model,
          setting: 'zero-shot',
          score: Math.round(((q1 + c1 + p1) / 3) * 100) / 100,
          metrics,
        });
      }
      if (qFb != null && cFb != null && pFb != null) {
        entries.push({
          model,
          setting: 'feedback-repair',
          score: Math.round(((qFb + cFb + pFb) / 3) * 100) / 100,
          metrics: { qiskit: qFb, cirq: cFb, pennylane: pFb },
        });
      }
    }
    return entries;
  },
};

export default board;
