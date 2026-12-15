import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Claude-4.5-Sonnet': 'Claude Sonnet 4.5',
};

const board: Leaderboard = {
  benchmark: 'finmragbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.187/',
  feed: 'https://aclanthology.org/2026.findings-acl.187.pdf',
  terms: 'Table 2 from the FinMRAGBench paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Unweighted mean across the five financial multimodal RAG tasks (FV LJS, NR HQR, TG RMS-P, CG PASS, and KR LJS, %) from Table 2.',
  harnesses: 'system',
  parts: {
    fv: { name: 'Fact Verification (LJS)', group: 'Task' },
    nr: { name: 'Numerical Reasoning (HQR)', group: 'Task' },
    tg: { name: 'Table Generation (RMS-P)', group: 'Task' },
    cg: { name: 'Chart Generation (PASS)', group: 'Task' },
    kr: { name: 'Knowledge Reasoning (LJS)', group: 'Task' },
  },
  stats: {
    fvHqr: { name: 'Fact Verification HQR', unit: '%', better: 'higher' },
    nrF1: { name: 'Numerical Reasoning F1', unit: '%', better: 'higher' },
    tgRmsR: { name: 'Table Generation RMS-R', unit: '%', better: 'higher' },
    cgEcr: { name: 'Chart Generation Executability (ECR)', unit: '%', better: 'higher' },
    krHqr: { name: 'Knowledge Reasoning HQR', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Fact Verification\s+Numerical Reasoning\s+Table Generation/, /Table\s+2:\s*Main results on FinMRAGBench/, 6000);
    const out: LeaderboardRow[] = [];
    let advanced = false;

    for (const line of sec.split(/\r?\n/)) {
      if (/with Advanced Methods/i.test(line)) {
        advanced = true;
        continue;
      }
      const m = line.match(/^\s*(.+?)\s+((?:\d+\.\d+\s+){9}\d+\.\d+)\s*$/);
      if (!m) continue;
      const rawLabel = cleanCell(m[1]);
      const n = m[2].trim().split(/\s+/).map(Number);
      const fv = n[0];
      const nr = n[3];
      const tg = n[4];
      const cg = n[7];
      const kr = n[8];
      const score = round((fv + nr + tg + cg + kr) / 5, 2);
      const metrics: Record<string, number> = {
        fv,
        nr,
        tg,
        cg,
        kr,
        fvHqr: n[1],
        nrF1: n[2],
        tgRmsR: n[5],
        cgEcr: n[6],
        krHqr: n[9],
      };

      if (!advanced) {
        const model = MODEL_MAP[rawLabel] ?? guardSnapshot(rawLabel);
        out.push({ model, score, metrics });
        continue;
      }

      // Section 4 & Table 2 footnotes: FinMRAGAgent is full-SFT Qwen3-VL-8B-Instruct (Table 8); ViDoRAG uses GPT-5.1
      const stripped = rawLabel.replace(/[∗*†]+/g, '').trim();
      if (/^Vanilla$/i.test(stripped)) {
        out.push({ model: 'Qwen3-VL-8B-Instruct', harness: 'C2F Retrieval', score, metrics });
      } else if (/^IRCOT$/i.test(stripped)) {
        out.push({ model: 'Qwen3-VL-8B-Instruct', harness: 'IRCOT + C2F', score, metrics });
      } else if (/^ViDoRAG$/i.test(stripped)) {
        out.push({ model: 'GPT-5.1', harness: 'ViDoRAG + C2F', score, metrics });
      } else if (/^FinMRAGAgent/i.test(stripped)) {
        out.push({ model: 'Qwen3-VL-8B-Instruct (FinMRAGAgent SFT)', harness: 'FinMRAGAgent', score, metrics });
      }
    }
    if (out.length !== 19) throw new Error(`finmragbench: expected 19 rows, got ${out.length}`);
    return out;
  },
};

export default board;
