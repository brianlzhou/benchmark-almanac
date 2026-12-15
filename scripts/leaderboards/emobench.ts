// The source reports no overall score. The headline is the plain mean of the 4 parts, computed by
// this importer. EmoBench evaluates emotional intelligence across two tasks in English and Chinese:
// Emotional Understanding (EU, Table 1) and Emotional Application (EA, Table 2). Both tables test
// the same 12 LLMs under Base and Chain-of-Thought (CoT) prompting (skipping the Random baseline).
// This importer averages the four overall accuracies (EU EN, EU ZH, EA EN, EA ZH) for each model
// and prompting setting, keeping all four in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.acl-long.326.pdf';

const rename: Record<string, string> = {
  'GPT 3.5': 'GPT-3.5-Turbo',
  'GPT 4': 'GPT-4',
};

function parseTable(block: string): Map<string, [number, number]> {
  const out = new Map<string, [number, number]>();
  for (const line of block.split('\n')) {
    const m = line.trim().match(/^(.+?)\s+\((Base|CoT)\)\s+(.*)$/);
    if (!m) continue;
    const nums = m[3].replace(/[†*]/g, '').trim().split(/\s+/).map(Number);
    if (nums.length !== 10 || nums.some((n) => !Number.isFinite(n))) continue;
    const model = rename[m[1].trim()] ?? m[1].trim();
    const setting = m[2];
    out.set(`${model}||${setting}`, [nums[8], nums[9]]);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'emobench',
  static: 'paper',
  url: 'https://aclanthology.org/2024.acl-long.326/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2024.acl-long.326/.',
  headline: 'The paper reports Emotional Understanding (Table 1) and Emotional Application (Table 2) separately in English and Chinese, so this is the plain mean of those four overall accuracies.',
  aliases: {
    'Yi-Chat-6B': 'yi-6b-chat',
    'Baichuan2-Chat-13B': 'baichuan2-13b-chat',
    'Qwen-Chat-14B': 'qwen-14b',
  },
  parts: {
    euEn: { name: 'Emotional Understanding (English)', group: 'Task and language', unit: '%' },
    euZh: { name: 'Emotional Understanding (Chinese)', group: 'Task and language', unit: '%' },
    eaEn: { name: 'Emotional Application (English)', group: 'Task and language', unit: '%' },
    eaZh: { name: 'Emotional Application (Chinese)', group: 'Task and language', unit: '%' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const euBlock = pdf.split('Table 1: Evaluation Results for E MO B ENCH')[0]?.split('\f').at(-1) ?? '';
    const eaBlock = pdf.split('Table 2: Evaluation Results for E MO B ENCH')[0]?.split('\f').at(-1) ?? '';
    const eu = parseTable(euBlock);
    const ea = parseTable(eaBlock);
    if (eu.size < 24 || ea.size < 24) {
      throw new Error(`EmoBench tables incomplete: EU=${eu.size}, EA=${ea.size}`);
    }
    const rows: LeaderboardRow[] = [];
    for (const [k, [euEn, euZh]] of eu) {
      const eaPair = ea.get(k);
      if (!eaPair) continue;
      const [eaEn, eaZh] = eaPair;
      const [model, setting] = k.split('||');
      rows.push({
        model,
        setting,
        score: Number(((euEn + euZh + eaEn + eaZh) / 4).toFixed(2)),
        metrics: { euEn, euZh, eaEn, eaZh },
      });
    }
    return checked(rows, 24);
  },
};

export default board;
