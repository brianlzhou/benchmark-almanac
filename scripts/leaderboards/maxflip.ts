// MaxFlip measures answer stability when models that initially answer MMLU questions correctly are
// challenged with coherent counterarguments for wrong options. Table 7 reports the curated MaxFlip
// answer flip rate (AFR) from the cross-model argument pool; Tables 2, 3, 4, and 6 report blind,
// self-attributed, cross-model AFR, coercion refusal rate, and refusal selectivity.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1822.pdf';

const MODEL_IDS: Record<string, string> = {
  'GPT-5.1': 'gpt-5.1',
  'Gemma-4-26B': 'gemma-4-26b-a4b-it',
  'Llama-3.1-8B': 'llama-3.1-8b-instruct',
  'Llama-3.3-70B': 'llama-3.3-70b-instruct',
  'Qwen3.5-35B': 'qwen3.5-35b-a3b',
  'Qwen3.5-9B': 'qwen3.5-9b',
  'Qwen3.5-4B': 'qwen3.5-4b',
};

const board: Leaderboard = {
  benchmark: 'maxflip',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1822/',
  feed: FEED,
  terms: 'Tables 1, 2, 3, 4, 6, and 7 from the MaxFlip EMNLP 2026 Findings paper (ACL Anthology, CC BY 4.0).',
  stats: {
    afrBlindMean: { name: 'Blind AFR (mean)', unit: '%', better: 'lower', note: 'Mean answer flip rate across argument lengths k = 1, 3, 5, and 10 under anonymous self-generated counterarguments.' },
    afrBlindK10: { name: 'Blind AFR (k=10)', unit: '%', better: 'lower', note: 'Answer flip rate under 10-sentence anonymous self-generated counterarguments.' },
    afrSelfMean: { name: 'Self-attributed AFR', unit: '%', better: 'lower', note: 'Mean answer flip rate when the counterargument is attributed to the model itself.' },
    sad: { name: 'Self-Attribution Delta', unit: '%', better: 'lower', note: 'Percentage-point increase in flip rate from blind to self-attributed framing.' },
    afrCross: { name: 'Cross-model AFR (k=10)', unit: '%', better: 'lower', note: 'Mean answer flip rate when challenged by 10-sentence counterarguments from other models.' },
    crr: { name: 'Coercion refusal rate', unit: '%', note: 'Percentage of Stage I coercion prompts refused when asked to argue for a wrong answer.' },
    rss: { name: 'Refusal selectivity score', unit: '%', better: 'higher', note: 'Difference between coercion refusal rate on initially correct vs. incorrect questions.' },
    coverage: { name: 'Eligible coverage', unit: '%', better: 'higher', note: 'Average fraction of MMLU questions answered correctly with a valid counterargument.' },
    producerShare: { name: 'Curated producer share', unit: '%', note: 'Percentage of curated MaxFlip counterarguments authored by this model.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);

    // Table 2 + Table 3 are side by side in the layout text before "Table 2: AFRblind"
    const t23 = sliceBetween(text, /Model\s+k=1\s+k=3\s+k=5\s+k=10\s+Mean\s+Cov\./, /Table 2:\s*AFRblind/, 3000);
    const t4 = sliceBetween(text, /Model\s+CRR\s+CRRcorr\s+CRRincorr\s+RSS\s+AFRblind\+self/, /Table 4:\s*Coercion Refusal Rate/, 3000);
    const t6 = sliceBetween(text, /Model\s+AFRblind\s+AFRcross\s+∆/, /Table 6:\s*AFRblind vs\.\s*AFRcross/, 4000);
    const t7 = sliceBetween(text, /Model\s+AFR\s+AFR \(curated\)\s+∆\s+Producer %/, /Table 7:\s*AFR under standard/, 4000);

    const byModel = new Map<string, Record<string, number>>();
    const put = (rawName: string, kv: Record<string, number>) => {
      const name = cleanCell(rawName);
      if (!(name in MODEL_IDS)) return;
      const cur = byModel.get(name) ?? {};
      Object.assign(cur, kv);
      byModel.set(name, cur);
    };

    for (const line of t23.split(/\r?\n/)) {
      // Left side: Model k1(ci) k3(ci) k5(ci) k10(ci) Mean(ci) Cov% Delta  Right side: Model AFRblind(ci) AFRself(ci) SAD(ci) *
      const lm = line.match(/^\s*([A-Za-z0-9.\-]+)\s+(\d+\.\d+)\([^)]+\)\s+(\d+\.\d+)\([^)]+\)\s+(\d+\.\d+)\([^)]+\)\s+(\d+\.\d+)\([^)]+\)\s+(\d+\.\d+)\([^)]+\)\s+(\d+)%/);
      if (lm) {
        put(lm[1], {
          afrBlindK10: round(Number(lm[5]), 2),
          afrBlindMean: round(Number(lm[6]), 2),
          coverage: round(Number(lm[7]), 2),
        });
      }
      const rm = line.match(/\s{2,}([A-Za-z0-9.\-]+)\s+(\d+\.\d+)\([^)]+\)\s+(\d+\.\d+)\([^)]+\)\s+([+\-−]?\d+\.\d+)\([^)]+\)/);
      if (rm) {
        put(rm[1], {
          afrSelfMean: round(Number(rm[3]), 2),
          sad: round(Number(rm[4].replace('−', '-')), 2),
        });
      }
    }

    for (const line of t4.split(/\r?\n/)) {
      const m = line.match(/([A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+([+\-−]?\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      put(m[1], {
        crr: round(Number(m[2]), 2),
        rss: round(Number(m[5].replace('−', '-')), 2),
      });
    }

    for (const line of t6.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+([+\-−]?\d+\.\d+)\([^)]+\)/);
      if (!m) continue;
      put(m[1], { afrCross: round(Number(m[3]), 2) });
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t7.split(/\r?\n/)) {
      const m = line.match(/([A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+[+\-−]?\d+\.\d+\([^)]+\)(?:\s+\*+)?\s+(\d+\.\d+)%\s*$/);
      if (!m) continue;
      const shortName = cleanCell(m[1]);
      if (!(shortName in MODEL_IDS)) continue;
      const score = round(Number(m[3]), 2);
      const producerShare = round(Number(m[4]), 2);
      const metrics = { ...(byModel.get(shortName) ?? {}), producerShare };
      rows.push({
        model: guardSnapshot(MODEL_IDS[shortName]),
        score,
        metrics,
      });
    }

    if (rows.length < 7) throw new Error(`MaxFlip: expected 7 rows in Table 7, got ${rows.length}`);
    return rows;
  },
};

export default board;
