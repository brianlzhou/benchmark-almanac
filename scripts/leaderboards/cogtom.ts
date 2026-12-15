// CogToM tests theory-of-mind reasoning across 46 paradigms in Chinese and English. While bilingual
// averages are plotted only in Figure 4, Table 1 tabulates overall average accuracy (%) for nine
// models on the Chinese test split under both Chain-of-Thought (CoT) and vanilla zero-shot prompts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.1448.pdf';

const board: Leaderboard = {
  benchmark: 'cogtom',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1448/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.1448/.',
  headline: 'The paper tabulates overall accuracy only on the Chinese split in Table 1 (bilingual averages appear only in Figure 4).',
  aliases: {
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('Table 1: Overall average accuracy (%) comparison')[0]?.split('\f').at(-1) ?? '';
    const lines = page.split('\n');
    const hi = lines.findIndex((l) => /Model\s+CoT\s+Vanilla/.test(l));
    if (hi < 0) throw new Error('CogToM Table 1 missing');
    const rows: LeaderboardRow[] = [];
    for (const rawLine of lines.slice(hi + 1)) {
      const line = rawLine.slice(0, 55).trim();
      const m = line.match(/^([A-Za-z][A-Za-z0-9._-]+)\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(-?\d+\.\d{2})$/);
      if (!m) continue;
      const model = m[1];
      const cot = Number(m[2]);
      const vanilla = Number(m[3]);
      rows.push({ model, setting: 'Chinese, CoT', score: cot });
      rows.push({ model, setting: 'Chinese, vanilla', score: vanilla });
    }
    return checked(rows, 18);
  },
};

export default board;
