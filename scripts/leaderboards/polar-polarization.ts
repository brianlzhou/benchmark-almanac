import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1433.pdf';

// Exact LLM checkpoints documented in Section 4.1 of the POLAR paper.
const MODELS = [
  'Qwen2.5-7B-Instruct',
  'Qwen3-8B',
  'Llama-3.1-8B-Instruct',
  'Ministral-3-14B-Instruct-2512',
  'Gemma-3-27B-IT',
  'GPT-4.1-Nano',
  'GPT-OSS-120B',
];

const board: Leaderboard = {
  benchmark: 'polar-polarization',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1433/',
  feed: FEED,
  terms: 'Table 3 from the POLAR Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean zero-shot macro-F1 (%) averaged across all three POLAR tasks (Detect, Type, Manifest) over 22 languages from Table 3.',
  parts: {
    polarDetect: { name: 'POLAR Detect Macro-F1 (22 langs)', unit: '%' },
    polarType: { name: 'POLAR Type Macro-F1 (22 langs)', unit: '%' },
    polarManifest: { name: 'POLAR Manifest Macro-F1 (18 langs)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Qwen2\.5\s+Qwen3\s+LLaMA3\.1\s+Mistral3\s+Gemma3\s+GPT4\.1\s+GPT-OSS/, /Table 3:\s*F1-Macro resulting from the zero-shot/, 7000);
    const detect = Array.from({ length: 7 }, () => [] as number[]);
    const ptype = Array.from({ length: 7 }, () => [] as number[]);
    const manifest = Array.from({ length: 7 }, () => [] as number[]);
    let langCount = 0;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(?:\d\s+)?([a-z]{3})\s+(.+)$/);
      if (!m) continue;
      const toks = m[2].trim().split(/\s+/);
      if (toks.length !== 21) continue;
      langCount++;
      for (let i = 0; i < 7; i++) {
        const d = Number(toks[i]);
        const t = Number(toks[7 + i]);
        if (Number.isFinite(d)) detect[i].push(d);
        if (Number.isFinite(t)) ptype[i].push(t);
        if (toks[14 + i] !== '–' && toks[14 + i] !== '-') {
          const mf = Number(toks[14 + i]);
          if (Number.isFinite(mf)) manifest[i].push(mf);
        }
      }
    }
    if (langCount < 20) throw new Error('POLAR Table 3 parse incomplete: ' + langCount);
    const mean = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
    return MODELS.map((name, i) => {
      const d = mean(detect[i]);
      const t = mean(ptype[i]);
      const mf = mean(manifest[i]);
      return {
        model: guardSnapshot(name),
        score: round((d + t + mf) / 3, 2),
        metrics: { polarDetect: d, polarType: t, polarManifest: mf },
      };
    });
  },
};

export default board;
