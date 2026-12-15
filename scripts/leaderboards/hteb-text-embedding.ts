import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.28190';

// Table 22 abbreviates these public model names. Match the original labels across both tables.
const MODEL_MAP: Record<string, string> = {
  'all-minilm-l12-v2': 'all-MiniLM-L12-v2',
  'all-mpnet-base-v2': 'all-mpnet-base-v2',
  'mxbai-emb-large-v1': 'mxbai-embed-large-v1',
  'stella-en-400m-v5': 'stella_en_400M_v5',
  'jasper-600m': 'Jasper-Token-Compression-600M',
  // The paper abbreviates the text model as "Jina-Emb-v5-Small".
  // https://huggingface.co/jinaai/jina-embeddings-v5-text-small
  'jina-emb-v5-small': 'jina-embeddings-v5-text-small',
  'f2llm-v2-4b': 'F2LLM-v2-4B',
  'e5-mistral-7b-it': 'e5-mistral-7b-instruct',
  'llama-nemotron-8b': 'llama-embed-nemotron-8b',
  'qwen3-emb-8b': 'Qwen3-Embedding-8B',
  'nv-embed-v2': 'NV-Embed-v2',
};

const board: Leaderboard = {
  benchmark: 'hteb-text-embedding',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 22 English HTEB Total score (%) averaged equally across lexical/stylistic, length, and language perturbation axes, paired with untransformed original scores and Table 23 multilingual HTEB totals where evaluated.',
  parts: {
    lexStyl: { name: 'Lexical & Stylistic', unit: '%', better: 'higher' },
    length: { name: 'Length', unit: '%', better: 'higher' },
    language: { name: 'Language', unit: '%', better: 'higher' },
  },
  stats: {
    originalEn: { name: 'Original English Score', unit: '%', better: 'higher' },
    multilingualHteb: { name: 'Multilingual HTEB Total', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t22 = tables.find((t) => /^Table\s*22\b/i.test(t.caption.trim()));
    if (!t22) throw new Error('hteb-text-embedding: Table 22 not found');
    const t23 = tables.find((t) => /^Table\s*23\b/i.test(t.caption.trim()));

    const multiByModel = new Map<string, number>();
    if (t23) {
      for (const r of t23.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        const tot = firstNum(r[5]);
        if (raw && !isRefRow(raw) && tot !== undefined) {
          multiByModel.set(raw.toLowerCase(), tot);
        }
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of t22.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[5]);
      if (score === undefined) continue;

      const key = raw.toLowerCase();
      const model = MODEL_MAP[key] ?? raw;
      const metrics: Record<string, number> = {};
      const lexStyl = firstNum(r[2]);
      const length = firstNum(r[3]);
      const language = firstNum(r[4]);
      const orig = firstNum(r[1]);
      const ml = multiByModel.get(key);
      if (lexStyl !== undefined) metrics.lexStyl = lexStyl;
      if (length !== undefined) metrics.length = length;
      if (language !== undefined) metrics.language = language;
      if (orig !== undefined) metrics.originalEn = orig;
      if (ml !== undefined) metrics.multilingualHteb = ml;

      out.push({
        model,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
