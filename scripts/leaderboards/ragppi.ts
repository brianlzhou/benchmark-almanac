import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.eacl-long.203.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.23823';

interface ParsedRow {
  label: string;
  f1: number;
  f2: number;
  m1: number;
  m2: number;
  m3: number;
  ensemble: number;
}

const ROW_RE =
  /(GPT-4\.1|Gemini 2\.0 flash|MedLlama|Vanila \+ Re-rank|GraphRAG|MedRAG|GraPPI|GeneGPT)\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%/;

export default {
  benchmark: 'ragppi',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from RAGPPI (ACL Anthology 2026.eacl-long.203, Table 4), licensed under CC BY 4.0.',
  headline:
    'Ensemble LLM auto-evaluator accuracy (0 to 100 scale) from Table 4 across standalone LLMs and RAG systems retrieving from the RAGPPI curated paper corpus, with atomic fact cosine similarity (F1), low-similarity fact count (F2), sub-evaluator accuracies (M1 to M3), and default-corpus RAG scores reported as stats. Section 4 confirms MedRAG uses GPT-4.1 and GraPPI uses undated Gemini 2.0 Flash.',
  harnesses: 'system',
  aliases: {
    'GPT-4.1': 'gpt-4-1',
  },
  stats: {
    factSimilarity: {
      name: 'Atomic Fact Similarity (F1)',
      unit: 'score',
      better: 'higher',
      note: 'Mean cosine similarity between generated atomic facts and reference abstracts (Table 4).',
    },
    lowSimFacts: {
      name: 'Low-Similarity Fact Count (F2)',
      unit: 'count',
      better: 'lower',
      note: 'Mean count of low-similarity outlier atomic facts per answer (Table 4).',
    },
    m1Accuracy: {
      name: 'Sub-Evaluator M1 Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Accuracy rated by atomic-fact similarity sub-evaluator M1 (Table 4).',
    },
    m2Accuracy: {
      name: 'Sub-Evaluator M2 Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Accuracy rated by low-similarity fact count sub-evaluator M2 (Table 4).',
    },
    m3Accuracy: {
      name: 'Sub-Evaluator M3 Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Accuracy rated by global semantic alignment sub-evaluator M3 (Table 4).',
    },
    defaultCorpusScore: {
      name: 'Default Corpus Ensemble Score',
      unit: 'score',
      better: 'higher',
      note: 'Ensemble accuracy (0 to 100 scale) when retrieving from each bio-RAG system default corpus instead of the RAGPPI paper corpus (Table 4).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 4:\s*Performance of LLM- and RAG-based models/i,
      /of the atomic facts with the reference/i,
      3500,
    );

    const parsed: ParsedRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(ROW_RE);
      if (!m) continue;
      parsed.push({
        label: m[1],
        f1: Number(m[2]),
        f2: Number(m[3]),
        m1: Number(m[4]),
        m2: Number(m[5]),
        m3: Number(m[6]),
        ensemble: Number(m[7]),
      });
    }

    // Table 4 has 10 rows in exact order:
    // 0..2: LLM-based (GPT-4.1, Gemini 2.0 flash, MedLlama)
    // 3..4: General RAG-based our corpus (Vanila + Re-rank, GraphRAG)
    // 5..7: Bio RAG-based default corpus (MedRAG, GraPPI, GeneGPT)
    // 8..9: Bio RAG-based our corpus (MedRAG, GraPPI)
    if (parsed.length !== 10 || parsed[5].label !== 'MedRAG' || parsed[8].label !== 'MedRAG' || parsed[9].label !== 'GraPPI') {
      throw new Error(`ragppi: unexpected Table 4 row layout (${parsed.length} rows)`);
    }

    const defaultScores = new Map<string, number>([
      [parsed[5].label, parsed[5].ensemble],
      [parsed[6].label, parsed[6].ensemble],
    ]);

    const keepIndices = [0, 1, 2, 3, 4, 8, 9];
    const rows: LeaderboardRow[] = [];
    for (const idx of keepIndices) {
      const r = parsed[idx];
      const metrics: Record<string, number> = {
        factSimilarity: r.f1,
        lowSimFacts: r.f2,
        m1Accuracy: r.m1,
        m2Accuracy: r.m2,
        m3Accuracy: r.m3,
      };
      if (idx >= 8 && defaultScores.has(r.label)) {
        metrics.defaultCorpusScore = defaultScores.get(r.label)!;
      }

      if (r.label === 'GPT-4.1') {
        rows.push({ model: 'GPT-4.1', score: r.ensemble, metrics });
      } else if (r.label === 'Gemini 2.0 flash') {
        rows.push({ model: guardSnapshot('Gemini 2.0 Flash'), score: r.ensemble, metrics });
      } else if (r.label === 'MedLlama') {
        rows.push({ model: 'JSL-MedLlama-3-8B-v2.0', score: r.ensemble, metrics });
      } else if (r.label === 'Vanila + Re-rank') {
        rows.push({ model: 'Vanilla RAG + Re-rank', score: r.ensemble, metrics });
      } else if (r.label === 'GraphRAG') {
        rows.push({ model: 'GraphRAG', score: r.ensemble, metrics });
      } else if (r.label === 'MedRAG') {
        rows.push({ model: 'GPT-4.1', harness: 'MedRAG', score: r.ensemble, metrics });
      } else if (r.label === 'GraPPI') {
        rows.push({ model: guardSnapshot('Gemini 2.0 Flash'), harness: 'GraPPI', score: r.ensemble, metrics });
      }
    }

    if (rows.length !== 7) {
      throw new Error(`ragppi: expected 7 rows (3 LLMs + 4 paper-corpus RAG systems), got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
