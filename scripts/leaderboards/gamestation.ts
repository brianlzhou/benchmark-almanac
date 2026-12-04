// GameStation (arXiv:2612.05164): 130 long-horizon tasks across nine modern video games and four capability
// dimensions. Table 4 evaluates 12 proprietary and open-weight models under both Naive Agent Loop (NAL) and
// GameStationHarness (GSH), averaging three attempts per task. The headline score is overall mean task progress (TP,
// 0 to 100), with per-dimension TP in parts and task completion (TC, %) in stats. LaTeXML nests small header tables
// inside Table 4, so we flatten inner tables inside the Table 4 figure before parsing rows.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2612.05164';

const firstNum = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  const m = s.match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : undefined;
};

function flattenOuterTables(html: string): string {
  let depth = 0;
  return html
    .replace(/<cite\b[^>]*>[\s\S]*?<\/cite>/gi, '')
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(/<\/?table\b[^>]*>/gi, (tag) => {
      if (tag.startsWith('</')) return --depth === 0 ? tag : '';
      return ++depth === 1 ? tag : '';
    });
}

const board: Leaderboard = {
  benchmark: 'gamestation',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.05164',
  feed: `${FEED} (Table 4, overall mean task progress)`,
  terms: 'arXiv HTML rendering of the GameStation paper, published by the authors on arXiv.',
  reference: ['GameStationHarness', 'Naive Agent Loop'],
  aliases: {
    'Gemini-4-argon': 'gemini-4-argon',
    'GPT-6-luna': 'gpt-6-luna',
    'Claude-opus-5.5': 'claude-opus-5-5',
    'Qwen3.8-max': 'qwen-3-8-max',
    'Kimi-K3': 'kimi-k3',
    'GLM-5.3-flash': 'glm-5-3-flash',
    'Minimax-M3': 'minimax-m3',
    'Qwen3.8-27B': 'qwen-3-8-27b',
    'Qwen3.5-9B': 'qwen3-5-9b',
  },
  parts: {
    puzzle: { name: 'Puzzle and spatial reasoning', group: 'Dimension' },
    strategic: { name: 'Strategic planning', group: 'Dimension' },
    compositional: { name: 'Compositional execution', group: 'Dimension' },
    sensorimotor: { name: 'Sensorimotor control', group: 'Dimension' },
  },
  stats: {
    completion: { name: 'Overall task completion', unit: '%', better: 'higher' },
    puzzleCompletion: { name: 'Puzzle task completion', unit: '%', better: 'higher' },
    strategicCompletion: { name: 'Strategic task completion', unit: '%', better: 'higher' },
    compositionalCompletion: { name: 'Compositional task completion', unit: '%', better: 'higher' },
    sensorimotorCompletion: { name: 'Sensorimotor task completion', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const capIdx = html.indexOf('Main results on GameStation');
    if (capIdx < 0) throw new Error('GameStation Table 4 caption not found');
    const figStart = html.lastIndexOf('<figure', capIdx);
    const figEnd = html.indexOf('</figure>', capIdx);
    if (figStart < 0 || figEnd < 0) throw new Error('GameStation Table 4 figure bounds not found');

    const figHtml = flattenOuterTables(html.slice(figStart, figEnd + 9));
    const [main] = tables(figHtml);
    if (!main || main.length < 24) throw new Error('GameStation Table 4 could not be parsed');

    let harness: string | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of main) {
      if (r.length === 1) {
        const label = r[0]?.text.trim();
        if (/Naive Agent Loop/i.test(label ?? '')) harness = 'Naive Agent Loop';
        else if (/GameStationHarness/i.test(label ?? '')) harness = 'GameStationHarness';
        continue;
      }
      if (r.length !== 11 || !harness) continue;
      let model = r[0]?.text.trim();
      if (!model || /^Model$/i.test(model)) continue;
      // Section 5.1 specifies EvoCUA (32B); disambiguate from EvoCUA-8B in data/models.json
      if (model === 'EvoCUA') model = 'EvoCUA-32B';

      const vals = r.slice(1).map((c) => firstNum(c.text));
      if (vals.some((v) => v === undefined)) continue;
      const [pTc, pTp, sTc, sTp, cTc, cTp, mTc, mTp, oTc, oTp] = vals as number[];

      rows.push({
        model,
        harness,
        trials: 3,
        date: '2026-12-03',
        score: oTp,
        metrics: {
          puzzle: pTp,
          strategic: sTp,
          compositional: cTp,
          sensorimotor: mTp,
          completion: oTc,
          puzzleCompletion: pTc,
          strategicCompletion: sTc,
          compositionalCompletion: cTc,
          sensorimotorCompletion: mTc,
        },
      });
    }
    if (rows.length < 24) throw new Error(`GameStation Table 4 returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
