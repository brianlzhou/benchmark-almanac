import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.818.pdf';

const RL_LABELS = [
  'Vanilla GRPO',
  'GRPO + ConsensusPR-linear',
  'GRPO + ConsensusPR-max',
  'GRPO + ConsensusPR-CL',
  'Vanilla DAPO',
  'DAPO + ConsensusPR-linear',
  'DAPO + ConsensusPR-max',
  'DAPO + ConsensusPR-CL',
];

const MODEL_MAP: Record<string, string> = {
  'Gemini-2.5-pro': 'Gemini 2.5 Pro',
  'MiniMax-M2': 'MiniMax-M2',
  'GPT-5.2': 'GPT-5.2',
  'DeepSeek-V4-pro': 'DeepSeek-V4-pro',
};

const board: Leaderboard = {
  benchmark: 'consensusbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.818/',
  feed: FEED,
  terms: 'Tables 3, 4, 6, and 7 from the ConsensusBench EMNLP 2026 paper (2026.emnlp-main.818, ACL Anthology, CC BY 4.0).',
  headline: 'Final answer accuracy (Acc %) on the ConsensusBench test set from Table 7 (frontier LLMs) and Tables 3 and 6 (RL-trained Qwen3 base checkpoints), with Node Coverage Rate (NCR %) and Tokens per Node (TPN, Tables 4, 6, and 7) in stats.',
  stats: {
    ncr: { name: 'Node Coverage Rate (NCR)', unit: '%', better: 'higher' },
    tpn: { name: 'Tokens per Node (TPN)', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const rows: LeaderboardRow[] = [];

    // Table 7 (Appendix D.1): Frontier LLMs evaluated directly on ConsensusBench.
    const t7 = sliceBetween(
      text,
      /Table 7:\s*Consistency metrics between Acc and NCR/,
      /C\.3\s+Text Normalization|D\.2\s+Human Annotation/,
      1500,
    );
    let t7Count = 0;
    for (const rawLine of t7.split(/\r?\n/)) {
      const left = rawLine.slice(0, 52);
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: Number(m[2]),
        metrics: {
          ncr: Number(m[3]),
          tpn: Number(m[4]),
        },
      });
      t7Count++;
    }
    if (t7Count < 4) throw new Error('ConsensusBench Table 7 parse incomplete: ' + t7Count);

    // Table 4: TPN for GRPO runs on Qwen3-4B-Base and Qwen3-8B-Base.
    const t4 = sliceBetween(text, /Table 4:\s*Tokens per node/, /Table 5:|5\.4\s+|6\s+/, 1200);
    const tpn4b: number[] = [];
    const tpn8b: number[] = [];
    for (const rawLine of t4.split(/\r?\n/)) {
      const left = rawLine.slice(0, 56);
      const m = left.match(/^\s*(?:vanilla GRPO|\+\s*(?:linear|max|CL))\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      tpn4b.push(Number(m[1]));
      tpn8b.push(Number(m[2]));
    }

    // Table 3: RL-trained Qwen3-4B-Base (8 rows) and Qwen3-8B-Base (8 rows).
    const t3 = sliceBetween(text, /Table 3:\s*Main results across reasoning/, /5\.2\s+Baselines|ware configurations/, 2800);
    const t3Nums: [number, number][] = [];
    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:Vanilla (?:GRPO|DAPO)|\+\s*ConsensusPR\w+)\s+\d+\.\d+\s+\d+\.\d+\s+\d+\.\d+\s+\d+\.\d+\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (m) t3Nums.push([Number(m[1]), Number(m[2])]);
    }
    if (t3Nums.length !== 16) throw new Error('ConsensusBench Table 3 parse incomplete: ' + t3Nums.length);
    for (let i = 0; i < 8; i++) {
      const [acc4, ncr4] = t3Nums[i];
      rows.push({
        model: `Qwen3-4B-Base (${RL_LABELS[i]})`,
        score: acc4,
        metrics: { ncr: ncr4, ...(i < tpn4b.length ? { tpn: tpn4b[i] } : {}) },
      });
    }
    for (let i = 0; i < 8; i++) {
      const [acc8, ncr8] = t3Nums[i + 8];
      rows.push({
        model: `Qwen3-8B-Base (${RL_LABELS[i]})`,
        score: acc8,
        metrics: { ncr: ncr8, ...(i < tpn8b.length ? { tpn: tpn8b[i] } : {}) },
      });
    }

    // Table 6: RL-trained Qwen3-1.7B-Base (8 rows with Acc, NCR, TPN).
    const t6 = sliceBetween(text, /Table 6:\s*Results across reasoning benchmarks/, /Table 7:/, 1800);
    const t6Rows: [number, number, number][] = [];
    for (const line of t6.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:Vanilla (?:GRPO|DAPO)|\+\s*ConsensusPR\w+)\s+\d+\.\d+\s+\d+\.\d+\s+\d+\.\d+\s+\d+\.\d+\s+(\d+\.\d+)\s+(\d+\.\d+)\s+([\d,]+)\s*$/,
      );
      if (m) t6Rows.push([Number(m[1]), Number(m[2]), Number(m[3].replace(/,/g, ''))]);
    }
    if (t6Rows.length !== 8) throw new Error('ConsensusBench Table 6 parse incomplete: ' + t6Rows.length);
    for (let i = 0; i < 8; i++) {
      const [acc, ncr, tpn] = t6Rows[i];
      rows.push({
        model: `Qwen3-1.7B-Base (${RL_LABELS[i]})`,
        score: acc,
        metrics: { ncr, tpn },
      });
    }

    return rows;
  },
};

export default board;
