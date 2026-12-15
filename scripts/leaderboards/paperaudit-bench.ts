import {
  fetchArxivHtml,
  guardSnapshot,
  parseLtxSpanTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.19916';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'GPT-5': 'gpt-5',
  'Grok-4': 'grok-4',
  'Claude-4.5': 'claude-sonnet-4-5',
  'O4-Mini': 'o4-mini',
  'GLM-4.6': 'glm-4-6',
  'Doubao-1.6': 'doubao-seed-1-6',
};

const SYNTH_KEYS = [
  'synth_gpt5',
  'synth_o4_mini',
  'synth_gemini25',
  'synth_claude45',
  'synth_grok4',
  'synth_qwen3_vl',
  'synth_doubao16',
  'synth_glm46',
] as const;

function parseTriple(cell: string): [number, number, number] | null {
  const m = cell.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

export default {
  benchmark: 'paperaudit-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from PaperAudit-Bench (arXiv:2601.19916, Table 7), licensed under CC BY-NC-SA 4.0.',
  headline:
    'Mean Fast-mode Macro-F1 (%) across all eight synthesis-model splits in Table 7 for the seven multimodal detection models, excluding the three text-only baselines marked without visual content.',
  parts: {
    synth_gpt5: { name: 'GPT-5 Synthesis', group: 'Synthesis Model' },
    synth_o4_mini: { name: 'o4-mini Synthesis', group: 'Synthesis Model' },
    synth_gemini25: { name: 'Gemini 2.5 Synthesis', group: 'Synthesis Model' },
    synth_claude45: { name: 'Claude 4.5 Synthesis', group: 'Synthesis Model' },
    synth_grok4: { name: 'Grok 4 Synthesis', group: 'Synthesis Model' },
    synth_qwen3_vl: { name: 'Qwen3-VL Synthesis', group: 'Synthesis Model' },
    synth_doubao16: { name: 'Doubao 1.6 Synthesis', group: 'Synthesis Model' },
    synth_glm46: { name: 'GLM-4.6 Synthesis', group: 'Synthesis Model' },
  },
  stats: {
    error_coverage: { name: 'Mean Error Coverage (EC)', unit: '%', better: 'higher' },
    finding_precision: { name: 'Mean Finding Precision (FP)', unit: '%', better: 'higher' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxSpanTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 7:/i.test(t.caption) &&
        t.rows.some((r) => /^Gemini-2\.5-Pro$/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('paperaudit-bench: Table 7 not found');

    // Detect non-multimodal (*) text-only rows directly from Table 7's figure HTML and exclude them.
    const figMatches =
      html.match(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>[\s\S]*?<\/figure>/gi) ?? [];
    const fig7 = figMatches.find((f) => /Table\s+7:/i.test(f)) ?? '';
    const rawFigText = fig7.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const nonMultimodal = new Set<string>();
    for (const m of rawFigText.matchAll(/\b([A-Za-z0-9._-]+)\*/g)) {
      nonMultimodal.add(m[1]);
    }

    const order: string[] = [];
    const byModel = new Map<string, [number, number, number][]>();
    for (const r of tbl.rows) {
      const name = (r[0] ?? '').trim();
      if (!name || /Detect/i.test(name)) continue;
      const triples = r.slice(1).map(parseTriple).filter((x): x is [number, number, number] => x !== null);
      if (triples.length !== 4) continue;
      if (!byModel.has(name)) {
        order.push(name);
        byModel.set(name, []);
      }
      byModel.get(name)!.push(...triples);
    }

    const rows: LeaderboardRow[] = [];
    for (const raw of order) {
      if (nonMultimodal.has(raw)) continue;
      const triples = byModel.get(raw) ?? [];
      if (triples.length !== 8) continue;
      const meanF1 = round(triples.reduce((s, t) => s + t[0], 0) / 8, 2);
      const meanEc = round(triples.reduce((s, t) => s + t[1], 0) / 8, 2);
      const meanFp = round(triples.reduce((s, t) => s + t[2], 0) / 8, 2);
      const metrics: Record<string, number> = {
        error_coverage: meanEc,
        finding_precision: meanFp,
      };
      for (let i = 0; i < 8; i++) {
        metrics[SYNTH_KEYS[i]] = triples[i][0];
      }
      const model = KNOWN[raw] ? raw : guardSnapshot(raw);
      rows.push({
        model,
        score: meanF1,
        metrics,
      });
    }
    if (rows.length !== 7) {
      throw new Error(`paperaudit-bench: expected 7 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
