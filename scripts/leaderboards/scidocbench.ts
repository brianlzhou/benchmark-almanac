import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2609.05141';

// Qwen3.8-Max snapshot date is not stated in the paper, so keep it unaliased/guarded.
const MODEL_MAP: Record<string, string> = {
  'Qwen3.8-Max': 'Qwen3.8-Max (snapshot unspecified)',
};

export default {
  benchmark: 'scidocbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SciDocBench (arXiv:${ARXIV}) HTML Tables 2 and 3, licensed under CC BY 4.0.`,
  headline: 'Overall SciDocBench score (0 to 100 scale) across all 496 document-representation instances from Table 2 plus the base Qwen3.6-27B evaluation from Table 3, with evaluation-setting and capability-group scores in parts.',
  parts: {
    enImages: { name: 'English All Images First', group: 'Evaluation Setting' },
    enInterleaved: { name: 'English Markdown Interleaved', group: 'Evaluation Setting' },
    zhImages: { name: 'Chinese All Images First', group: 'Evaluation Setting' },
    zhInterleaved: { name: 'Chinese Markdown Interleaved', group: 'Evaluation Setting' },
    documentPerception: { name: 'Document Perception', group: 'Capability Group' },
    informationExtraction: { name: 'Information Extraction', group: 'Capability Group' },
    evidenceVerification: { name: 'Evidence Verification', group: 'Capability Group' },
    crossDocument: { name: 'Cross-Document', group: 'Capability Group' },
    reconstrExec: { name: 'Reconstruction and Execution', group: 'Capability Group' },
    paperCode: { name: 'Paper-Code', group: 'Capability Group' },
    datasetUnderstanding: { name: 'Dataset Understanding', group: 'Capability Group' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /SciDocBench leaderboard/i.test(x.caption),
    );
    if (!t2) throw new Error('scidocbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[1]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['enImages', 2], ['enInterleaved', 3], ['zhImages', 4], ['zhInterleaved', 5],
        ['documentPerception', 6], ['informationExtraction', 7], ['evidenceVerification', 8],
        ['crossDocument', 9], ['reconstrExec', 10], ['paperCode', 11], ['datasetUnderstanding', 12],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true }),
        score: round(overall, 2),
        metrics,
      });
    }

    // Add unmodified Qwen3.6-27B baseline from Table 3 (same 496-instance protocol); skip SFT/GRPO fine-tunes.
    const t3 = tables.find(
      (x) => /Table 3\b/i.test(x.caption) && /Post-training effectiveness/i.test(x.caption),
    );
    if (t3) {
      for (const r of t3.rows.slice(4)) {
        const raw = (r[0] ?? '').trim();
        if (!/^Qwen3\.6-27B$/i.test(raw)) continue;
        const overall = firstNum(r[1]);
        if (overall === undefined) continue;
        const metrics: Record<string, number> = {};
        const cols: [string, number][] = [
          ['documentPerception', 2], ['informationExtraction', 3], ['evidenceVerification', 4],
          ['crossDocument', 5], ['reconstrExec', 6], ['paperCode', 7], ['datasetUnderstanding', 8],
          ['enImages', 9], ['enInterleaved', 10], ['zhImages', 11], ['zhInterleaved', 12],
        ];
        for (const [k, idx] of cols) {
          const v = firstNum(r[idx]);
          if (v !== undefined) metrics[k] = round(v, 2);
        }
        rows.push({
          model: 'Qwen3.6 27B',
          score: round(overall, 2),
          metrics,
        });
      }
    }

    if (rows.length < 14) throw new Error(`scidocbench: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
