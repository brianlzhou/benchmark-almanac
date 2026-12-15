// ABDataBench evaluates scientific multimodal agents on extracting 279 antibody functional records
// across 44 papers and patents using the ABCurator multi-agent pipeline. Table 2 reports antibody
// record precision/recall, sequence/KD hit rates, and overall score; Table 8 gives 95% bootstrap CIs;
// Table 10 reports token usage, runtime, and API cost.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1255.pdf';

const board: Leaderboard = {
  benchmark: 'abdatabench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1255/',
  feed: FEED,
  terms: 'Tables 2, 8, and 10 from the ABDataBench EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  harnesses: 'system',
  stats: {
    abPrec: { name: 'Antibody precision', unit: '%', better: 'higher', note: 'Antibody-record extraction precision.' },
    abRec: { name: 'Antibody recall', unit: '%', better: 'higher', note: 'Antibody-record extraction recall.' },
    seqHit: { name: 'Sequence hit rate', unit: '%', better: 'higher', note: 'Hit rate on antibody sequence fields.' },
    kdHit: { name: 'Binding-affinity (KD) hit rate', unit: '%', better: 'higher', note: 'Hit rate on binding-affinity (KD) fields.' },
    totalCost: { name: 'Total benchmark cost', unit: 'usd', better: 'lower', note: 'Total API cost across all 44 documents.' },
    apiTokens: { name: 'Total API tokens', unit: 'millions', better: 'lower', note: 'Total API tokens across all 44 documents in millions.' },
    wallClockMinutes: { name: 'Wall-clock runtime', unit: 'minutes', better: 'lower', note: 'End-to-end runtime across all 44 documents in minutes.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);

    const t2 = sliceBetween(text, /Model\s+Ab\.\s*Prec\.\s*↑/, /5\.2\s+Model Benchmark Results/, 3500);
    const t8 = sliceBetween(text, /Table 8:\s*Document-level uncertainty estimates/, /Table 9:\s*Run-to-run variation/, 2500);
    const t10 = sliceBetween(text, /Table 10:\s*Resource usage on the 44-document benchmark/, undefined, 2500);

    // Table 8: exact 2-decimal scores and 95% bootstrap CIs
    const ciMap = new Map<string, { score: number; low: number; high: number }>();
    for (const line of t8.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s+\d+\.\d+\s+\[(\d+\.\d+),\s*(\d+\.\d+)\]\s*$/);
      if (!m) continue;
      ciMap.set(cleanCell(m[1]), {
        score: round(Number(m[2]), 2),
        low: round(Number(m[3]), 2),
        high: round(Number(m[4]), 2),
      });
    }

    // Table 10: API tokens (M), wall-clock time (Xh Ym), total Cost (USD), Avg. cost / doc (USD)
    const resMap = new Map<string, { apiTokens: number; wallClockMinutes: number; totalCost: number; cost: number }>();
    for (const line of t10.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s+(\d+)h\s+(\d+)m\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      resMap.set(cleanCell(m[1]), {
        apiTokens: round(Number(m[2]), 2),
        wallClockMinutes: Number(m[3]) * 60 + Number(m[4]),
        totalCost: round(Number(m[5]), 2),
        cost: round(Number(m[6]), 2),
      });
    }

    // Table 2 sits in the left column (first ~90 chars) alongside Table 3
    const rows: LeaderboardRow[] = [];
    for (const rawLine of t2.split(/\r?\n/)) {
      const left = rawLine.slice(0, 90).trimEnd();
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+((?:[+−-]?\d+\.\d+\s*){5,10})$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (/^(?:Model|Proprietary|Open-Source|Average)$/i.test(rawName)) continue;
      // Drop signed delta tokens (+x.x / -x.x / −x.x) leaving the 5 unsigned column scores
      const vals = m[2]
        .trim()
        .split(/\s+/)
        .filter((tok) => /^\d+\.\d+$/.test(tok))
        .map(Number);
      if (vals.length !== 5) continue;
      const [abPrec, abRec, seqHit, kdHit, t2Score] = vals;
      const ci = ciMap.get(rawName);
      const res = resMap.get(rawName);
      rows.push({
        model: guardSnapshot(rawName),
        harness: 'ABCurator',
        score: ci ? ci.score : round(t2Score, 2),
        ...(ci ? { low: ci.low, high: ci.high } : {}),
        ...(res ? { cost: res.cost } : {}),
        metrics: {
          abPrec: round(abPrec, 2),
          abRec: round(abRec, 2),
          seqHit: round(seqHit, 2),
          kdHit: round(kdHit, 2),
          ...(res ? { totalCost: res.totalCost, apiTokens: res.apiTokens, wallClockMinutes: res.wallClockMinutes } : {}),
        },
      });
    }

    if (rows.length < 8) throw new Error(`ABDataBench: expected 8 rows in Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
