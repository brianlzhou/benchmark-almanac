import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.eacl-long.375.pdf';

// Section 5.1 specifies all five open-source LLMs are instruction-tuned variants.
const MODEL_MAP: Record<string, string> = {
  'Llama3.1:8B': 'Llama-3.1-8B-Instruct',
  'Llama3.3:70B': 'Llama-3.3-70B-Instruct',
  'Qwen2.5:7B': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-coder:7B': 'Qwen2.5-Coder-7B-Instruct',
  'Qwen2.5:72B': 'Qwen2.5-72B-Instruct',
};

function parsePairs(section: string, colCount: number): { model: string; setting: string; nums: number[] }[] {
  const lines = section.split(/\r?\n/);
  const out: { model: string; setting: string; nums: number[] }[] = [];
  const numRe = colCount === 3
    ? /(Zero-shot|5-shot)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/
    : /(Zero-shot|5-shot)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const mm = line.match(/^\s*(Llama3\.1:8B|Llama3\.3:70B|Qwen2\.5:7B|Qwen2\.5-coder:7B|Qwen2\.5:72B)\s*$/);
    if (!mm) continue;
    const raw = cleanCell(mm[1]);
    const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
    // Zero-shot is on line i-1 and 5-shot is on line i+1 in pdftotext layout
    const prev = i > 0 ? lines[i - 1].match(numRe) : null;
    const next = i + 1 < lines.length ? lines[i + 1].match(numRe) : null;
    if (prev) out.push({ model, setting: prev[1], nums: prev.slice(2).map(Number) });
    if (next) out.push({ model, setting: next[1], nums: next.slice(2).map(Number) });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'regexpspace',
  static: 'paper',
  url: 'https://aclanthology.org/2026.eacl-long.375/',
  feed: FEED,
  terms: 'Tables 2 and 3 from the RegexpSpace EACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Exact regex minimality rate (%) on the 50,000-item RMC test set for instruction-tuned LLMs under zero-shot and 5-shot prompting (Table 2), with RMC equivalence, RMC length ratio, and ERMB out-of-distribution equivalence (Table 3) in stats.',
  stats: {
    rmcEquiv: { name: 'RMC Equivalence', unit: '%', better: 'higher' },
    rmcLengthRatio: { name: 'RMC Length Ratio', unit: 'score', better: 'lower' },
    ermbEquiv: { name: 'ERMB Equivalence', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec2 = sliceBetween(text, /Model\s+Prompting\s+Minimality ↑\s+Equivalence ↑/, /Table 2:\s*Main results on RMC/, 3000);
    const sec3 = sliceBetween(text, /Model\s+Prompting\s+Equivalence ↑\s+Length Ratio ↓/, /Table 3:\s*Main results on ERMB/, 3000);

    const rmcRows = parsePairs(sec2, 3);
    const ermbRows = parsePairs(sec3, 2);
    const ermbMap = new Map<string, number>();
    for (const r of ermbRows) {
      ermbMap.set(`${r.model}\t${r.setting}`, round(r.nums[0] * 100, 2));
    }

    if (rmcRows.length < 10) throw new Error(`RegexpSpace Table 2 parse incomplete: ${rmcRows.length}`);
    return rmcRows.map((r) => {
      const ermb = ermbMap.get(`${r.model}\t${r.setting}`);
      return {
        model: r.model,
        setting: r.setting,
        score: round(r.nums[0] * 100, 2),
        metrics: {
          rmcEquiv: round(r.nums[1] * 100, 2),
          rmcLengthRatio: r.nums[2],
          ...(ermb !== undefined ? { ermbEquiv: ermb } : {}),
        },
      };
    });
  },
};

export default board;
