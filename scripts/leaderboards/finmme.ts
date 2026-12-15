import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1426.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.24714';

const DOMAIN_KEYS = [
  'energy',
  'realEstate',
  'derivatives',
  'materials',
  'macroeconomics',
  'assetAllocation',
  'strategy',
  'fixedIncome',
  'equity',
  'industrials',
  'tmt',
  'transportation',
  'financials',
  'consumer',
  'pharma',
  'otherDomains',
] as const;

function canonicalModel(raw: string): string {
  const s = raw.trim();
  if (/^Gemini\s+Flash\s+2\.0$/i.test(s)) return guardSnapshot('Gemini 2.0 Flash');
  if (/^GPT-4o\s+Mini$/i.test(s)) return guardSnapshot('GPT-4o-mini');
  if (/^Qwen-?VL-?2\.5\s+72B$/i.test(s) || /^Qwen2\.5-VL\s+72B$/i.test(s)) return 'Qwen2.5-VL-72B';
  if (/^Qwen-?VL-?2\s+72B$/i.test(s) || /^Qwen2-VL\s+72B$/i.test(s)) return 'Qwen2-VL-72B';
  if (/^Qwen-?VL-?2\s+7B$/i.test(s) || /^Qwen2-VL\s+7B$/i.test(s)) return 'Qwen2-VL-7B';
  if (/^Qwen-?VL-?2\.5\s+3B$/i.test(s) || /^Qwen2\.5-VL\s+3B$/i.test(s)) return 'Qwen2.5-VL-3B';
  if (/^InternVL[-\s]?2\.5[-\s]?8B$/i.test(s)) return 'InternVL2.5-8B';
  if (/^MiniCPM-O\s+2\.6$/i.test(s)) return 'MiniCPM-o-2.6';
  if (/^DeepSeekVL-2$/i.test(s)) return 'DeepSeek-VL2';
  if (/^DeepSeekVL-2\s+Small$/i.test(s)) return 'DeepSeek-VL2-Small';
  if (/^DeepSeekVL-2\s+Tiny$/i.test(s)) return 'DeepSeek-VL2-Tiny';
  if (/^Phi-3\s+V$/i.test(s)) return 'Phi-3-vision-128k';
  if (/^Phi-3\.5\s+V$/i.test(s)) return 'Phi-3.5-vision';
  return guardSnapshot(s);
}

export default {
  benchmark: 'finmme',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from FinMME (ACL Anthology 2025.acl-long.1426, Tables 3 and 4), licensed under CC BY 4.0.',
  headline:
    'FinScore (0 to 100 scale, combining domain-normalized accuracy with hallucination penalty) from Table 3, with evaluation dimension and Table 4 sector accuracies in parts and overall domain-normalized average accuracy as a stat. Undated Gemini 2.0 Flash, Claude 3.5 Sonnet, GPT-4o, and GPT-4o mini snapshots are guarded.',
  aliases: {
    'Claude 3.5 Haiku': 'claude-3-5-haiku',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'MiniCPM-o-2.6': 'minicpm-o-2-6',
    'DeepSeek-VL2': 'deepseek-vl2',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    'DeepSeek-VL2-Small': 'deepseek-vl2-small',
    'Phi-3-vision-128k': 'phi-3-vision-128k-instruct',
    'Phi-3.5-vision': 'phi-3-5-vision-instruct',
    'DeepSeek-VL2-Tiny': 'deepseek-vl2-tiny',
  },
  stats: {
    avgAccuracy: {
      name: 'Domain-Normalized Average Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Average accuracy across the six Table 3 evaluation dimensions prior to hallucination penalty.',
    },
  },
  parts: {
    comprehension: { name: 'Comprehensive Understanding', group: 'Dimension', unit: '%' },
    fineGrained: { name: 'Fine-Grained Perception', group: 'Dimension', unit: '%' },
    reasoning: { name: 'Analysis and Reasoning', group: 'Dimension', unit: '%' },
    singleAnswer: { name: 'Single Answer', group: 'Dimension', unit: '%' },
    multiAnswer: { name: 'Multiple Answers', group: 'Dimension', unit: '%' },
    calculation: { name: 'Calculation', group: 'Dimension', unit: '%' },
    energy: { name: 'Energy and Utilities', group: 'Domain', unit: '%' },
    realEstate: { name: 'Real Estate and Construction', group: 'Domain', unit: '%' },
    derivatives: { name: 'Derivatives and Commodities', group: 'Domain', unit: '%' },
    materials: { name: 'Materials and Chemicals', group: 'Domain', unit: '%' },
    macroeconomics: { name: 'Macroeconomic Research', group: 'Domain', unit: '%' },
    assetAllocation: { name: 'Broad Asset Allocation', group: 'Domain', unit: '%' },
    strategy: { name: 'Strategy Research', group: 'Domain', unit: '%' },
    fixedIncome: { name: 'Fixed Income', group: 'Domain', unit: '%' },
    equity: { name: 'Equity Research', group: 'Domain', unit: '%' },
    industrials: { name: 'Industrials and Manufacturing', group: 'Domain', unit: '%' },
    tmt: { name: 'TMT', group: 'Domain', unit: '%' },
    transportation: { name: 'Transportation and Logistics', group: 'Domain', unit: '%' },
    financials: { name: 'General Financials', group: 'Domain', unit: '%' },
    consumer: { name: 'Consumer', group: 'Domain', unit: '%' },
    pharma: { name: 'Pharmaceuticals and Biotech', group: 'Domain', unit: '%' },
    otherDomains: { name: 'Others', group: 'Domain', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);

    // Table 3: 8 numeric columns (Compre, FG, Reason, Single, Multi, Cal, Avg, FinScore)
    const sec3 = sliceBetween(
      text,
      /Method\s+Compre\.\s+FG\s+Reason\.\s+Single\.\s+Multi\.\s+Cal\.\s+Avg\.\s+FinScore/i,
      /Table 3:\s*Performance Comparison/i,
      6000,
    );
    const t3 = parsePdfRows(sec3, {
      minNums: 8,
      maxNums: 8,
      skipRe: /^(?:Method|Proprietary|Open-source)/i,
    });

    // Table 4: 16 domain columns
    const sec4 = sliceBetween(
      text,
      /Method\s+Energy\s+Estate\s+Deriva\./i,
      /Table 4:\s*Domain-specific Performance Comparison/i,
      6000,
    );
    const t4 = parsePdfRows(sec4, {
      minNums: 16,
      maxNums: 16,
      skipRe: /^(?:Method|Proprietary|Open-source)/i,
    });

    const domainsByModel = new Map<string, number[]>();
    for (const r of t4) {
      domainsByModel.set(canonicalModel(r.label), r.nums);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3) {
      const model = canonicalModel(r.label);
      const metrics: Record<string, number> = {
        comprehension: r.nums[0],
        fineGrained: r.nums[1],
        reasoning: r.nums[2],
        singleAnswer: r.nums[3],
        multiAnswer: r.nums[4],
        calculation: r.nums[5],
        avgAccuracy: r.nums[6],
      };
      const doms = domainsByModel.get(model);
      if (doms && doms.length === DOMAIN_KEYS.length) {
        for (let i = 0; i < DOMAIN_KEYS.length; i++) {
          metrics[DOMAIN_KEYS[i]] = doms[i];
        }
      }
      rows.push({
        model,
        score: r.nums[7],
        metrics,
      });
    }

    if (rows.length !== 17) {
      throw new Error(`finmme: expected 17 model rows from Table 3, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
