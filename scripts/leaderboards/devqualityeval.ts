// DevQualityEval (Symflower): multi-language code generation, repair and test-writing leaderboard v1.0 from devqualityeval.com.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { guardModelSnapshot } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://devqualityeval.com/';

interface DevQualityItem {
  group: string;
  bars: { id: string; value: number }[];
}

function parseDevQualityModel(raw: string): { model: string; setting?: string; date?: string } {
  // Format: "OpenAI: ChatGPT-4o (2025-03-27)" or "OpenAI: o3-mini (2025-01-31) (reasoning-effort=high)"
  let name = raw.replace(/^[A-Za-z0-9 ._-]+:\s+/, '').trim();
  let setting: string | undefined;
  const effortMatch = name.match(/\s*\(reasoning-effort=([^)]+)\)/i);
  if (effortMatch) {
    setting = effortMatch[1].trim().toLowerCase();
    name = name.replace(effortMatch[0], '').trim();
  }
  // Convert parenthesized checkpoint date "(2025-03-27)" into "-2025-03-27" so the resolver reads the exact snapshot.
  const dateMatch = name.match(/\s*\((\d{4}-\d{2}-\d{2})\)/);
  if (dateMatch) {
    const withoutDate = name.replace(dateMatch[0], '').trim();
    const runDate = dateMatch[1];
    // Preserve Symflower's distinct run dates on Gemini 2.0 Flash and Ministral 8B so repeated evaluations do not collide.
    if (/^Gemini 2\.0 Flash$/i.test(withoutDate) && (runDate === '2025-02-14' || runDate === '2025-03-31')) {
      return {
        model: 'Gemini 2.0 Flash-2025-02-05',
        setting: setting ? `${setting}, ${runDate} eval` : `${runDate} eval`,
        date: runDate,
      };
    }
    if (/^Ministral 8B$/i.test(withoutDate) && runDate === '2025-03-31') {
      return {
        model: 'Ministral 8B',
        setting: setting ? `${setting}, 2025-03-31 eval` : '2025-03-31 eval',
        date: runDate,
      };
    }
    if (!/\(stealth\)/i.test(withoutDate)) {
      let dated = `${withoutDate}-${runDate}`;
      dated = dated.replace(/^ChatGPT-4o-/i, 'gpt-4o-');
      return { model: dated, setting };
    }
    return { model: name, setting };
  }
  return { model: guardModelSnapshot(name), setting };
}

const board: Leaderboard = {
  benchmark: 'devqualityeval',
  url: URL,
  feed: URL,
  terms: 'Symflower publishes this public DevQualityEval v1.0 leaderboard page with no robots.txt restrictions. Their site terms apply.',
  headline: 'Raw model score percentage out of the maximum DevQualityEval v1.0 points before static code repair or analytics.',
  aliases: {
    'Claude 3.5 Sonnet-2024-10-22': 'claude-3-5-sonnet-october-2024',
    'Gemini 2.5 Pro (2025-05) (preview)': 'gemini-2-5-pro-may-2025',
    'Gemini 2.5 Pro (2025-03) (preview)': 'gemini-2-5-pro-mar-2025',
    'DeepSeek V3 (0324) 685B': 'deepseek-v3-mar-2025',
  },
  stats: {
    withCodeRepair: { name: 'With static code repair', unit: '%', better: 'higher' },
    withCodeRepairAndAnalytics: { name: 'With static code repair and analytics', unit: '%', better: 'higher' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const marker = 'const Rb=[';
    const at = html.indexOf(marker);
    if (at < 0) throw new Error('DevQualityEval data array not found in page');
    const items = jsLiteral<DevQualityItem[]>(html, at + marker.length - 1);

    const rows: LeaderboardRow[] = [];
    for (const item of items) {
      if (!item.group || !Array.isArray(item.bars)) continue;
      const byId = new Map(item.bars.map((b) => [b.id, b.value]));
      const score = byId.get('score-percentage');
      if (typeof score !== 'number' || !Number.isFinite(score)) continue;

      const metrics: Record<string, number> = {};
      const repair = byId.get('score-code-repair-percentage');
      const analytics = byId.get('score-analytics-percentage');
      if (typeof repair === 'number' && Number.isFinite(repair)) metrics.withCodeRepair = repair;
      if (typeof analytics === 'number' && Number.isFinite(analytics)) metrics.withCodeRepairAndAnalytics = analytics;

      const parsed = parseDevQualityModel(item.group);
      rows.push({
        model: parsed.model,
        score,
        ...(parsed.setting ? { setting: parsed.setting } : {}),
        ...(parsed.date ? { date: parsed.date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
