import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-acl.528/';
const PDF_URL = 'https://aclanthology.org/2026.findings-acl.528.pdf';

const CATS = [
  'it', 'health', 'game', 'econ', 'sci', 'mach', 'daily', 'shop', 'math', 'ent', 'trans', 'nature', 'code',
] as const;

function normModel(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  const map: Record<string, string> = {
    'GPT 5': 'GPT-5',
    'GPT 5 Mini': 'GPT-5 mini',
    'GPT 5 Nano': 'GPT-5 nano',
    'Grok 4': 'Grok 4',
    'Mistral Medium 3.1': 'Mistral Medium 3.1',
    'Pixtral Large': 'Pixtral Large',
    'Mistral Small 24B': 'Mistral Small 24B (version unspecified)',
    'Pixtral 12B': 'Pixtral 12B',
    'InternVL3.5 38B': 'InternVL3.5-38B',
    'InternVL3.5 14B': 'InternVL3.5-14B',
    'InternVL3.5 8B': 'InternVL3.5-8B',
    'InternVL3.5 4B': 'InternVL3.5-4B',
    'InternVL3.5 2B': 'InternVL3.5-2B',
    'InternVL3.5 1B': 'InternVL3.5-1B',
    'Qwen2.5 VL 72B': 'Qwen2.5-VL-72B',
    'Qwen2.5 VL 7B': 'Qwen2.5-VL-7B',
    'Qwen2.5 VL 3B': 'Qwen2.5-VL-3B',
  };
  return map[s] ?? guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'haerae-vision',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Table 15 from Findings of ACL 2026 (ACL Anthology, CC BY 4.0).',
  parts: {
    it: { name: 'IT', group: 'Category' },
    health: { name: 'Health', group: 'Category' },
    game: { name: 'Game', group: 'Category' },
    econ: { name: 'Economics', group: 'Category' },
    sci: { name: 'Science', group: 'Category' },
    mach: { name: 'Machinery', group: 'Category' },
    daily: { name: 'Daily Life', group: 'Category' },
    shop: { name: 'Shopping', group: 'Category' },
    math: { name: 'Math', group: 'Category' },
    ent: { name: 'Entertainment', group: 'Category' },
    trans: { name: 'Transportation', group: 'Category' },
    nature: { name: 'Nature', group: 'Category' },
    code: { name: 'Code', group: 'Category' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t15Sec = sliceBetween(text, /Model\s+IT\s+Health\s+Game\s+Econ\s+Sci/i, /Table\s+15:\s+Complete performance across all 13 categories/i, 16000);

    const rows: LeaderboardRow[] = [];
    for (const line of t15Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9. -]+?)\s{2,}((?:\d+\.\d{2}\d+\.\d{2}\s+){13}\d+\.\d{2}\d+\.\d{2})\s*$/);
      if (!m) continue;
      const means = [...m[2].matchAll(/(\d+\.\d{2})\d+\.\d{2}/g)].map((x) => Number(x[1]));
      if (means.length !== 14) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < CATS.length; i++) metrics[CATS[i]] = means[i];
      rows.push({
        model: normModel(m[1]),
        score: means[13],
        metrics,
      });
    }

    if (rows.length < 39) {
      throw new Error(`haerae-vision: expected at least 39 rows in Table 15, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
