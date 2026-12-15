import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.28.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2410.14641';

function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^Claude$/i.test(s)) return 'Claude Haiku (version ambiguous in paper)';
  if (/^Deepseek$/i.test(s)) return 'DeepSeek (version unspecified)';
  if (/^Gemini$/i.test(s)) return guardSnapshot('Gemini 1.5 Flash');
  if (/^GLM$/i.test(s)) return 'GLM (version unspecified)';
  if (/^GPT$/i.test(s)) return guardSnapshot('GPT-4o-mini');
  if (/^Llama$/i.test(s)) return 'Llama-3.1-70B-Instruct';
  if (/^Wizard$/i.test(s)) return 'WizardLM-2-8x22B';
  if (/^Qwen\s*7b$/i.test(s)) return 'Qwen2.5-7B';
  if (/^Qwen\s*14b$/i.test(s)) return 'Qwen2.5-14B';
  if (/^Qwen\s*32b$/i.test(s)) return 'Qwen2.5-32B';
  if (/^Qwen\s*72b$/i.test(s)) return 'Qwen2.5-72B';
  return guardSnapshot(s);
}

const mean = (xs: number[]) => round(xs.reduce((a, b) => a + b, 0) / xs.length, 2);

export default {
  benchmark: 'longpibench-distance',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from LongPiBench (ACL Anthology 2025.findings-acl.28, Tables 1 to 6), licensed under CC BY 4.0.',
  headline:
    'Unweighted mean Table SQL recall (%) across all 16 absolute position levels (Table 1) and all 16 relative spacing levels (Table 2) for all 11 evaluated models, with Table SQL absolute and relative means in parts and Code Completion and Wiki Retrieval means (Tables 3 to 6, commercial subset) in stats. Full open-source model names follow Section 4, while undated Gemini 1.5 Flash, GPT-4o-mini, ambiguous Claude Haiku (3 vs 3.5), DeepSeek, and GLM entries are guarded.',
  aliases: {
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'WizardLM-2-8x22B': 'wizardlm-2-8x22b',
    'Qwen2.5-7B': 'qwen2-5-7b',
    'Qwen2.5-14B': 'qwen2-5-14b',
    'Qwen2.5-32B': 'qwen2-5-32b',
    'Qwen2.5-72B': 'qwen2-5-72b',
  },
  parts: {
    tableSqlAbs: { name: 'Table SQL Absolute Position Mean', group: 'Table SQL' },
    tableSqlRel: { name: 'Table SQL Relative Spacing Mean', group: 'Table SQL' },
  },
  stats: {
    codeAbs: {
      name: 'Code Completion Absolute Mean',
      unit: '%',
      better: 'higher',
      note: 'Mean pass rate across 16 absolute position levels on Code Completion for the three commercial models (Table 3).',
    },
    codeRel: {
      name: 'Code Completion Relative Mean',
      unit: '%',
      better: 'higher',
      note: 'Mean pass rate across 16 relative spacing levels on Code Completion for the three commercial models (Table 4).',
    },
    wikiAbs: {
      name: 'Wiki Retrieval Absolute Mean',
      unit: '%',
      better: 'higher',
      note: 'Mean recall across 16 absolute position levels on Wiki Retrieval for the three commercial models (Table 5).',
    },
    wikiRel: {
      name: 'Wiki Retrieval Relative Mean',
      unit: '%',
      better: 'higher',
      note: 'Mean recall across 16 relative spacing levels on Wiki Retrieval for the three commercial models (Table 6).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);

    const sec1 = sliceBetween(
      text,
      /Performance\s*\/\s*%\s*\n\s*Model\s*\n\s*Lv\.\s*1/i,
      /Table 1:\s*Performance of various models across different absolute position levels/i,
      4500,
    );
    const sec2 = sliceBetween(
      text,
      /Table 1:\s*Performance of various models across different absolute position levels/i,
      /Table 2:\s*Performance of various models across different relative position levels/i,
      4500,
    );
    const sec3 = sliceBetween(
      text,
      /Table 2:\s*Performance of various models across different relative position levels/i,
      /Table 3:\s*Performance of various models across different absolute levels in Code Completion/i,
      3000,
    );
    const sec4 = sliceBetween(
      text,
      /Table 3:\s*Performance of various models across different absolute levels in Code Completion/i,
      /Table 4:\s*Performance of various models across different relative levels in Code Completion/i,
      3000,
    );
    const sec5 = sliceBetween(
      text,
      /Table 4:\s*Performance of various models across different relative levels in Code Completion/i,
      /Table 5:\s*Performance of various models across different absolute levels in Wiki Retrieval/i,
      3000,
    );
    const sec6 = sliceBetween(
      text,
      /Table 5:\s*Performance of various models across different absolute levels in Wiki Retrieval/i,
      /Table 6:\s*Performance of various models across different relative levels in Wiki Retrieval/i,
      3000,
    );

    const t1 = parsePdfRows(sec1, { minNums: 16, maxNums: 16 });
    const t2 = new Map(parsePdfRows(sec2, { minNums: 16, maxNums: 16 }).map((r) => [mapModel(r.label), mean(r.nums)]));
    const t3 = new Map(parsePdfRows(sec3, { minNums: 16, maxNums: 16 }).map((r) => [mapModel(r.label), mean(r.nums)]));
    const t4 = new Map(parsePdfRows(sec4, { minNums: 16, maxNums: 16 }).map((r) => [mapModel(r.label), mean(r.nums)]));
    const t5 = new Map(parsePdfRows(sec5, { minNums: 16, maxNums: 16 }).map((r) => [mapModel(r.label), mean(r.nums)]));
    const t6 = new Map(parsePdfRows(sec6, { minNums: 16, maxNums: 16 }).map((r) => [mapModel(r.label), mean(r.nums)]));

    if (t1.length !== 11 || t2.size !== 11) {
      throw new Error(`longpibench-distance: expected 11 rows in Tables 1 and 2, got ${t1.length} and ${t2.size}`);
    }

    return t1.map((r) => {
      const model = mapModel(r.label);
      const tableSqlAbs = mean(r.nums);
      const tableSqlRel = t2.get(model)!;
      const metrics: Record<string, number> = {
        tableSqlAbs,
        tableSqlRel,
      };
      if (t3.has(model)) metrics.codeAbs = t3.get(model)!;
      if (t4.has(model)) metrics.codeRel = t4.get(model)!;
      if (t5.has(model)) metrics.wikiAbs = t5.get(model)!;
      if (t6.has(model)) metrics.wikiRel = t6.get(model)!;
      return {
        model,
        score: round((tableSqlAbs + tableSqlRel) / 2, 2),
        metrics,
      };
    });
  },
} satisfies Leaderboard;
