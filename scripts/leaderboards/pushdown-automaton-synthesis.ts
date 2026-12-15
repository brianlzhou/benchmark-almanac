import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.2058.pdf';

const MODEL_MAP: Record<string, string> = {
  'Deepseek v3.2': 'DeepSeek-V3.2',
};

const board: Leaderboard = {
  benchmark: 'pushdown-automaton-synthesis',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2058/',
  feed: FEED,
  terms: 'Table 1 from the Pushdown Automaton Synthesis Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Pooled pushdown automaton synthesis accuracy (%) across three independent trials on 41 context-free languages.',
  stats: {
    turn1: { name: 'Turn 1 Accuracy', unit: '%', better: 'higher' },
    turn2: { name: 'Turn 2 Accuracy', unit: '%', better: 'higher' },
    turn3: { name: 'Turn 3 Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Turn 1\s+Turn 2\s+Turn 3\s+Total/, /Table 1:\s*Accuracy Statistics on 41 CFLs/, 3000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s{2,}\d+\s+\d+\s+(\d+\.\d+)\s+\d+\s+\d+\s+(\d+\.\d+)\s+\d+\s+\d+\s+(\d+\.\d+)\s+\d+\s+\d+\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: Number(m[5]),
        trials: 3,
        metrics: {
          turn1: Number(m[2]),
          turn2: Number(m[3]),
          turn3: Number(m[4]),
        },
      });
    }
    if (rows.length < 6) throw new Error(`Pushdown Automaton Synthesis Table 1 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
