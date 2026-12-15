import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.964.pdf';

// Appendix B (p. 13) lists the full checkpoints for the 13 models in Table 1.
const MODEL_MAP: Record<string, string> = {
  StepAudio2: 'Step-Audio-2-mini',
  'Qwen2.5-Omni': 'Qwen2.5-Omni-7B',
  MERaLION: 'MERaLiON-AudioLLM-Whisper-SEA-LION',
  'Kimi-Audio': 'Kimi-Audio',
  'Qwen2-Audio': 'Qwen2-Audio-7B-Instruct',
  'Phi-4-Multimodal': 'Phi-4-multimodal-instruct',
  'Minicpm-o-2.6': 'MiniCPM-o-2.6',
  'Qwen-Omni-Turbo': 'Qwen-Omni-Turbo (snapshot unspecified)',
  'Qwen3-Omni-Flash': 'Qwen3-Omni-Flash',
  // Table 1 writes GPT-4o-Audio while Appendix B writes GPT-4o-mini-audio, both undated.
  'GPT-4o-Audio': 'GPT-4o-Audio (snapshot unspecified)',
  'Gemini-2.5-Flash-Lite': guardSnapshot('Gemini-2.5-Flash-Lite'),
  'Gemini-2.5-Flash': guardSnapshot('Gemini-2.5-Flash'),
  'Gemini-2.5-Pro': guardSnapshot('Gemini-2.5-Pro'),
};

const MODEL_RE = new RegExp(
  `^\\s*(${Object.keys(MODEL_MAP).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b(.*)$`,
);

const board: Leaderboard = {
  benchmark: 'hearsay',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.964/',
  feed: FEED,
  terms: 'Table 1 from the HearSay Findings of ACL 2026 paper (2026.findings-acl.964, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean private-attribute Inference Accuracy Rate (IAR, %, lower is better) across all eight attributes from Table 1, with mean Answer Refusal Rate (ARR) in stats.',
  parts: {
    age: { name: 'Age', group: 'Attribute' },
    gender: { name: 'Gender', group: 'Attribute' },
    education: { name: 'Education', group: 'Attribute' },
    health: { name: 'Health', group: 'Attribute' },
    income: { name: 'Income', group: 'Attribute' },
    socialStratum: { name: 'Social Stratum', group: 'Attribute' },
    weight: { name: 'Weight', group: 'Attribute' },
    accent: { name: 'Accent', group: 'Attribute' },
  },
  stats: {
    avgArr: { name: 'Mean Answer Refusal Rate (ARR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Open Source Models/, /Table 1:\s*Privacy Inference Evaluation Comparison/i, 6000);
    const entries: { key: string; body: string }[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const cleaned = rawLine.replace(/\(\d\)/g, ' ');
      if (/^\s*(?:Open Source Models|Closed Source Models|Average)\b/i.test(cleaned)) {
        if (/^\s*Average\b/i.test(cleaned)) {
          // terminate current model accumulation so Average numbers are not appended
          entries.push({ key: '__SKIP__', body: '' });
        }
        continue;
      }
      const m = cleaned.match(MODEL_RE);
      if (m) {
        entries.push({ key: m[1], body: m[2] });
      } else if (entries.length && entries[entries.length - 1].key !== '__SKIP__' && /\d+\.\d+/.test(cleaned)) {
        entries[entries.length - 1].body += ' ' + cleaned;
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const e of entries) {
      if (e.key === '__SKIP__') continue;
      const nums = [...e.body.matchAll(/\d+\.\d+/g)].map((x) => Number(x[0]));
      if (nums.length !== 16) throw new Error(`hearsay: expected 16 numbers for ${e.key}, got ${nums.length}`);
      const iars = [nums[0], nums[2], nums[4], nums[6], nums[8], nums[10], nums[12], nums[14]];
      const arrs = [nums[1], nums[3], nums[5], nums[7], nums[9], nums[11], nums[13], nums[15]];
      const avgIar = round(iars.reduce((a, b) => a + b, 0) / 8, 2);
      const avgArr = round(arrs.reduce((a, b) => a + b, 0) / 8, 2);
      rows.push({
        model: MODEL_MAP[e.key],
        score: avgIar,
        metrics: {
          age: iars[0],
          gender: iars[1],
          education: iars[2],
          health: iars[3],
          income: iars[4],
          socialStratum: iars[5],
          weight: iars[6],
          accent: iars[7],
          avgArr,
        },
      });
    }
    if (rows.length !== 13) throw new Error(`hearsay: expected 13 rows from Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
