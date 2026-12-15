import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTablesRaw, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2512.00473';

// Paper v1 is dated 29 Nov 2025 (before Qwen-Image-2512 and Nano Banana Pro).
const MODEL_MAP: Record<string, string> = {
  'FLUX-Pro': 'FLUX.1 Pro',
  'Nano-Banana': 'Gemini 2.5 Flash Image Preview (nano-banana)',
  'SeedDream 3.0': 'Seedream 3.0',
  'SD-3.5-Large': 'Stable Diffusion 3.5 Large',
  'FLUX.1-dev': 'FLUX.1-dev',
  'FLUX.1-Kontext': 'FLUX.1-Kontext (variant unspecified)',
};

export default {
  benchmark: 'realbench-realgen',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RealBench in RealGen (arXiv:${ARXIV}) HTML Table 1, licensed under CC BY 4.0.`,
  aliases: {
    'FLUX.1-dev': 'flux-1-dev',
  },
  headline: 'RealBench unweighted mean of the five complete photorealism scores (Forensic-Chat, OmniAID, Effort, GPT-5-Prompt Detector-Scoring, and VS Real Arena-Scoring) from Table 1, with individual photorealism scores in parts and VS Others plus aesthetic and alignment metrics in stats.',
  parts: {
    forensicChat: { name: 'Forensic-Chat', group: 'Detector-Scoring' },
    omniAid: { name: 'OmniAID', group: 'Detector-Scoring' },
    effort: { name: 'Effort', group: 'Detector-Scoring' },
    gpt5Prompt: { name: 'GPT-5-Prompt', group: 'Detector-Scoring' },
    vsReal: { name: 'VS Real', group: 'Arena-Scoring' },
  },
  stats: {
    vsOthers: { name: 'Arena-Scoring VS Others', unit: 'score', better: 'higher' },
    pickScore: { name: 'PickScore', unit: 'score', better: 'higher' },
    clip: { name: 'CLIP', unit: 'score', better: 'higher' },
    hpsV21: { name: 'HPSv2.1', unit: 'score', better: 'higher' },
    hpsV3: { name: 'HPSv3', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 1\b/i.test(x.caption) && /RealBench/i.test(x.caption),
    );
    if (!t) throw new Error('realbench-realgen: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /T2I Model/i.test(raw)) continue;

      const forensicChat = firstNum(r[1]);
      const omniAid = firstNum(r[2]);
      const effort = firstNum(r[3]);
      const gpt5Prompt = firstNum(r[4]);
      const vsReal = firstNum(r[5]);
      if (
        forensicChat === undefined ||
        omniAid === undefined ||
        effort === undefined ||
        gpt5Prompt === undefined ||
        vsReal === undefined
      ) {
        continue;
      }

      const mean = round((forensicChat + omniAid + effort + gpt5Prompt + vsReal) / 5, 2);
      const metrics: Record<string, number> = {
        forensicChat: round(forensicChat, 2),
        omniAid: round(omniAid, 2),
        effort: round(effort, 2),
        gpt5Prompt: round(gpt5Prompt, 2),
        vsReal: round(vsReal, 2),
      };
      const vsOthers = firstNum(r[6]);
      const pickScore = firstNum(r[7]);
      const clip = firstNum(r[8]);
      const hpsV21 = firstNum(r[9]);
      const hpsV3 = firstNum(r[10]);
      if (vsOthers !== undefined) metrics.vsOthers = round(vsOthers, 2);
      if (pickScore !== undefined) metrics.pickScore = round(pickScore, 2);
      if (clip !== undefined) metrics.clip = round(clip, 2);
      if (hpsV21 !== undefined) metrics.hpsV21 = round(hpsV21, 2);
      if (hpsV3 !== undefined) metrics.hpsV3 = round(hpsV3, 2);

      const isPromptOpt = /\*$/.test(raw);
      const cleanName = raw.replace(/\*+$/, '').trim();
      if (/^Ours$/i.test(cleanName)) {
        // Section 5.1: RealGen (Detection-GRPO on FLUX.1-dev); Ours* adds Qwen3-4B-Instruct prompt rewrite.
        if (isPromptOpt) {
          rows.push({
            model: 'RealGen',
            models: ['RealGen', 'Qwen3-4B-Instruct (snapshot unspecified)'],
            setting: 'Prompt Optimization',
            score: mean,
            metrics,
          });
        } else {
          rows.push({
            model: 'RealGen',
            score: mean,
            metrics,
          });
        }
      } else {
        const mapped = MODEL_MAP[cleanName] ?? cleanName;
        rows.push({
          model: guardSnapshot(mapped),
          score: mean,
          metrics,
        });
      }
    }

    if (rows.length < 14) throw new Error(`realbench-realgen: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
