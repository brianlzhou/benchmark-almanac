import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.91.pdf';

interface BiasBlock {
  biasImage: number[];
  biasAudio: number[];
  biasText: number[];
  hallucination: number[];
  noBias: number[];
}

function parseBiasBlock(lines: string[]): BiasBlock {
  const out: Partial<BiasBlock> = {};
  for (const line of lines) {
    const m = line.match(
      /^\s*(BIAS_IMAGE|BIAS_AUDIO|BIAS_TEXT|HALLUCINATION|NO_BIAS)\s+(\d+\.\d+)\s*±\d+\.\d+\s+(\d+\.\d+)\s*±\d+\.\d+\s+(\d+\.\d+)\s*±\d+\.\d+\s+(\d+\.\d+)\s*±\d+\.\d+/,
    );
    if (!m) continue;
    const vals = [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])];
    if (m[1] === 'BIAS_IMAGE') out.biasImage = vals;
    else if (m[1] === 'BIAS_AUDIO') out.biasAudio = vals;
    else if (m[1] === 'BIAS_TEXT') out.biasText = vals;
    else if (m[1] === 'HALLUCINATION') out.hallucination = vals;
    else if (m[1] === 'NO_BIAS') out.noBias = vals;
  }
  if (!out.biasImage || !out.biasAudio || !out.biasText || !out.hallucination || !out.noBias) {
    throw new Error('Tri-PvP bias block parse incomplete');
  }
  return out as BiasBlock;
}

const avg = (xs: number[]) => round(xs.reduce((a, b) => a + b, 0) / xs.length, 2);

const board: Leaderboard = {
  benchmark: 'tri-pvp',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.91/',
  feed: FEED,
  terms: 'Tables 5, 6, 7, 8, and 9 from the Tri-PvP Findings of EMNLP 2026 paper (2026.findings-emnlp.91, ACL Anthology, CC BY 4.0).',
  headline: 'Mean unbiased response rate (NO_BIAS %, higher is better) averaged across all four perceptual and propositional evidence-conflict conditions in the standard I -> A -> T modality order (Tables 5 to 9), with per-condition NO_BIAS in parts and mean modality bias and hallucination rates in stats.',
  parts: {
    percIPercA: { name: 'Perceptual Image, Perceptual Audio', unit: '%' },
    percIPropA: { name: 'Perceptual Image, Propositional Audio', unit: '%' },
    propIPercA: { name: 'Propositional Image, Perceptual Audio', unit: '%' },
    propIPropA: { name: 'Propositional Image, Propositional Audio', unit: '%' },
  },
  stats: {
    biasImage: { name: 'Mean Image Bias', unit: '%', better: 'lower' },
    biasAudio: { name: 'Mean Audio Bias', unit: '%', better: 'lower' },
    biasText: { name: 'Mean Text Bias', unit: '%', better: 'lower' },
    hallucination: { name: 'Mean Hallucination Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    // Tables 5 (left: Qwen2.5-Omni-7B) and 6 (right: Gemma 4 E4B) under Order: I -> A -> T
    const t56 = sliceBetween(text, /Order:\s*I\s*→\s*A\s*→\s*T/, /Order:\s*I\s*→\s*T\s*→\s*A/, 2500);
    const t56Lines = t56.split(/\r?\n/);
    const qwen25 = parseBiasBlock(t56Lines.map((l) => l.slice(0, 74)));
    const gemma4 = parseBiasBlock(t56Lines.map((l) => l.slice(70)));

    // Tables 7 (left: Qwen3-Omni-30B-A3B-Thinking) and 9 (right: Gemini 3 Flash)
    const t79 = sliceBetween(
      text,
      /Table 6:\s*Modality bias distribution/,
      /Table 7:\s*Modality bias distribution/,
      3000,
    );
    const t79Lines = t79.split(/\r?\n/);
    const qwen3 = parseBiasBlock(t79Lines.map((l) => l.slice(0, 74)));
    const gemini3 = parseBiasBlock(t79Lines.map((l) => l.slice(72)));

    // Table 8 (left: MiniCPM-o 4.5)
    const t8 = sliceBetween(
      text,
      /Table 7:\s*Modality bias distribution/,
      /Table 8:\s*Modality bias distribution/,
      3000,
    );
    const minicpm = parseBiasBlock(t8.split(/\r?\n/).map((l) => l.slice(0, 74)));

    // Section 5.1 specifies exact model names and that Qwen3, Gemma4, Gemini3 use extended thinking.
    const entries: { model: string; setting?: string; b: BiasBlock }[] = [
      { model: guardSnapshot('Qwen2.5-Omni-7B'), b: qwen25 },
      { model: guardSnapshot('MiniCPM-o 4.5'), b: minicpm },
      { model: guardSnapshot('Qwen3-Omni-30B-A3B-Thinking'), setting: 'thinking', b: qwen3 },
      { model: guardSnapshot('Gemma 4 E4B'), setting: 'thinking', b: gemma4 },
      { model: guardSnapshot('Gemini 3 Flash'), setting: 'thinking', b: gemini3 },
    ];

    return entries.map(({ model, setting, b }) => ({
      model,
      ...(setting ? { setting } : {}),
      score: avg(b.noBias),
      metrics: {
        percIPercA: b.noBias[0],
        percIPropA: b.noBias[1],
        propIPercA: b.noBias[2],
        propIPropA: b.noBias[3],
        biasImage: avg(b.biasImage),
        biasAudio: avg(b.biasAudio),
        biasText: avg(b.biasText),
        hallucination: avg(b.hallucination),
      },
    }));
  },
};

export default board;
