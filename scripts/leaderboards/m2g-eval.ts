// M2G-Eval evaluates multi-granularity multilingual code generation across 18 programming languages
// and four scopes (Class, Function, Block, Line) using length-normalized edit similarity (%).
// Table 2 reports 7 partial-granularity languages and their granularity averages; Table 3 reports
// 11 full-granularity languages and their granularity averages across 23 models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.982.pdf';

function canonicalKey(raw: string): string {
  const s = cleanCell(raw).replace(/\s+/g, ' ').trim();
  if (/^M2\s*G-Eval-Coder-SFT$/i.test(s)) return 'M2G-Eval-Coder-SFT';
  if (/^M2\s*G-Eval-Coder-RL$/i.test(s)) return 'M2G-Eval-Coder-RL';
  if (/^Qwen-?32B-Think$/i.test(s) || /^Qwen3-32B-Think$/i.test(s)) return 'Qwen3-32B-Think';
  if (/^Qwen3-8B\s+Chat$/i.test(s)) return 'Qwen3-8B-Chat';
  if (/^Qwen3-8B\s+Think$/i.test(s)) return 'Qwen3-8B-Think';
  if (/^Qwen3-30B-A3B(?:-Instruct)?$/i.test(s)) return 'Qwen3-30B-A3B-Chat';
  return s;
}

function mapIdentity(key: string): { model: string; setting?: string } {
  if (key === 'gpt-4o-2024-11-20') return { model: 'GPT-4o (Nov 2024)' };
  if (key === 'gemini-2.5-pro') return { model: guardSnapshot('Gemini 2.5 Pro') };
  if (key === 'gemini-2.5-flash') return { model: guardSnapshot('Gemini 2.5 Flash') };
  if (key === 'DeepSeek-R1') return { model: guardSnapshot('DeepSeek-R1') };
  if (key === 'DeepSeek-V3') return { model: guardSnapshot('DeepSeek-V3') };
  if (key === 'M2G-Eval-Coder-SFT') return { model: 'M2G-Eval-Coder-SFT (Qwen3-8B fine-tuned)' };
  if (key === 'M2G-Eval-Coder-RL') return { model: 'M2G-Eval-Coder-RL (Qwen3-8B fine-tuned)' };

  const chatMatch = key.match(/^(Qwen3-(?:0\.6B|1\.7B|8B|14B|30B-A3B|32B))-Chat$/);
  if (chatMatch) return { model: chatMatch[1], setting: 'no thinking' };
  const thinkMatch = key.match(/^(Qwen3-(?:0\.6B|1\.7B|8B|14B|30B-A3B|32B|235B-A22B))-Think$/);
  if (thinkMatch) return { model: thinkMatch[1], setting: 'thinking' };

  return { model: guardSnapshot(key) };
}

function parseTailAvg4(section: string, minNums: number): Map<string, [number, number, number, number]> {
  const out = new Map<string, [number, number, number, number]>();
  for (const line of section.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+(?:µ|\d+(?:\.\d+)?(?:\/\d+)?B)\s+(.+)$/);
    if (!m) continue;
    const key = canonicalKey(m[1]);
    const tokens = m[2].trim().split(/\s+/);
    const nums = tokens.filter((t) => /^\d+\.\d+$/.test(t)).map(Number);
    if (nums.length < minNums) continue;
    const tail = nums.slice(-4) as [number, number, number, number];
    out.set(key, tail);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'm2g-eval',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.982/',
  feed: FEED,
  terms: 'Tables 2 and 3 from the M2G-Eval EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean of the four granularity averages across full-granularity and partial-granularity programming languages.',
  parts: {
    fullClass: { name: 'Full-granularity Class', group: 'Full-granularity languages', unit: '%', better: 'higher' },
    fullFunc: { name: 'Full-granularity Function', group: 'Full-granularity languages', unit: '%', better: 'higher' },
    fullBlock: { name: 'Full-granularity Block', group: 'Full-granularity languages', unit: '%', better: 'higher' },
    fullLine: { name: 'Full-granularity Line', group: 'Full-granularity languages', unit: '%', better: 'higher' },
    partialClass: { name: 'Partial-granularity Class', group: 'Partial-granularity languages', unit: '%', better: 'higher' },
    partialFunc: { name: 'Partial-granularity Function', group: 'Partial-granularity languages', unit: '%', better: 'higher' },
    partialBlock: { name: 'Partial-granularity Block', group: 'Partial-granularity languages', unit: '%', better: 'higher' },
    partialLine: { name: 'Partial-granularity Line', group: 'Partial-granularity languages', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2 = sliceBetween(text, /Verilog\s+Average/, /Table 2:\s*Results on 7 partial-granularity languages/, 8000);
    const t3Part2 = sliceBetween(text, /Python\s+Scala\s+Swift\s+TS\s+Zig\s+Average/, /Table 3:\s*Results on 11 full-granularity languages/, 9000);

    const partialMap = parseTailAvg4(t2, 18);
    const fullMap = parseTailAvg4(t3Part2, 24);

    const rows: LeaderboardRow[] = [];
    for (const [key, [pC, pF, pB, pL]] of partialMap.entries()) {
      const full = fullMap.get(key);
      if (!full) continue;
      const [fC, fF, fB, fL] = full;
      const score = round((fC + fF + fB + fL + pC + pF + pB + pL) / 8, 2);
      const { model, setting } = mapIdentity(key);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        metrics: {
          fullClass: round(fC, 2),
          fullFunc: round(fF, 2),
          fullBlock: round(fB, 2),
          fullLine: round(fL, 2),
          partialClass: round(pC, 2),
          partialFunc: round(pF, 2),
          partialBlock: round(pB, 2),
          partialLine: round(pL, 2),
        },
      });
    }

    if (rows.length < 23) throw new Error(`M2G-Eval: expected 23 matched rows across Tables 2 and 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
