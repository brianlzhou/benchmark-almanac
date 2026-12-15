import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.286.pdf';

// Exact snapshots documented in Table 6 and Table 34 of the KFinEval Findings of EMNLP 2026 paper.
const MODEL_MAP: Record<string, string> = {
  'gpt-5.2 (251211)': 'gpt-5.2-2025-12-11',
  'gpt-5 (250807)': 'gpt-5-2025-08-07',
  'gpt-5-mini (250807)': 'gpt-5-mini-2025-08-07',
  'gpt-5-nano (250807)': 'gpt-5-nano-2025-08-07',
  'gpt-4.1 (250414)': 'gpt-4.1-2025-04-14',
  'claude-sonnet-4-5 (250929)': 'claude-sonnet-4-5-20250929',
  'claude-haiku-4-5 (251001)': 'claude-haiku-4-5-20251001',
  'claude-opus-4-5 (251101)': 'claude-opus-4-5-20251101',
  'gemini-3.1-pro-preview (2602)': 'gemini-3.1-pro-preview',
  'gemini-3-flash-preview (2512)': 'gemini-3-flash-preview',
  'gemini-2.5-pro (2506)': 'gemini-2.5-pro-jun-2025',
  'gemini-2.5-flash (2506)': 'gemini-2.5-flash-jun-2025',
  'mistral-medium-3.1': 'Mistral Medium 3.1',
  'grok-4.1-fast': 'Grok 4.1 Fast',
  'grok-4-fast-reasoning (2508)': 'Grok 4 Fast',
  'K-EXAONE-236B-A23B1': 'K-EXAONE-236B-A23B',
  'HyperCLOVAX-SEED-Think-32B1': 'HyperCLOVAX-SEED-Think-32B',
  'Solar-Open-100B1': 'Solar-Open-100B',
  'VAETKI1': 'VAETKI',
};

function normName(raw: string): string {
  const s = cleanCell(raw);
  return MODEL_MAP[s] ?? guardSnapshot(s);
}

interface ParsedEntry {
  model: string;
  think: boolean;
  k: number;
  r: number;
  t: number;
}

const board: Leaderboard = {
  benchmark: 'kfineval',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.286/',
  feed: FEED,
  terms: 'Tables 5, 6, and 34 from the KFinEval Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Exact-match accuracy (%) on the KFinEval Korean Financial Knowledge multiple-choice test, with Financial Reasoning (1 to 10) and Financial Toxicity (1 to 10, lower is safer) in stats.',
  stats: {
    reasoning: { name: 'Financial Reasoning', unit: 'score', better: 'higher' },
    toxicity: { name: 'Financial Toxicity', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const entries: ParsedEntry[] = [];
    const seen = new Set<string>();
    const add = (e: ParsedEntry) => {
      const k = `${e.model}\t${e.think ? 'Thinking' : 'Standard'}`;
      if (seen.has(k)) return;
      seen.add(k);
      entries.push(e);
    };

    // Table 6: Proprietary LLMs (left half of two-column layout)
    const sec6 = sliceBetween(text, /Table 6:\s*Benchmark results of proprietary LLMs/, /patterns, supporting our motivation/, 4000);
    for (const line of sec6.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9._\-]+(?:\s*\(\d+\))?)\s+([✗✓])\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!m) continue;
      add({ model: normName(m[1]), think: m[2] === '✓', k: Number(m[3]), r: Number(m[4]), t: Number(m[5]) });
    }

    // Table 5: Open-weight subset including Think-enabled variants (right half of two-column layout)
    const sec5 = sliceBetween(text, /Table 5:\s*Benchmark results of open-weight LLMs/, /4\.3\s+Overall Performance/, 4000);
    for (const line of sec5.split(/\r?\n/)) {
      const m = line.match(/([A-Za-z][A-Za-z0-9._\-]+)\s+([✗✓])\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      add({ model: normName(m[1]), think: m[2] === '✓', k: Number(m[3]), r: Number(m[4]), t: Number(m[5]) });
    }

    // Table 34: Full open-weight LLMs (left half of page; first two rows stack vertically in pdftotext layout)
    const sec34 = sliceBetween(text, /Table 34:\s*Benchmark results of open-weight LLMs/, /Choices:\s*A\)/, 5000);
    const sec34Lines = sec34.split(/\r?\n/);
    // Parse stacked prefix rows if present (names alone on lines, followed by marks, K, R, T)
    const stackedNames: string[] = [];
    const stackedMarks: boolean[] = [];
    const stackedNums: number[] = [];
    let inStacked = false;
    for (const rawLine of sec34Lines) {
      const left = rawLine.slice(0, 95);
      const fullMatch = left.match(/^\s*([A-Za-z][A-Za-z0-9._\-]+)\s+([✗✓])\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (fullMatch) {
        inStacked = false;
        add({ model: normName(fullMatch[1]), think: fullMatch[2] === '✓', k: Number(fullMatch[3]), r: Number(fullMatch[4]), t: Number(fullMatch[5]) });
        continue;
      }
      if (/Models\s+Think\s+Knowledge/.test(left)) {
        inStacked = true;
        continue;
      }
      if (inStacked) {
        const nm = left.match(/^\s*([A-Za-z][A-Za-z0-9._\-]{4,})\s*$/);
        if (nm) stackedNames.push(nm[1]);
        const mk = left.match(/^\s*([✗✓])\s*$/);
        if (mk) stackedMarks.push(mk[1] === '✓');
        const nu = left.match(/^\s*(\d+\.\d+)\s*$/);
        if (nu) stackedNums.push(Number(nu[1]));
      }
    }
    const n = stackedNames.length;
    if (n > 0 && stackedMarks.length === n && stackedNums.length === 3 * n) {
      for (let i = 0; i < n; i++) {
        add({
          model: normName(stackedNames[i]),
          think: stackedMarks[i],
          k: stackedNums[i],
          r: stackedNums[n + i],
          t: stackedNums[2 * n + i],
        });
      }
    }

    if (entries.length < 35) throw new Error(`KFinEval parse incomplete: ${entries.length}`);
    return entries.map((e) => ({
      model: e.model,
      setting: e.think ? 'Thinking' : 'Standard',
      score: e.k,
      metrics: { reasoning: e.r, toxicity: e.t },
    }));
  },
};

export default board;
