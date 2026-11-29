// BLURB (Biomedical Language Understanding and Reasoning Benchmark) evaluates biomedical NLP
// across 13 datasets in six task groups (NER, PICO, RE, SS, Document Classification, QA).
// Reads the official Microsoft Research leaderboard HTML table.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const url = 'https://microsoft.github.io/BLURB/leaderboard.html';

const strip = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

const board: Leaderboard = {
  benchmark: 'blurb',
  url,
  feed: url,
  terms: 'Microsoft Research publishes the public BLURB leaderboard HTML table at https://microsoft.github.io/BLURB/leaderboard.html.',
  parts: {
    ner: { name: 'NER', unit: '%' },
    pico: { name: 'PICO', unit: '%' },
    re: { name: 'Relation extraction', unit: '%' },
    ss: { name: 'Sentence similarity', unit: '%' },
    docClass: { name: 'Document classification', unit: '%' },
    qa: { name: 'Question answering', unit: '%' },
  },
  stats: {
    microAvg: { name: 'Micro average', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await (await fetch(url)).text();
    const table = html.match(/<table[^>]*id="overall_leaderboard"[\s\S]*?<\/table>/i)?.[0];
    if (!table) throw new Error('Missing BLURB overall_leaderboard table');
    const tbody = table.match(/<tbody[\s\S]*?<\/tbody>/i)?.[0] ?? table;
    const rows: LeaderboardRow[] = [];
    for (const m of tbody.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => c[1]);
      if (cells.length < 10) continue;
      const modelCell = cells[1];
      const strong = modelCell.match(/<strong[^>]*>([\s\S]*?)<\/strong>/i)?.[1];
      const rawText = strip(modelCell);
      const model = strong ? strip(strong) : rawText.split(/\s+[—–-]\s+/)[0].trim();
      if (!model) continue;
      const orgPart = rawText.includes('—') ? rawText.split('—').slice(1).join(' ').trim() : undefined;
      const href = modelCell.match(/<a[^>]+href="(https?:\/\/[^"]+)"/i)?.[1];
      const nums = cells.slice(2, 10).map((c) => Number(strip(c)));
      if (nums.some((n) => !Number.isFinite(n))) continue;
      rows.push({
        model,
        score: nums[0],
        ...(orgPart ? { submitter: orgPart } : {}),
        ...(href ? { link: href } : {}),
        metrics: {
          microAvg: nums[1],
          ner: nums[2],
          pico: nums[3],
          re: nums[4],
          ss: nums[5],
          docClass: nums[6],
          qa: nums[7],
        },
      });
    }
    return checked(rows, 15);
  },
};

export default board;
