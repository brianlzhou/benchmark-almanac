import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1488.pdf';

// Section 5.1 explicitly specifies Claude-Sonnet-4.5-20250929; Qwen3-VL-235B omits
// Instruct vs Thinking variant so it routes through guardSnapshot.
const MODEL_MAP: Record<string, string> = {
  'CLIP-ViT-B/32': 'CLIP-ViT-B/32',
  'SigLIP2-giant': 'SigLIP2-giant',
  'Qwen3-VL-Embed-8B': 'Qwen3-VL-Embedding-8B',
  RzenEmbed: 'RzenEmbed-7B',
  'BGE-M3': 'BGE-M3',
  'Qwen3-Embedding-8B': 'Qwen3-Embedding-8B',
  'Qwen2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
  'Qwen3-VL-235B': 'Qwen3-VL-235B-A22B',
  'Gemini-3-Flash': 'Gemini 3 Flash',
  'GPT-4o': 'GPT-4o',
  'Claude-Sonnet-4.5': 'Claude-Sonnet-4.5-20250929',
  'Claude Sonnet 4.5': 'Claude-Sonnet-4.5-20250929',
};

const SKIP_METHODS = /^(?:BM25|Session Clustering|User\+Session Clustering|Time Proximity|User\+Spatiotemporal|BundleWeaver \(Ours\)|Relative Improvement)$/i;

const board: Leaderboard = {
  benchmark: 'ibcbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1488/',
  feed: FEED,
  terms: 'Tables 1 and 3 from the IBCBench EMNLP 2026 paper (2026.emnlp-main.1488, ACL Anthology, CC BY 4.0).',
  headline: 'Bundle-level F1 (%) on IBCBench from Tables 1 and 3 across multimodal embedding models and VLM agentic pipelines, with precision, recall, and exact match in stats.',
  harnesses: 'system',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    exactMatch: { name: 'Exact Match (EM)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t1 = sliceBetween(
      text,
      /Type\s+Method\s+Precision\s+Recall\s+F1\s+EM/,
      /Table 1:\s*Performance comparison of different methods on IBCBench\./,
      3500,
    );
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    const captionEmbeds = new Set(['BGE-M3', 'Qwen3-Embedding-8B']);
    const vlmDecModels = new Set(['Qwen2.5-VL-72B', 'Qwen3-VL-235B', 'Gemini-3-Flash', 'GPT-4o', 'Claude-Sonnet-4.5']);

    for (const line of t1.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:Multimodal|Embedding|Caption \+ Text Embedding|Heuristic|Metadata Augmentation|VLM Two-Stage|Decompose & Rerank)\s+)?([A-Za-z][A-Za-z0-9.+\-\/ ()]*?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw) || SKIP_METHODS.test(raw)) continue;
      const prec = Number(m[2]);
      const rec = Number(m[3]);
      const f1 = Number(m[4]);
      const em = Number(m[5]);
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      if (captionEmbeds.has(raw)) {
        rows.push({
          model,
          harness: 'Caption + Text Embedding',
          models: [model, guardSnapshot('GPT-4o')],
          score: f1,
          metrics: { precision: prec, recall: rec, exactMatch: em },
        });
      } else if (vlmDecModels.has(raw)) {
        const key = `${model}|VLM Two-Stage Decompose & Rerank`;
        seen.add(key);
        rows.push({
          model,
          harness: 'VLM Two-Stage Decompose & Rerank',
          models: [model, 'RzenEmbed-7B'],
          score: f1,
          metrics: { precision: prec, recall: rec, exactMatch: em },
        });
      } else {
        rows.push({
          model,
          score: f1,
          metrics: { precision: prec, recall: rec, exactMatch: em },
        });
      }
    }

    // Table 3: BundleWeaver across 4 VLM backbones (uses RzenEmbed-7B for base retrieval, Appendix D).
    const t3 = sliceBetween(
      text,
      /Backbone\s+Method\s+Precision\s+Recall\s+F1\s+EM/,
      /Table 3:\s*Performance w\.r\.t\. different VLM backbones\./,
      2500,
    );
    const t3Lines = t3.split(/\r?\n/).map((l) => l.slice(0, 92));
    // Extract pairs of (Dec. & Re., BundleWeaver) in the fixed 4-backbone order verified by headers.
    const backbones: string[] = [];
    const bwNums: number[][] = [];
    for (const l of t3Lines) {
      if (/\bQwen3-VL-235B\b/.test(l)) backbones.push('Qwen3-VL-235B');
      else if (/\bGemini-3-Flash\b/.test(l)) backbones.push('Gemini-3-Flash');
      else if (/\bClaude Sonnet 4\.5\b/.test(l)) backbones.push('Claude Sonnet 4.5');
      else if (/\bGPT-4o\b/.test(l)) backbones.push('GPT-4o');
      const bm = l.match(/BundleWeaver\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (bm) bwNums.push([Number(bm[1]), Number(bm[2]), Number(bm[3]), Number(bm[4])]);
    }
    if (backbones.length !== 4 || bwNums.length !== 4) {
      throw new Error(`IBCBench Table 3 parse mismatch: backbones=${backbones.length}, bw=${bwNums.length}`);
    }
    for (let i = 0; i < 4; i++) {
      const model = guardSnapshot(MODEL_MAP[backbones[i]] ?? backbones[i]);
      const [prec, rec, f1, em] = bwNums[i];
      const key = `${model}|BundleWeaver`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({
        model,
        harness: 'BundleWeaver',
        models: [model, 'RzenEmbed-7B'],
        score: f1,
        metrics: { precision: prec, recall: rec, exactMatch: em },
      });
    }

    if (rows.length < 15) throw new Error('IBCBench parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
