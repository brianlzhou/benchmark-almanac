import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.26111';

type LangKey = 'python' | 'cpp' | 'java' | 'csharp' | 'php' | 'javascript';

interface LangScore {
  pk1: number;
  po1: number;
  pk8: number;
  po8: number;
  pk15: number;
  po15: number;
}

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  // Verified against Table VIII Hugging Face model URLs
  if (s === 'Llama3-8b') return 'Meta-Llama-3-8B (base)';
  if (s === 'Llama3.1-8b') return 'Llama-3.1-8B (base)';
  if (s === 'Llama3.1-8b-Instruct') return 'Llama-3.1-8B-Instruct';
  if (s === 'Llama3.2-11b') return 'Llama-3.2-11B-Vision (base)';
  if (s === 'Phi3-medium-4k-instruct') return 'Phi-3-medium-4k-instruct';
  if (s === 'Qwen2.5-7b-Instruct') return 'Qwen2.5-7B-Instruct';
  if (s === 'Qwen2.5-14b-Instruct') return 'Qwen2.5-14B-Instruct';
  if (s === 'Vicuna-13b-v1.5') return 'Vicuna-13B-v1.5';
  if (s === 'GPT-4o mini') return guardSnapshot('GPT-4o-mini');
  if (s === 'CodeLlama-7b') return 'CodeLlama-7B-hf';
  if (s === 'CodeLlama-13b') return 'CodeLlama-13B-hf';
  if (s === 'StarCoder') return 'StarCoder-15.5B';
  if (s === 'StarCoder2') return 'StarCoder2-15B';
  if (s === 'WizardCoder-15b-V1.0') return 'WizardCoder-15B-V1.0';
  return s;
}

export default {
  benchmark: 'multioop',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MultiOOP (arXiv:${ARXIV}, Table IV), distributed under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    python: { name: 'Python pass@o (k=1)', group: 'Languages (pass@o k=1)', unit: '%', better: 'higher' },
    cpp: { name: 'C++ pass@o (k=1)', group: 'Languages (pass@o k=1)', unit: '%', better: 'higher' },
    java: { name: 'Java pass@o (k=1)', group: 'Languages (pass@o k=1)', unit: '%', better: 'higher' },
    csharp: { name: 'C# pass@o (k=1)', group: 'Languages (pass@o k=1)', unit: '%', better: 'higher' },
    php: { name: 'PHP pass@o (k=1)', group: 'Languages (pass@o k=1)', unit: '%', better: 'higher' },
    javascript: { name: 'JavaScript pass@o (k=1)', group: 'Languages (pass@o k=1)', unit: '%', better: 'higher' },
    passO8: { name: 'Mean pass@o (k=8)', group: 'Aggregate Pass Rates', unit: '%', better: 'higher' },
    passO15: { name: 'Mean pass@o (k=15)', group: 'Aggregate Pass Rates', unit: '%', better: 'higher' },
    passK1: { name: 'Mean pass@k (k=1)', group: 'Aggregate Pass Rates', unit: '%', better: 'higher' },
    passK8: { name: 'Mean pass@k (k=8)', group: 'Aggregate Pass Rates', unit: '%', better: 'higher' },
    passK15: { name: 'Mean pass@k (k=15)', group: 'Aggregate Pass Rates', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean of OOP-aware pass@o at k=1 (%) across all six programming languages (Python, C++, Java, C#, PHP, and JavaScript) from Table IV of MultiOOP (arXiv:2509.26111, zero-shot, temperature 0.1), with per-language pass@o (k=1) and mean pass@o and pass@k at k=1, 8, and 15 in parts. Higher is better. Exact checkpoints follow Table VIII, with base Llama checkpoints and undated GPT-4o mini guarded.',
  aliases: {
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Phi-3-medium-4k-instruct': 'phi-3-medium-14b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'StarCoder-15.5B': 'starcoder-15-5b',
    'StarCoder2-15B': 'starcoder-2-15b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /TABLE IV\b/i.test(tbl.caption) && tbl.rows.some((r) => /Python \(High\)/i.test(r.join(' '))),
    );
    if (!t) throw new Error('multioop: Table IV not found');

    const byModel = new Map<string, Partial<Record<LangKey, LangScore>>>();
    let pair: [LangKey, LangKey] | null = null;

    for (const r of t.rows) {
      const joined = r.join(' ');
      if (/\bPython\b/.test(joined) && /\bC\+\+/.test(joined)) {
        pair = ['python', 'cpp'];
        continue;
      }
      if (/\bJava\b/.test(joined) && /\bC#/.test(joined)) {
        pair = ['java', 'csharp'];
        continue;
      }
      if (/\bPHP\b/.test(joined) && /\bJavaScript\b/.test(joined)) {
        pair = ['php', 'javascript'];
        continue;
      }
      if (!pair || r.length < 18) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel || /^Model$/i.test(rawModel)) continue;
      const idxs = [1, 2, 4, 5, 7, 8, 10, 11, 13, 14, 16, 17];
      const nums = idxs.map((idx) => firstNum(r[idx]));
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const entry = byModel.get(rawModel) ?? {};
      entry[pair[0]] = { pk1: v[0], po1: v[1], pk8: v[2], po8: v[3], pk15: v[4], po15: v[5] };
      entry[pair[1]] = { pk1: v[6], po1: v[7], pk8: v[8], po8: v[9], pk15: v[10], po15: v[11] };
      byModel.set(rawModel, entry);
    }

    const langs: LangKey[] = ['python', 'cpp', 'java', 'csharp', 'php', 'javascript'];
    const rows: LeaderboardRow[] = [];
    for (const [rawModel, langMap] of byModel.entries()) {
      if (!langs.every((l) => langMap[l] !== undefined)) continue;
      const ls = langs.map((l) => langMap[l]!);
      const mean = (fn: (x: LangScore) => number) => round(ls.reduce((a, b) => a + fn(b), 0) / ls.length, 2);
      rows.push({
        model: mapModel(rawModel),
        score: mean((x) => x.po1),
        metrics: {
          python: langMap.python!.po1,
          cpp: langMap.cpp!.po1,
          java: langMap.java!.po1,
          csharp: langMap.csharp!.po1,
          php: langMap.php!.po1,
          javascript: langMap.javascript!.po1,
          passO8: mean((x) => x.po8),
          passO15: mean((x) => x.po15),
          passK1: mean((x) => x.pk1),
          passK8: mean((x) => x.pk8),
          passK15: mean((x) => x.pk15),
        },
      });
    }
    if (rows.length !== 14) throw new Error(`multioop: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
