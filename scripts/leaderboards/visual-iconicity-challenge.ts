import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.acl-long.1907.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2510.08482';

export default {
  benchmark: 'visual-iconicity-challenge',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from Visual Iconicity Challenge (ACL 2026, Tables 3, 4, and 8), licensed under CC BY 4.0.`,
  parts: {
    handshape: { name: 'Phonology: Handshape', unit: 'score', better: 'higher' },
    location: { name: 'Phonology: Location', unit: 'score', better: 'higher' },
    path_shape: { name: 'Phonology: Path Shape', unit: 'score', better: 'higher' },
    path_repetition: { name: 'Phonology: Path Repetition', unit: 'score', better: 'higher' },
    handedness: { name: 'Phonology: Handedness', unit: 'score', better: 'higher' },
    transparency_10: { name: 'Transparency (10-option)', unit: 'score', better: 'higher' },
    transparency_96: { name: 'Transparency (96-option)', unit: 'score', better: 'higher' },
    iconicity_rho: { name: 'Graded Iconicity (Spearman rho)', unit: 'score', better: 'higher' },
  },
  headline:
    'Zero-shot mean phonological form prediction accuracy (0 to 1 scale) across all five phonological features from Appendix Table 8 of the Visual Iconicity Challenge paper (ACL 2026), alongside Sign Transparency accuracies (Table 3) and Graded Iconicity Spearman rho correlations (Table 4). Undated GPT-4o and Gemini-2.5-Pro checkpoints, bare Qwen3-VL variants, and unspecified MiMo-VL-7B variant are guarded.',
  aliases: {
    'Gemini-3.1-Pro': 'gemini-3-1-pro',
    'Gemini-3-Flash': 'gemini-3-flash',
    'GPT-5.4': 'gpt-5-4',
    'GPT-5': 'gpt-5',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'LLaVA-OV-72B': 'llava-onevision-72b',
    'LLaVA-OV-7B': 'llava-onevision-7b',
    'Gemma-3-27B': 'gemma-3-27b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    // Table 8: full phonology results
    const sec8 = sliceBetween(
      text,
      /Full Results Tables for Phonology/i,
      /Table 8:\s*Phonological form prediction accuracy/i,
      5000,
    );
    const rows8 = parsePdfRows(sec8, {
      minNums: 6,
      maxNums: 6,
      skipRe: /^(?:Human|Random|Closed-source|Open-source|Model)/i,
    });

    // Table 3: Transparency (right column of page 41106)
    const sec3 = sliceBetween(text, /96 options\s+10 options/i, /Table 3:\s*Transparency task accuracy/i, 4000);
    const transMap = new Map<string, [number, number]>();
    for (const line of sec3.split(/\r?\n/)) {
      const m = line.match(
        /\s{2,}(Gemini-3\.1-Pro|Gemini-3-Flash|GPT-5\.4|GPT-5|Gemini-2\.5-Pro|GPT-4o|Qwen3-VL-32B|Qwen2\.5-VL-32B|MiMo-VL-7B|Qwen2\.5-VL-72B|Qwen3-VL-4B|LLaVA-OV-72B|VideoLLaMA2-72B|Gemma-3-27B|VideoLLaMA2-7B|Qwen2\.5-VL-7B|LLaVA-OV-7B)\s+(0\.\d+)\s+(0\.\d+)\s*$/,
      );
      if (m) transMap.set(m[1], [Number(m[2]), Number(m[3])]);
    }

    // Table 4: Iconicity (left column of page 41108)
    const sec4 = sliceBetween(text, /Model\s+ρ\s+κw/i, /Table 4:\s*Graded iconicity rating results/i, 4000);
    const iconMap = new Map<string, number>();
    for (const line of sec4.split(/\r?\n/)) {
      const left = line.slice(0, 62);
      const m = left.match(
        /^\s*(Gemini-3\.1-Pro|Gemini-3-Flash|GPT-5\.4|GPT-5|Gemini-2\.5-Pro|GPT-4o|Qwen3-VL-32B|Qwen2\.5-VL-32B|MiMo-VL-7B|Qwen2\.5-VL-72B|Qwen3-VL-4B|LLaVA-OV-72B|VideoLLaMA2-72B|Gemma-3-27B|VideoLLaMA2-7B|Qwen2\.5-VL-7B|LLaVA-OV-7B)\s+(0\.\d+)/,
      );
      if (m && !left.includes('†')) iconMap.set(m[1], Number(m[2]));
    }

    const rows = rows8.map((r) => {
      const tr = transMap.get(r.label);
      const ic = iconMap.get(r.label);
      const metrics: Record<string, number> = {
        handshape: r.nums[0],
        location: r.nums[1],
        path_shape: r.nums[2],
        path_repetition: r.nums[3],
        handedness: r.nums[4],
      };
      if (tr) {
        metrics.transparency_96 = tr[0];
        metrics.transparency_10 = tr[1];
      }
      if (ic !== undefined) metrics.iconicity_rho = ic;
      const model = /^MiMo-VL-7B$/i.test(r.label) ? 'MiMo-VL-7B (variant unspecified)' : guardSnapshot(r.label);
      return {
        model,
        score: r.nums[5],
        metrics,
      };
    });
    if (rows.length < 15) throw new Error(`visual-iconicity-challenge: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
