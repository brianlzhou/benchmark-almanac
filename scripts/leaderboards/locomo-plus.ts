// LoCoMo-Plus tests cognitive long-term conversational memory by checking whether models apply an
// earlier implied preference or constraint in a later dialogue turn. Table 1 evaluates 11 bare
// LLMs (full conversation context) plus three RAG retrievers and three conversational memory
// systems built on GPT-4o. The LoCoMo-Plus column (%) is the headline score, while the companion
// LoCoMo factual-memory average (%) and the LoCoMo-to-LoCoMo-Plus gap (%) are stored as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.1150.pdf';

const board: Leaderboard = {
  benchmark: 'locomo-plus',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1150/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.1150/.',
  harnesses: 'system',
  aliases: {
    'Qwen2.5-3B-Instruct': 'qwen2-5-3b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
  },
  stats: {
    locomoAvg: { name: 'LoCoMo factual average', unit: '%', better: 'higher' },
    gap: { name: 'LoCoMo to LoCoMo-Plus gap', unit: '%', better: 'lower' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 1: Overall performance of a wide range of models and memory systems')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('LoCoMo-Plus') || !block.includes('Memory Systems')) {
      throw new Error('LoCoMo-Plus Table 1 missing');
    }
    const rows: LeaderboardRow[] = [];
    let section = '';
    for (const line of block.split('\n')) {
      const t = line.trim();
      if (/^Open Source LLM$/i.test(t)) { section = 'open'; continue; }
      if (/^Close Source LLM$/i.test(t)) { section = 'closed'; continue; }
      if (/^RAG-based Methods/i.test(t)) { section = 'rag'; continue; }
      if (/^Memory Systems/i.test(t)) { section = 'memory'; continue; }
      const m = t.match(/^([A-Za-z][A-Za-z0-9._-]+)\s+((?:\d+\.\d{2}\s+){7}\d+\.\d{2})$/);
      if (!m) continue;
      const raw = m[1];
      const vals = m[2].trim().split(/\s+/).map(Number);
      const locomoAvg = vals[5];
      const score = vals[6];
      const gap = vals[7];
      if (section === 'rag') {
        rows.push({
          model: 'GPT-4o',
          harness: `RAG (${raw})`,
          setting: 'Top-5 retrieval',
          score,
          metrics: { locomoAvg, gap },
        });
      } else if (section === 'memory') {
        rows.push({
          model: 'GPT-4o',
          harness: raw,
          score,
          metrics: { locomoAvg, gap },
        });
      } else {
        const model = /^gemini-2\.5-flash$/i.test(raw) ? 'gemini-2.5-flash (snapshot unspecified)' : raw;
        rows.push({
          model,
          setting: 'Full context',
          score,
          metrics: { locomoAvg, gap },
        });
      }
    }
    return checked(rows, 17);
  },
};

export default board;
