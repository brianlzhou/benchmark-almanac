// 3DCodeArena single-turn pool: combined Bradley-Terry Elo from the live Next.js payload.
// Keep modality scores, confidence bounds, vote counts, executability and the published cost frontier.
import { jsonAfter, nextFlight, tables } from '../lib/html.ts';
import { bodyHooks } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { code3dRows } from '../lib/boards/3dcodearena.ts';
const board: Leaderboard = {
  benchmark: '3dcodearena', url: 'https://www.3dcodebench.com/leaderboard',
  parts: {
    bt_elo_text: { name: 'Text', group: 'Modality' },
    bt_elo_image: { name: 'Image', group: 'Modality' },
  },
  stats: {
    textTimeSeconds: { name: 'Single-shot text to 3D time', unit: 'seconds', better: 'lower', note: '3DCodeBench paper results for the text track only. The live Arena headline combines both tracks.' },
    textTokens: { name: 'Single-shot text to 3D tokens', unit: 'tokens', note: 'The 3DCodeBench paper table does not distinguish input and output tokens.' },
    elo_text: { name: 'Text online Elo (K=4)', unit: 'elo', better: 'higher' },
    elo_text_k8: { name: 'Text online Elo (K=8)', unit: 'elo', better: 'higher' },
    elo_image: { name: 'Image online Elo (K=4)', unit: 'elo', better: 'higher' },
    elo_image_k8: { name: 'Image online Elo (K=8)', unit: 'elo', better: 'higher' },
    elo_combined: { name: 'Combined online Elo (K=4)', unit: 'elo', better: 'higher' },
    elo_combined_k8: { name: 'Combined online Elo (K=8)', unit: 'elo', better: 'higher' },
    n_games_text: { name: 'Text games', unit: 'count' },
    n_games_image: { name: 'Image games', unit: 'count' },
    n_games_combined: { name: 'Combined games', unit: 'count' },
    ok_text: { name: 'Text executable prompts', unit: 'count', note: 'Prompts that produced executable Blender code and a non-empty mesh.' },
    ok_image: { name: 'Image executable prompts', unit: 'count', note: 'Prompts that produced executable Blender code and a non-empty mesh.' },
    total_text: { name: 'Text prompts', unit: 'count' },
    total_image: { name: 'Image prompts', unit: 'count' },
    exec_text: { name: 'Text code-run rate', unit: 'score', better: 'higher', note: 'Fraction of prompts where the model produced executable Blender code and a non-empty mesh, from 0 to 1.' },
    exec_image: { name: 'Image code-run rate', unit: 'score', better: 'higher', note: 'Fraction of prompts where the model produced executable Blender code and a non-empty mesh, from 0 to 1.' },
  },
  feed: 'https://www.3dcodebench.com/leaderboard (models payload); https://www.3dcodebench.com/ (cost chart)',
  terms: 'Public 3DCodeBench results. No separate data license is stated on the leaderboard; the almanac credits and links the source.',
  aliases: { 'gemma-4-26b-a4b-it': 'gemma-4-26b-a4b' },
  chart: { title: 'Cost vs. Human-Preference Elo', x: { key: 'listPriceCostPerQuery', label: 'Per-query list-price cost', unit: '$', better: 'lower', log: true }, y: { key: 'score', label: '3DCodeArena BT-Elo', unit: 'Elo', better: 'higher' } },
  async fetch() {
    // Reuse the two responses read by code3dRows. Only the first table is single-turn.
    let home = '', leaderboard = '';
    const capture = (url: string, body: string) => {
      if (url === 'https://www.3dcodebench.com/') home = body;
      if (url === this.url) leaderboard = body;
    };
    bodyHooks.push(capture);
    let rows: LeaderboardRow[];
    try {
      rows = await code3dRows();
    } finally {
      const at = bodyHooks.indexOf(capture);
      if (at >= 0) bodyHooks.splice(at, 1);
    }
    const models = jsonAfter<{ slug: string; display_name: string }[]>(nextFlight(leaderboard), '"models":');
    const context = home.slice(home.indexOf('Main results — single-shot'), home.indexOf('<table'));
    if (!/<button[^>]*shadow-sm[^>]*>Text → 3D<\/button>/.test(context)) throw new Error('Missing text-track table');
    const table = tables(home)[0];
    const labels = table[0].map(c => c.text.replace(/[↕▼▲↑↓]/g, '').trim());
    const time = labels.indexOf('Time (s)'), tokens = labels.indexOf('Tokens');
    if (time < 0 || tokens < 0 || labels[0] !== 'Model') throw new Error('Missing single-turn efficiency columns');
    for (const row of rows) {
      const name = models.find(m => m.slug === row.model)?.display_name;
      const matches = table.slice(1).filter(r => r[0].text.toLowerCase() === name?.toLowerCase());
      if (!matches.length) continue; // No inferred aliases for shortened model names.
      if (matches.length !== 1) throw new Error('Single-turn model identity changed');
      const t = matches[0][time].text, n = matches[0][tokens].text.replace(/,/g, '');
      if (/^\d+(?:\.\d+)?$/.test(t)) (row.metrics ??= {}).textTimeSeconds = Number(t);
      if (/^\d+$/.test(n)) (row.metrics ??= {}).textTokens = Number(n);
    }
    return rows;
  },
};
export default board;
