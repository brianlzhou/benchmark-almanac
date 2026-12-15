import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://groundingme.github.io';

export default {
  benchmark: 'groundingme',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static official leaderboard tables published on the GroundingME project website (groundingme.github.io).',
  headline: 'Total visual grounding localization accuracy (%) on GroundingME from the official project website, with Discriminative, Spatial, Limited, and Rejection splits in parts.',
  aliases: {
    'Qwen3-VL-A22B (Thinking)': 'qwen3-vl-235b-a22b',
    'Qwen3-VL-32B (Thinking)': 'qwen3-vl-32b-thinking',
    'Qwen3-VL-A22B': 'qwen3-vl-235b-a22b-instruct',
    'Qwen3-VL-32B': 'qwen3-vl-32b-instruct',
    'Qwen3-VL-A3B (Thinking)': 'qwen3-vl-30b-a3b-thinking',
    'Qwen3-VL-A3B': 'qwen3-vl-30b-a3b-instruct',
    'Qwen3-VL-8B (Thinking)': 'qwen3-vl-8b-thinking',
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-4B': 'qwen3-vl-4b-instruct',
    'Qwen3-VL-2B': 'qwen3-vl-2b-instruct',
    'GLM-4.5V': 'glm-4-5v',
    'GLM-4.5V (Thinking)': 'glm-4-5v',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'InternVL3.5-A28B': 'internvl3-5-241b-a28b',
  },
  parts: {
    discriminative: 'Discriminative (Dis.)',
    spatial: 'Spatial (Spa.)',
    limited: 'Limited (Lim.)',
    rejection: 'Rejection (Rej.)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tables = parseHtmlTables(html).filter(
      (t) => /Total/i.test(t[0]?.[2] ?? '') && /Dis\./i.test(t[0]?.[3] ?? '') && /Rej\./i.test(t[0]?.[6] ?? ''),
    );
    if (!tables.length) throw new Error('groundingme: leaderboard tables not found');
    const rows: LeaderboardRow[] = [];
    for (const tbl of tables) {
      for (const r of tbl.slice(1)) {
        const raw = (r[1] ?? '').trim();
        const total = num(r[2]);
        if (!raw || total === undefined) continue;
        const metrics: Record<string, number> = {};
        const d = num(r[3]); if (d !== undefined) metrics.discriminative = d;
        const s = num(r[4]); if (s !== undefined) metrics.spatial = s;
        const l = num(r[5]); if (l !== undefined) metrics.limited = l;
        const rej = num(r[6]); if (rej !== undefined) metrics.rejection = rej;
        const isThink = /\(Thinking\)$/i.test(raw);
        const stripped = raw.replace(/\s*\(Thinking\)$/i, '').trim();
        const useSetting = /^(?:GLM-4\.5V|Seed-1\.6-Vision-250815|MiMo-VL-7B-RL-2508)$/i.test(stripped);
        const model = useSetting ? stripped : guardUndated(raw);
        rows.push({
          model,
          ...(useSetting ? { setting: isThink ? 'Thinking' : 'Non-thinking' } : {}),
          score: total,
          metrics,
        });
      }
    }
    if (rows.length < 20) throw new Error(`groundingme: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
