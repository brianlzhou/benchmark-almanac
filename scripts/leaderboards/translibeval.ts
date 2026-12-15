import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.12087';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^DeepSeek$/i.test(s)) return 'DeepSeek-V3-1226';
  if (/^Qwen$/i.test(s)) return 'Qwen2.5-Max';
  if (/^GPT-4o$/i.test(s)) return guardSnapshot('GPT-4o');
  if (/^GPT-3\.5$/i.test(s)) return guardSnapshot('GPT-3.5-Turbo');
  if (/^Llama3-70B$/i.test(s)) return 'Llama-3-70B';
  if (/^Llama3-8B$/i.test(s)) return 'Llama-3-8B';
  if (/^CodeLlama$/i.test(s)) return 'CodeLlama-7B';
  return s;
}

export default {
  benchmark: 'translibeval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TransLibEval (arXiv:${ARXIV}, Tables 3 and 4), licensed under CC0 1.0 (CC Zero).`,
  parts: {
    cppToPyCsr: { name: 'C++ to Python CSR', group: 'Compilation success rate', unit: '%', better: 'higher' },
    pyToCppCsr: { name: 'Python to C++ CSR', group: 'Compilation success rate', unit: '%', better: 'higher' },
    javaToPyCsr: { name: 'Java to Python CSR', group: 'Compilation success rate', unit: '%', better: 'higher' },
    pyToJavaCsr: { name: 'Python to Java CSR', group: 'Compilation success rate', unit: '%', better: 'higher' },
    cppToJavaCsr: { name: 'C++ to Java CSR', group: 'Compilation success rate', unit: '%', better: 'higher' },
    javaToCppCsr: { name: 'Java to C++ CSR', group: 'Compilation success rate', unit: '%', better: 'higher' },
    cppToPyPr: { name: 'C++ to Python PR', group: 'Test pass rate', unit: '%', better: 'higher' },
    pyToCppPr: { name: 'Python to C++ PR', group: 'Test pass rate', unit: '%', better: 'higher' },
    javaToPyPr: { name: 'Java to Python PR', group: 'Test pass rate', unit: '%', better: 'higher' },
    pyToJavaPr: { name: 'Python to Java PR', group: 'Test pass rate', unit: '%', better: 'higher' },
    cppToJavaPr: { name: 'C++ to Java PR', group: 'Test pass rate', unit: '%', better: 'higher' },
    javaToCppPr: { name: 'Java to C++ PR', group: 'Test pass rate', unit: '%', better: 'higher' },
    cppToPy: { name: 'C++ to Python', group: 'Translation Pairs', unit: '%', better: 'higher' },
    pyToCpp: { name: 'Python to C++', group: 'Translation Pairs', unit: '%', better: 'higher' },
    javaToPy: { name: 'Java to Python', group: 'Translation Pairs', unit: '%', better: 'higher' },
    pyToJava: { name: 'Python to Java', group: 'Translation Pairs', unit: '%', better: 'higher' },
    cppToJava: { name: 'C++ to Java', group: 'Translation Pairs', unit: '%', better: 'higher' },
    javaToCpp: { name: 'Java to C++', group: 'Translation Pairs', unit: '%', better: 'higher' },
  },
  stats: {
    maxOutputTokens: { name: 'Output token limit', unit: 'tokens', note: 'Output limit in the paper’s model inventory.' },
    avgCsr: { name: 'Average Compilation Success Rate (CSR)', unit: '%', better: 'higher' },
    avgPr: { name: 'Average Test Pass Rate (PR)', unit: '%', better: 'higher' },
  },
  headline:
    'Average Computational Accuracy (CA, %, exact pass-all-tests rate) with direct translation across six C++/Java/Python third-party-library translation directions from Table 4 of TransLibEval (arXiv:2509.12087), with per-pair CA in parts and average CSR and PR in stats. Table 3 specifies DeepSeek-V3 (2024-12), Qwen-Max (2025-01, 20T tokens), Llama 3 8B/70B (2024-04), and CodeLlama 7B (2023-08), while GPT-4o and GPT-3.5-Turbo without API snapshots are guarded.',
  aliases: {
    'DeepSeek-V3-1226': 'deepseek-v3',
    'Qwen2.5-Max': 'qwen2-5-max',
    'Llama-3-70B': 'llama-3-70b',
    'Llama-3-8B': 'llama-3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 4\b/i.test(tbl.caption) && /direct translation on TransLibEval/i.test(tbl.caption),
    );
    if (!t) throw new Error('translibeval: Table 4 not found');

    const specs = tables.find((tbl) => /Table 3\b/i.test(tbl.caption) && /Studied LLMs/i.test(tbl.caption));
    if (!specs || !specs.rows[0]?.[8]?.includes('In/Out')) throw new Error('TransLibEval model limits missing');
    const byLabel = new Map<string, { maxOutputTokens: number; params?: number }>();
    const labels: Record<string, string> = {
      'DeepSeek-V3': 'DeepSeek', 'Qwen-Max': 'Qwen', 'GPT-4o': 'GPT-4o', 'GPT-3.5-Turbo': 'GPT-3.5', CodeLlama: 'CodeLlama',
    };
    for (const r of specs.rows.slice(1)) {
      const name = cleanLtxCell(r[1]).split(/\s*\(/)[0].trim();
      const size = cleanLtxCell(r[4]);
      const label = name === 'Llama3' ? name + '-' + size : labels[name];
      const limit = cleanLtxCell(r[8]).match(/\/\s*(\d+)$/);
      if (!label || byLabel.has(label) || !limit) throw new Error('Unknown TransLibEval model specification: ' + name);
      const count = size.match(/^(\d+)B$/);
      byLabel.set(label, { maxOutputTokens: Number(limit[1]), ...(count ? { params: Number(count[1]) } : {}) });
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 22) continue;
      const raw = cleanLtxCell(r[0]);
      if (!raw || /^Average$/i.test(raw)) continue;
      const nums = r.slice(1, 22).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const inventory = byLabel.get(raw);
      if (!inventory) throw new Error('Unmatched TransLibEval model ' + raw);
      const rates: Record<string, number> = {};
      for (const [i, pair] of ['cppToPy', 'pyToCpp', 'javaToPy', 'pyToJava', 'cppToJava', 'javaToCpp'].entries()) {
        rates[pair + 'Csr'] = v[i * 3];
        rates[pair + 'Pr'] = v[i * 3 + 2];
      }
      rows.push({
        model: mapModel(raw),
        ...(inventory.params !== undefined ? { params: inventory.params } : {}),
        score: v[19],
        metrics: {
          ...rates,
          maxOutputTokens: inventory.maxOutputTokens,
          cppToPy: v[1],
          pyToCpp: v[4],
          javaToPy: v[7],
          pyToJava: v[10],
          cppToJava: v[13],
          javaToCpp: v[16],
          avgCsr: v[18],
          avgPr: v[20],
        },
      });
    }
    if (rows.length !== 7) throw new Error(`translibeval: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
