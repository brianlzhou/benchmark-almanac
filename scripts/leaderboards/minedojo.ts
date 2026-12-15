// MineDojo evaluates open-ended embodied agents in Minecraft across programmatic hunting, harvesting, combat, and exploration tasks.
// Reads Table 1 from the MineDojo arXiv HTML paper, reporting unweighted mean success rate (%) across the eight tasks shared by all five agents.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2206.08853';
const r2 = (v: number) => Math.round(v * 100) / 100;

function extractMean(cell: string | undefined): number | undefined {
  if (!cell || /N\/A/i.test(cell)) return undefined;
  const cleaned = cell
    .replace(/\\color\[[^\]]*\]\{[^}]*\}/g, '')
    .replace(/\\hphantom\{[^}]*\}/g, '')
    .replace(/\\mathbf/g, '')
    .replace(/[{}]/g, ' ');
  return num(cleaned.split(/\\pm|±/)[0]);
}

const board: Leaderboard = {
  benchmark: 'minedojo',
  url: 'https://arxiv.org/abs/2206.08853',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean success rate (%) across the eight programmatic Minecraft tasks evaluated by all five agents in Table 1.',
  parts: {
    milkCow: 'Milk Cow',
    huntCow: 'Hunt Cow',
    shearSheep: 'Shear Sheep',
    huntSheep: 'Hunt Sheep',
    combatSpider: 'Combat Spider',
    combatZombie: 'Combat Zombie',
    combatPigman: 'Combat Pigman',
    combatEnderman: 'Combat Enderman',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.[0] === 'Group' && t[0]?.includes('Manual Reward') && t[0]?.includes('CLIP OpenAI'),
    );
    if (!table) throw new Error('MineDojo Table 1 missing');
    const taskKeys: [string, string][] = [
      ['Milk Cow', 'milkCow'],
      ['Hunt Cow', 'huntCow'],
      ['Shear Sheep', 'shearSheep'],
      ['Hunt Sheep', 'huntSheep'],
      ['Combat Spider', 'combatSpider'],
      ['Combat Zombie', 'combatZombie'],
      ['Combat Pigman', 'combatPigman'],
      ['Combat Enderman', 'combatEnderman'],
    ];
    const nameMap: Record<string, string> = {
      'Ours (Attn)': 'MineCLIP (Attn)',
      'Ours (Avg)': 'MineCLIP (Avg)',
    };
    const rows: LeaderboardRow[] = [];
    for (let col = 2; col < table[0].length; col++) {
      const raw = (table[0][col] ?? '').trim();
      const model = nameMap[raw] ?? raw;
      if (!model) continue;
      const metrics: Record<string, number> = {};
      const vals: number[] = [];
      for (const [taskName, key] of taskKeys) {
        const row = table.find((r) => (r[1] ?? '').trim() === taskName);
        const v = extractMean(row?.[col]);
        if (v !== undefined) {
          metrics[key] = v;
          vals.push(v);
        }
      }
      if (vals.length !== taskKeys.length) continue;
      rows.push({
        model,
        score: r2(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
