import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.17027';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'HunyuanImage-3.0': 'hunyuanimage-3-0',
  'GPT-Image-1': 'gpt-image-1',
  'Seedream-4.0': 'seedream-4-0',
  Nanobanana: 'gemini-2-5-flash-image-preview-nano-banana',
  'Flux2-flex': 'flux-2-flex',
  'GPT-Image-1.5': 'gpt-image-1-5',
  'Nanobanana-Pro': 'gemini-3-pro-image-preview-nano-banana-pro',
  'Qwen3-235B-Instruct': 'qwen3-235b-a22b-instruct-jul-2025',
  'Gemini-3-Flash': 'gemini-3-flash',
  'Gemini-3-Pro': 'gemini-3-pro',
};

function mapRow(raw: string): { model: string; harness?: string } {
  if (/^Qwen3-ImgCoder$/i.test(raw)) {
    return { model: 'Qwen3-235B-Instruct', harness: 'ImgCoder' };
  }
  if (/^Gemini-3-Flash-ImgCoder$/i.test(raw)) {
    return { model: 'Gemini-3-Flash', harness: 'ImgCoder' };
  }
  if (/^Gemini-3-Pro-ImgCoder$/i.test(raw)) {
    return { model: 'Gemini-3-Pro', harness: 'ImgCoder' };
  }
  return { model: KNOWN[raw] ? raw : guardSnapshot(raw) };
}

export default {
  benchmark: 'scigenbench-synthesis',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from SciGenBench (arXiv:2601.17027, Tables 2 and 3), available under the arXiv perpetual non-exclusive license.',
  harnesses: 'system',
  parts: {
    math: { name: 'Math', group: 'Subject' },
    physics: { name: 'Physics', group: 'Subject' },
    chemistry: { name: 'Chemistry', group: 'Subject' },
    biology: { name: 'Biology', group: 'Subject' },
    universal: { name: 'Universal', group: 'Subject' },
  },
  stats: {
    judge_cf: { name: 'Correctness & Fidelity (0-2)', unit: 'score', better: 'higher' },
    judge_lp: { name: 'Layout & Precision (0-2)', unit: 'score', better: 'higher' },
    judge_ro: { name: 'Readability & Occlusion (0-2)', unit: 'score', better: 'higher' },
    judge_sp: { name: 'Scientific Plausibility (0-2)', unit: 'score', better: 'higher' },
    judge_er: { name: 'Expressiveness & Richness (0-2)', unit: 'score', better: 'higher' },
    psnr: { name: 'PSNR', unit: 'score', better: 'higher' },
    ssim: { name: 'SSIM', unit: 'score', better: 'higher' },
    clip: { name: 'CLIP Score', unit: 'score', better: 'higher' },
    fid: { name: 'FID', unit: 'score', better: 'lower' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl2 = tables.find(
      (t) =>
        /Table 2\s*:/i.test(t.caption) &&
        t.rows.some((r) => /Nanobanana-Pro/i.test(r[0] ?? '')),
    );
    const tbl3 = tables.find(
      (t) =>
        /Table 3\s*:/i.test(t.caption) &&
        t.rows.some((r) => /Nanobanana-Pro/i.test(r[0] ?? '')),
    );
    if (!tbl2) throw new Error('scigenbench-synthesis: Table 2 not found');

    const bySubject = new Map<string, [number, number, number, number, number]>();
    if (tbl3) {
      for (const r of tbl3.rows) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
        if (nums.length >= 10) {
          bySubject.set(raw, [nums[0], nums[2], nums[4], nums[6], nums[8]]);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tbl2.rows) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        isRefRow(raw) ||
        /^(Open-source T2I Models|Closed-source T2I Models|ImgCoder)$/i.test(raw)
      ) {
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 10) continue;
      const [rInv, cf, lp, ro, sp, er, psnr, ssim, clip, fid] = nums;
      const { model, harness } = mapRow(raw);
      const metrics: Record<string, number> = {
        judge_cf: cf,
        judge_lp: lp,
        judge_ro: ro,
        judge_sp: sp,
        judge_er: er,
        psnr,
        ssim,
        clip,
        fid,
      };
      const subj = bySubject.get(raw);
      if (subj) {
        metrics.math = subj[0];
        metrics.physics = subj[1];
        metrics.chemistry = subj[2];
        metrics.biology = subj[3];
        metrics.universal = subj[4];
      }
      rows.push({
        model,
        score: rInv,
        ...(harness ? { harness } : {}),
        metrics,
      });
    }
    if (rows.length !== 11) {
      throw new Error(`scigenbench-synthesis: expected 11 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
