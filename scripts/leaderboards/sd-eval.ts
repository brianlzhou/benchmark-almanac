// SD-Eval evaluates spoken dialogue understanding beyond transcribed words across emotion, accent, age, and environment.
// Table 2 of arXiv:2406.13340 reports GPT-4o judge scores (1 to 10) and text metrics across all four paralinguistic splits.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2406.13340';
const round2 = (v: number) => Math.round(v * 100) / 100;

type SplitKey = 'emotion' | 'accent' | 'age' | 'environment';

const splitKey = (s: string): SplitKey | null => {
  if (/test-emo|Emotion/i.test(s)) return 'emotion';
  if (/test-acc|Accent/i.test(s)) return 'accent';
  if (/test-age|Age/i.test(s)) return 'age';
  if (/test-env|Environment/i.test(s)) return 'environment';
  return null;
};

const board: Leaderboard = {
  benchmark: 'sd-eval',
  static: 'paper',
  url: 'https://github.com/amphionspace/SD-Eval',
  feed,
  terms: 'The authors publish Table 2 on arXiv. https://arxiv.org/abs/2406.13340',
  aliases: {
    'Qwen2-Audio-AA': 'qwen2-audio-7b-instruct',
  },
  parts: {
    emotion: { name: 'Emotion', group: 'Paralinguistic split' },
    accent: { name: 'Accent', group: 'Paralinguistic split' },
    age: { name: 'Age', group: 'Paralinguistic split' },
    environment: { name: 'Environment', group: 'Paralinguistic split' },
  },
  stats: {
    bertScore: { name: 'BERTScore', unit: '%', better: 'higher', note: 'Mean BERTScore across the four spoken dialogue splits.' },
    rougeL: { name: 'ROUGE-L', unit: '%', better: 'higher', note: 'Mean ROUGE-L across the four spoken dialogue splits.' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t2 = tables.find((t) =>
      t[0]?.includes('BLEU-4') &&
      t[0]?.includes('BERTScore') &&
      t[1]?.includes('GPT-4o'),
    );
    if (!t2) throw new Error('Missing SD-Eval Table 2');

    const acc = new Map<
      string,
      { splits: Partial<Record<SplitKey, number>>; bert: number[]; rouge: number[] }
    >();
    let currentSplit: SplitKey | null = null;

    for (const cells of t2.slice(2)) {
      const c0 = (cells[0] ?? '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
      if (!c0) continue;
      if (c0 === (cells[1] ?? '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim()) {
        const sk = splitKey(c0);
        if (sk) currentSplit = sk;
        continue;
      }
      if (!currentSplit || /Upper Bound/i.test(c0)) continue;
      const gpt4o = numberCell(cells[8] ?? '');
      if (!Number.isFinite(gpt4o)) continue;
      let entry = acc.get(c0);
      if (!entry) {
        entry = { splits: {}, bert: [], rouge: [] };
        acc.set(c0, entry);
      }
      entry.splits[currentSplit] = gpt4o;
      const rouge = numberCell(cells[2] ?? '');
      const bert = numberCell(cells[4] ?? '');
      if (Number.isFinite(rouge)) entry.rouge.push(rouge);
      if (Number.isFinite(bert)) entry.bert.push(bert);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, data] of acc) {
      const vals = Object.values(data.splits).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      if (vals.length < 4) continue;
      const metrics: Record<string, number> = {
        emotion: data.splits.emotion!,
        accent: data.splits.accent!,
        age: data.splits.age!,
        environment: data.splits.environment!,
      };
      if (data.bert.length) metrics.bertScore = round2(data.bert.reduce((a, b) => a + b, 0) / data.bert.length);
      if (data.rouge.length) metrics.rougeL = round2(data.rouge.reduce((a, b) => a + b, 0) / data.rouge.length);
      rows.push({
        model,
        score: round2(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics,
      });
    }
    return checked(rows, 6);
  },
};

export default board;
