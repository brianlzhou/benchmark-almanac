import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

function normModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^Qwen3-VL-4B-(?:Instruct|it)$/i.test(s)) return 'Qwen3-VL-4B-Instruct';
  if (/^Gemma-3-4b-(?:it|Instruct)$/i.test(s)) return 'Gemma-3-4B-IT';
  if (/^Phi-3\.5-vision-(?:instruct|it)$/i.test(s)) return 'Phi-3.5-vision-instruct';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'papermind',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.508/',
  feed: 'https://aclanthology.org/2026.findings-acl.508.pdf',
  terms: 'Tables 2 and 3 from the PaperMind paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Unweighted mean LLM-as-a-Judge rubric score (1 to 5 scale) across all four scientific paper reasoning tasks (Multimodal Ground, Experimental Interpretation, Cross-Source Evidence Reasoning, and Critical Assessment) from Tables 2 and 3.',
  parts: {
    mg: { name: 'Multimodal Ground', group: 'Task' },
    ei: { name: 'Experimental Interpretation', group: 'Task' },
    er: { name: 'Cross-Source Evidence Reasoning', group: 'Task' },
    ca: { name: 'Critical Assessment', group: 'Task' },
  },
  stats: {
    meanF1: { name: 'Mean Token F1', unit: 'score', better: 'higher', note: 'Unweighted mean token F1 score across all four task families from Tables 2 and 3.' },
    caSteps: { name: 'Critical Assessment Avg Steps', unit: 'count', note: 'Average agent interaction steps on Critical Assessment from Table 3.' },
    caTools: { name: 'Critical Assessment Avg Tool Calls', unit: 'count', note: 'Average tool calls on Critical Assessment from Table 3.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const t2 = sliceBetween(text, /Table\s+2:\s*Evaluation results on Multimodal Ground/, /textual context, cited reference papers/, 7000);
    const t3 = sliceBetween(text, /Table\s+3:\s*Evaluation results on Critical Assessment/, /We evaluate model performance using both F1/, 3500);

    const byModel = new Map<string, { f1: number[]; llmj: number[]; parts: Record<string, number>; caSteps?: number; caTools?: number }>();
    const order: string[] = [];
    const ensure = (m: string) => {
      if (!byModel.has(m)) {
        byModel.set(m, { f1: [], llmj: [], parts: {} });
        order.push(m);
      }
      return byModel.get(m)!;
    };

    const taskKeys = ['mg', 'ei', 'er'] as const;
    let t2Idx = 0;
    for (const line of t2.split(/\r?\n/)) {
      const m = line.match(/^\s*(?:(?:MG|EI|ER)\s+)?([A-Za-z][A-Za-z0-9. -]+?)\s+((?:\d+\.\d+\s+){15}\d+\.\d+)\s*$/);
      if (!m) continue;
      const model = normModel(m[1]);
      const n = m[2].trim().split(/\s+/).map(Number);
      const taskKey = taskKeys[Math.floor(t2Idx / 7)];
      t2Idx++;
      if (!taskKey) continue;
      const rec = ensure(model);
      rec.f1.push(n[14]);
      rec.llmj.push(n[15]);
      rec.parts[taskKey] = n[15];
    }

    for (const rawLine of t3.split(/\r?\n/)) {
      const col = rawLine.slice(0, 56);
      const m = col.match(/^\s*([A-Za-z][A-Za-z0-9. -]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const model = normModel(m[1]);
      const rec = ensure(model);
      rec.f1.push(Number(m[2]));
      rec.llmj.push(Number(m[3]));
      rec.parts.ca = Number(m[3]);
      rec.caSteps = Number(m[4]);
      rec.caTools = Number(m[5]);
    }

    const out: LeaderboardRow[] = [];
    for (const model of order) {
      const rec = byModel.get(model)!;
      if (rec.llmj.length !== 4) continue;
      out.push({
        model,
        score: round(rec.llmj.reduce((a, b) => a + b, 0) / 4, 2),
        metrics: {
          ...rec.parts,
          meanF1: round(rec.f1.reduce((a, b) => a + b, 0) / 4, 3),
          ...(rec.caSteps !== undefined ? { caSteps: rec.caSteps } : {}),
          ...(rec.caTools !== undefined ? { caTools: rec.caTools } : {}),
        },
      });
    }
    if (out.length !== 7) throw new Error(`papermind: expected 7 rows, got ${out.length}`);
    return out;
  },
};

export default board;
