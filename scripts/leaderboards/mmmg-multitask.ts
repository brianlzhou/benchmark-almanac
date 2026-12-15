import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { round } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://yaojh18.github.io/mmmg-leaderboard/#leaderboard';
const FEED = 'https://yaojh18.github.io/mmmg-leaderboard/data/data.json';

interface MmmgEntry {
  info: {
    name: string;
    date?: string;
    type?: string;
    size?: string;
  };
  i?: {
    object?: number | null;
    relation?: number | null;
    format?: number | null;
    'text rendering'?: number | null;
    overall?: number | null;
  } | null;
  it?: {
    consistency?: number | null;
    coherence?: number | null;
    editing?: number | null;
    reasoning?: number | null;
    overall?: number | null;
  } | null;
}

const board: Leaderboard = {
  benchmark: 'mmmg-multitask',
  url: URL,
  feed: FEED,
  headline: 'Overall score on the default Image Generation track of MMMG, scaled from 0 to 1 to a percentage, since no evaluated model covers all four modalities.',
  terms: 'The benchmark authors publish this public JSON leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'Imagen 3': 'imagen-3-generate-002',
  },
  parts: {
    object: { name: 'Object', group: 'Image Generation' },
    relation: { name: 'Relation', group: 'Image Generation' },
    format: { name: 'Format', group: 'Image Generation' },
    text_rendering: { name: 'Text Rendering', group: 'Image Generation' },
    image_text: { name: 'Interleaved Image-Text', group: 'Track' },
    it_consistency: { name: 'Consistency', group: 'Interleaved Image-Text' },
    it_coherence: { name: 'Coherence', group: 'Interleaved Image-Text' },
    it_editing: { name: 'Editing', group: 'Interleaved Image-Text' },
    it_reasoning: { name: 'Reasoning', group: 'Interleaved Image-Text' },
  },
  async fetch() {
    const data = await fetchJson<MmmgEntry[]>(FEED);
    const rows: LeaderboardRow[] = [];

    for (const entry of data) {
      if (!entry.i || typeof entry.i.overall !== 'number') continue;
      let name = entry.info.name.trim();
      let setting: string | undefined;
      if (/^Bagel\s*\(think\)$/i.test(name)) {
        name = 'BAGEL';
        setting = 'think';
      }

      const metrics: Record<string, number> = {};
      if (typeof entry.i.object === 'number') metrics.object = round(entry.i.object * 100, 2);
      if (typeof entry.i.relation === 'number') metrics.relation = round(entry.i.relation * 100, 2);
      if (typeof entry.i.format === 'number') metrics.format = round(entry.i.format * 100, 2);
      if (typeof entry.i['text rendering'] === 'number') metrics.text_rendering = round(entry.i['text rendering'] * 100, 2);
      if (entry.it && typeof entry.it.overall === 'number') metrics.image_text = round(entry.it.overall * 100, 2);
      for (const key of ['consistency', 'coherence', 'editing', 'reasoning'] as const) {
        const value = entry.it?.[key];
        if (typeof value === 'number') metrics['it_' + key] = value * 100;
      }

      const row: LeaderboardRow = {
        model: name,
        score: round(entry.i.overall * 100, 2),
        metrics,
      };
      if (setting) row.setting = setting;
      // The date is unqualified model metadata. Only the size has an explicit entry-level unit.
      const size = typeof entry.info.size === 'string' && entry.info.size.trim().match(/^(\d+(?:\.\d+)?)B$/);
      if (size && Number.isFinite(Number(size[1])) && Number(size[1]) > 0) row.params = Number(size[1]);
      if (entry.info.type === 'open_source') row.open = true;
      else if (entry.info.type === 'proprietary') row.open = false;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No MMMG Image Generation rows parsed');
    return rows;
  },
};

export default board;
