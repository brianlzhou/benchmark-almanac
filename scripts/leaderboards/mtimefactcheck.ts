// MTIMEFACTCHECK benchmarks dynamic multi-hop temporal fact-checking across six splits:
// Time-Robust, Time-Sensitive, and 2-hop through 5-hop temporal claims. Table 2 evaluates 8 LLMs
// and 4 specialized GPT-4o fact-checking frameworks; Table 3 adds the paper's fine-tuned
// MTIMEFACTCHECK system built on Qwen3-32B-NoThink.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.979.pdf';

interface RawEntry {
  key: string;
  p1?: number[]; // Time-Robust(R,E,V), Time-Sensitive(R,E,V), 2-HOP(Q,R,E,V) -> 10 numbers
  p2?: number[]; // 3-HOP(Q,R,E,V), 4-HOP(Q,R,E,V), 5-HOP(Q,R,E,V) -> 12 numbers
}

function stripCite(raw: string): string {
  return cleanCell(raw.replace(/\([^)]*\)\s*$/, '').trim());
}

function mapIdentity(key: string): { model: string; setting?: string; harness?: string } {
  if (key === 'Qwen3-32B-Think') return { model: 'Qwen3-32B', setting: 'thinking' };
  if (key === 'Qwen3-32B-NoThink') return { model: 'Qwen3-32B', setting: 'no thinking' };
  if (key === 'HiSS' || key === 'FOLK' || key === 'IMRRF' || key === 'FIRE') {
    return { model: guardSnapshot('GPT-4o'), harness: key };
  }
  if (/^MT\s*IME\s*FACT\s*C\s*HECK$/i.test(key)) {
    return { model: 'MTimeFactCheck (Qwen3-32B-NoThink fine-tuned)', harness: 'MTimeFactCheck' };
  }
  return { model: guardSnapshot(key) };
}

function parseHalf(section: string, expectedNums: number): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (const line of section.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || /^(?:Model|Average|Specialized|Time-|3-HOP|Original|w\/o\b)/i.test(trimmed)) continue;
    const nums = [...trimmed.matchAll(/\b\d+\.\d{3}\b/g)].map((m) => Number(m[0]));
    if (nums.length !== expectedNums) continue;
    const firstNumIdx = trimmed.search(/(?:–\s+)?\d+\.\d{3}/);
    if (firstNumIdx <= 0) continue;
    const label = stripCite(trimmed.slice(0, firstNumIdx));
    if (!label || /^(?:Average|w\/o)/i.test(label)) continue;
    out.set(label, nums);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'mtimefactcheck',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.979/',
  feed: FEED,
  terms: 'Tables 2 and 3 from the MTIMEFACTCHECK EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean verdict accuracy across Time-Robust, Time-Sensitive, and 2-hop through 5-hop temporal claim splits.',
  harnesses: 'system',
  parts: {
    timeRobust: { name: 'Time-Robust', unit: '%', better: 'higher' },
    timeSensitive: { name: 'Time-Sensitive', unit: '%', better: 'higher' },
    hop2: { name: '2-Hop', unit: '%', better: 'higher' },
    hop3: { name: '3-Hop', unit: '%', better: 'higher' },
    hop4: { name: '4-Hop', unit: '%', better: 'higher' },
    hop5: { name: '5-Hop', unit: '%', better: 'higher' },
  },
  stats: {
    retrievalMean: { name: 'Mean retrieval precision', unit: '%', better: 'higher', note: 'Unweighted mean temporal retrieval precision across all six claim splits.' },
    explanationMean: { name: 'Mean explanation validity', unit: '%', better: 'higher', note: 'Unweighted mean gated explanation validity score across all six claim splits.' },
    queryMean: { name: 'Mean query accuracy', unit: '%', better: 'higher', note: 'Unweighted mean multi-hop query decomposition accuracy across 2-hop through 5-hop splits.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);

    // Table 2 top half (10 numbers) and bottom half (12 numbers)
    const t2Top = sliceBetween(text, /Time-Robust Claims \(Original\)/, /3-HOP Temporal Claims/, 3500);
    const t2Bot = sliceBetween(text, /3-HOP Temporal Claims/, /Table 2:\s*Benchmark results/, 3500);

    // Table 3 top half and bottom half (add MTIMEFACTCHECK(Ours) only, skip ablations and duplicate Qwen3-32B-NoThink)
    const t3Top = sliceBetween(text, /Original Time-Robust\s+Original Time-Sensitive/, /3-HOP Evaluation/, 2500);
    const t3Bot = sliceBetween(text, /3-HOP Evaluation\s+4-HOP Evaluation/, /Table 3:\s*Overall performance/, 2500);

    const entries = new Map<string, RawEntry>();
    const addPairs = (top: Map<string, number[]>, bot: Map<string, number[]>, onlyKey?: RegExp) => {
      for (const [k, p1] of top.entries()) {
        if (onlyKey && !onlyKey.test(k)) continue;
        const p2 = bot.get(k);
        if (!p2) continue;
        entries.set(k, { key: k, p1, p2 });
      }
    };

    addPairs(parseHalf(t2Top, 10), parseHalf(t2Bot, 12));
    addPairs(parseHalf(t3Top, 10), parseHalf(t3Bot, 12), /^MT\s*IME\s*FACT\s*C\s*HECK$/i);

    const rows: LeaderboardRow[] = [];
    for (const { key, p1, p2 } of entries.values()) {
      if (!p1 || !p2) continue;
      const [rTR, eTR, vTR, rTS, eTS, vTS, q2, r2, e2, v2] = p1;
      const [q3, r3, e3, v3, q4, r4, e4, v4, q5, r5, e5, v5] = p2;
      const timeRobust = round(vTR * 100, 2);
      const timeSensitive = round(vTS * 100, 2);
      const hop2 = round(v2 * 100, 2);
      const hop3 = round(v3 * 100, 2);
      const hop4 = round(v4 * 100, 2);
      const hop5 = round(v5 * 100, 2);
      const score = round((timeRobust + timeSensitive + hop2 + hop3 + hop4 + hop5) / 6, 2);
      const retrievalMean = round(((rTR + rTS + r2 + r3 + r4 + r5) / 6) * 100, 2);
      const explanationMean = round(((eTR + eTS + e2 + e3 + e4 + e5) / 6) * 100, 2);
      const queryMean = round(((q2 + q3 + q4 + q5) / 4) * 100, 2);
      const { model, setting, harness } = mapIdentity(key);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        ...(harness ? { harness } : {}),
        score,
        metrics: {
          timeRobust,
          timeSensitive,
          hop2,
          hop3,
          hop4,
          hop5,
          retrievalMean,
          explanationMean,
          queryMean,
        },
      });
    }

    if (rows.length < 13) throw new Error(`MTIMEFACTCHECK: expected 13 rows across Tables 2 and 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
