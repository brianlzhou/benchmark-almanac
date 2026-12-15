import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2401.17043';

const TASKS = [
  { key: 'continuation', label: 'text continuation', start: 2 },
  { key: 'summarization', label: 'summarization', start: 10 },
  { key: 'qa1Doc', label: 'question answering', start: 18 },
  { key: 'qa2Doc', label: 'question answering', start: 26 },
  { key: 'qa3Doc', label: 'question answering', start: 34 },
  { key: 'modification', label: 'hallucination', start: 42 },
] as const;

const MODELS = ['ChatGLM2-6B', 'Qwen-7B', 'Baichuan2-13B', 'Qwen-14B', 'GPT-3.5-turbo', 'GPT-4-0613', 'Qwen2-7B', 'GPT-4o'] as const;

function check(ok: unknown, msg = 'CRUD-RAG paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function num(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t), `CRUD-RAG unexpected number: ${s}`);
  return Number(t);
}

const avg = (xs: number[]) => Number((xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2));

const board: Leaderboard = {
  benchmark: 'crud-rag',
  static: 'paper',
  url: `${feed}#S4.T8`,
  feed,
  terms: PAPER_TERMS,
  headline: 'Plain mean of RAGQuestEval recall across the six Chinese RAG tasks in Table 8, as the paper reports per-task tables without a single overall score.',
  parts: {
    continuation: { name: 'Text continuation', unit: '%', group: 'Create' },
    qa1Doc: { name: 'QA (1-document)', unit: '%', group: 'Read' },
    qa2Doc: { name: 'QA (2-document)', unit: '%', group: 'Read' },
    qa3Doc: { name: 'QA (3-document)', unit: '%', group: 'Read' },
    modification: { name: 'Hallucination modification', unit: '%', group: 'Update' },
    summarization: { name: 'Summarization', unit: '%', group: 'Delete' },
  },
  stats: {
    ragQuestPrecision: { name: 'Mean RAGQuestEval precision', unit: '%', better: 'higher' },
    bertScore: { name: 'Mean BERTScore', unit: '%', better: 'higher' },
    rougeL: { name: 'Mean ROUGE-L', unit: '%', better: 'higher' },
    bleu: { name: 'Mean BLEU', unit: '%', better: 'higher' },
    avgLength: { name: 'Mean response length', unit: 'count', note: 'Average output length in characters across the six tasks.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('CRUD-RAG') && html.includes('RAGQuestEval'));
    const fig = /<figure\b[^>]*\bid="S4\.T8"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(fig, 'CRUD-RAG Table 8 missing');
    const g = grid(flatPaperTables(fig[1])[0]);
    check(g.length >= 50 && g[0].length === 8, `CRUD-RAG Table 8 shape ${g.length}x${g[0]?.length}`);
    check(g[0].join('|') === 'task name|model name|bleu|rouge-L|bertScore|RAGQuestEval|RAGQuestEval|length');
    check(g[1][5] === 'precision' && g[1][6] === 'recall');

    const acc = new Map<string, { parts: Record<string, number>; prec: number[]; bert: number[]; rouge: number[]; bleu: number[]; len: number[]; recall: number[] }>();
    for (const m of MODELS) acc.set(m, { parts: {}, prec: [], bert: [], rouge: [], bleu: [], len: [], recall: [] });

    for (const task of TASKS) {
      check(g[task.start][0].trim() === task.label, `CRUD-RAG task mismatch at row ${task.start}: ${g[task.start][0]}`);
      for (let j = 0; j < MODELS.length; j++) {
        const row = g[task.start + j];
        check(row && row.length === 8, `CRUD-RAG truncated row ${task.start + j}`);
        const name = row[1].trim();
        check(name === MODELS[j], `CRUD-RAG expected ${MODELS[j]} at row ${task.start + j}, got ${name}`);
        const [bleu, rouge, bert, prec, recall, len] = row.slice(2).map(num);
        const entry = acc.get(name)!;
        entry.parts[task.key] = recall;
        entry.recall.push(recall);
        entry.prec.push(prec);
        entry.bert.push(bert);
        entry.rouge.push(rouge);
        entry.bleu.push(bleu);
        entry.len.push(len);
      }
    }

    const rows: LeaderboardRow[] = MODELS.map((model) => {
      const e = acc.get(model)!;
      check(e.recall.length === 6);
      return {
        model,
        score: avg(e.recall),
        metrics: {
          ...e.parts,
          ragQuestPrecision: avg(e.prec),
          bertScore: avg(e.bert),
          rougeL: avg(e.rouge),
          bleu: avg(e.bleu),
          avgLength: avg(e.len),
        },
      };
    });
    return checked(rows, 8);
  },
};

export default board;
