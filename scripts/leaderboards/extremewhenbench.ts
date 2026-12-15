// ExtremeWhenBench (EMNLP 2026) evaluates hour-scale video temporal grounding across open and closed Video-LLMs and CLIP retrieval.
// Tables 1, 2, and 8 report ExtremeWhenBench mIoU (scaled x100 to %), Charades-STA mIoU, collapse ratio, hybrid pipeline mIoU, and prompt tokens.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const URL = 'https://aclanthology.org/2026.emnlp-main.2112/';
const FEED = 'https://aclanthology.org/2026.emnlp-main.2112.pdf';

const board: Leaderboard = {
  benchmark: 'extremewhenbench',
  url: URL,
  feed: FEED,
  static: 'paper',
  terms: 'ExtremeWhenBench (EMNLP 2026), Tables 1, 2, and 8. ACL Anthology, CC BY 4.0.',
  headline: 'Mean intersection over union (mIoU, %) on hour-scale ExtremeWhenBench natural-language temporal grounding (Tables 1 and 2).',
  stats: {
    charadesMiou: { name: 'Charades-STA mIoU', unit: '%', better: 'higher', note: 'Short-clip Charades-STA temporal grounding mIoU from Table 1.' },
    collapseRatio: { name: 'Charades-to-ExtremeWhenBench ratio', unit: 'score', better: 'lower', note: 'Charades-STA mIoU divided by ExtremeWhenBench mIoU.' },
    promptTokens: { name: 'Reference prompt tokens', unit: 'tokens', better: 'lower', note: 'Prompt tokens measured on the 59.0-minute median reference video in Table 8.' },
  },
  async fetch() {
    const text = await pdfText(FEED);

    // Table 8: per-model frame count and prompt tokens on the 59.0-minute reference video.
    const t8 = sliceBetween(text, /Model\s+Sampling\s+N\s+Encoding\s+Context\s+Prompt tokens/i, /Table 8:/i, 4000);
    const configByKey = new Map<string, { setting: string; promptTokens?: number }>();
    for (const line of t8.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(Qwen3\.5-9B|InternVL3\.5-8B|LLaVA-OneVision-7B|LLaVA-NextVideo-7B|GPT-5\.4|Gemini-2\.5-flash|Gemini-3\.5-flash|CLIP ViT-L\/14-336)\s+(uniform, full span|auto-fps, full span|1 fps)\s+(≤?[\d,]+|—)\s+(.+?)\s+([\d,]+|—)\s+([\d,]+|—)\s*$/,
      );
      if (!m) continue;
      const key = m[1].toLowerCase();
      const sampling = m[2].trim();
      const nStr = m[3].trim();
      const encoding = cleanCell(m[4]);
      const pTok = m[6] === '—' ? undefined : Number(m[6].replace(/,/g, ''));
      let setting: string;
      if (key.startsWith('clip')) setting = '1 fps frame retrieval';
      else if (sampling.startsWith('auto-fps')) setting = `auto-fps (${nStr} frames)`;
      else if (/mosaic/i.test(encoding)) setting = `${nStr} frames (8x8 mosaic)`;
      else setting = `${nStr} frames`;
      configByKey.set(key, { setting, promptTokens: Number.isFinite(pTok) ? pTok : undefined });
    }

    // Table 1: left half contains Model, Charades mIoU, Ours mIoU, Ratio (right half has Figure 3 ticks).
    const t1 = sliceBetween(text, /Model\s+Charades\s+Ours\s+Ratio/i, /Table 1:/i, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of t1.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(Qwen3\.5-9B|InternVL3\.5-8B|LLaVA-OneVision-7B|LLaVA-NextVideo-7B|GPT-5\.4|Gemini-2\.5-flash|Gemini-3\.5-flash|CLIP ViT-L\/14-336)(?:\s*\([^)]*\))?\s+(\d*\.\d+)\s+(\d*\.\d+)\s+(\d+(?:\.\d+)?)×/,
      );
      if (!m) continue;
      const rawName = m[1];
      const charades = round(Number(m[2]) * 100, 2);
      const ours = round(Number(m[3]) * 100, 2);
      const ratio = Number(m[4]);
      const cfg = configByKey.get(rawName.toLowerCase());
      const canonical = rawName
        .replace(/^Gemini-2\.5-flash$/i, 'Gemini 2.5 Flash')
        .replace(/^Gemini-3\.5-flash$/i, 'Gemini 3.5 Flash');
      const metrics: Record<string, number> = {
        charadesMiou: charades,
        collapseRatio: ratio,
      };
      if (cfg?.promptTokens !== undefined) metrics.promptTokens = cfg.promptTokens;
      rows.push({
        model: guardSnapshot(canonical),
        score: ours,
        setting: cfg?.setting,
        metrics,
      });
    }

    // Table 2: two-stage retrieve-then-ground hybrid (CLIP top-3 + Qwen3.5-9B at N=768).
    const t2 = sliceBetween(text, /Pipeline\s+context\s+mIoU/i, /Table 2:/i, 2000);
    const hm = t2.match(/Retrieval\s*\+\s*Video-LLM Grounding\s+\d+\s*min\s+(\d*\.\d+)/i);
    if (hm) {
      rows.push({
        model: 'CLIP ViT-L/14-336 + Qwen3.5-9B',
        models: ['CLIP ViT-L/14-336', 'Qwen3.5-9B'],
        setting: 'top-3 retrieve-then-ground, 768 frames (6 min context)',
        score: round(Number(hm[1]) * 100, 2),
      });
    }

    if (rows.length < 8) throw new Error(`extremewhenbench: expected at least 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
