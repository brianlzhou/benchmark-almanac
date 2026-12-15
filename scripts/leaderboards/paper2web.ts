import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxSpanTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.15842';

const TEMPLATE_MAP: Record<string, string> = {
  'GPT-4o-Template': 'GPT-4o',
  'Gemini-Template': 'Gemini-2.5-Flash',
  'DeepSeek-Template': 'DeepSeek-V3.2-Exp',
  'Qwen-Template': 'Qwen3-Coder-480B-A35B',
};

export default {
  benchmark: 'paper2web',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Paper2Web (arXiv:${ARXIV}) HTML Tables 1 and 2, licensed under CC BY 4.0.`,
  harnesses: 'system',
  headline: 'Paper2Web unweighted mean quality score (0 to 5 scale) across Connectiveness, Completeness, Interactive, Aesthetic, and Informative averages from Table 1, with per-dimension scores in parts and PaperQuiz raw, penalized, and penalty scores from Table 2 in stats.',
  parts: {
    connectiveness: { name: 'Connectiveness', group: 'Quality Dimension' },
    completeness: { name: 'Completeness', group: 'Quality Dimension' },
    interactive: { name: 'Interactive', group: 'Quality Dimension' },
    aesthetic: { name: 'Aesthetic', group: 'Quality Dimension' },
    informative: { name: 'Informative', group: 'Quality Dimension' },
  },
  stats: {
    paperQuizRaw: { name: 'PaperQuiz Raw Score Avg', unit: 'score', better: 'higher' },
    paperQuizPenalized: { name: 'PaperQuiz Penalized Score Avg', unit: 'score', better: 'higher' },
    paperQuizPenalty: { name: 'PaperQuiz Length Penalty', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxSpanTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /Completeness/i.test(x.caption));
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /PaperQuiz/i.test(x.caption));
    if (!t1 || !t2) throw new Error('paper2web: Tables 1 or 2 not found');

    const quizByMethod = new Map<string, { raw?: number; penalty?: number; penalized?: number }>();
    for (const r of t2.rows.slice(2)) {
      const mName = (r[0] ?? '').trim();
      if (!mName) continue;
      const qRaw = firstNum(r[7]);
      const qPen = firstNum(r[8]);
      const qPenAvg = firstNum(r[11]);
      if (qRaw !== undefined) {
        quizByMethod.set(mName.toLowerCase(), {
          raw: round(qRaw, 2),
          penalty: qPen !== undefined ? round(qPen, 2) : undefined,
          penalized: qPenAvg !== undefined ? round(qPenAvg, 2) : undefined,
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        isRefRow(raw) ||
        /^Original Website$|^arXiv|^alphaxXiv|methods/i.test(raw)
      ) {
        continue;
      }

      const conn = firstNum(r[4]);
      const comp = firstNum(r[8]);
      const inter = firstNum(r[11]);
      const aesth = firstNum(r[14]);
      const info = firstNum(r[17]);
      if (
        conn === undefined ||
        comp === undefined ||
        inter === undefined ||
        aesth === undefined ||
        info === undefined
      ) {
        continue;
      }

      const mean = round((conn + comp + inter + aesth + info) / 5, 2);
      const metrics: Record<string, number> = {
        connectiveness: round(conn, 2),
        completeness: round(comp, 2),
        interactive: round(inter, 2),
        aesthetic: round(aesth, 2),
        informative: round(info, 2),
      };
      const q = quizByMethod.get(raw.toLowerCase());
      if (q?.raw !== undefined) metrics.paperQuizRaw = q.raw;
      if (q?.penalized !== undefined) metrics.paperQuizPenalized = q.penalized;
      if (q?.penalty !== undefined) metrics.paperQuizPenalty = q.penalty;

      if (/^PWAgent\b/i.test(raw)) {
        // Section 5.1: PWAgent uses Qwen3-30B-A3B for paper decomposition/MCP ingestion and Qwen2.5-VL-32B as Orchestrator Agent.
        rows.push({
          model: 'Qwen2.5-VL-32B',
          models: ['Qwen2.5-VL-32B', 'Qwen3-30B-A3B (variant unspecified)'],
          harness: 'PWAgent',
          score: mean,
          metrics,
        });
      } else if (raw in TEMPLATE_MAP) {
        rows.push({
          model: guardSnapshot(TEMPLATE_MAP[raw]),
          setting: 'Template',
          score: mean,
          metrics,
        });
      } else {
        rows.push({
          model: guardSnapshot(raw),
          setting: 'End-to-End',
          score: mean,
          metrics,
        });
      }
    }

    if (rows.length < 9) throw new Error(`paper2web: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
