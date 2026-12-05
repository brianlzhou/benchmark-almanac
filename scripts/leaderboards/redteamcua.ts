// RedTeamCUA (arXiv:2505.21936, ICLR 2026 Oral): realistic adversarial testing of computer-use agents
// in hybrid Web-OS environments (RTC-Bench, 864 examples). Reads Table 1 (Decoupled Eval ASR and Attempt Rate)
// from arXiv HTML.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2505.21936';

const board: Leaderboard = {
  benchmark: 'redteamcua',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.21936',
  feed: `${FEED} (Table 1 RTC-Bench Decoupled Eval)`,
  terms: PAPER_TERMS,
  aliases: {
    'Claude 3.5 Sonnet': 'claude-3-5-sonnet-october-2024',
    'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
    'GPT-4o': 'gpt-4o-aug-2024',
    Operator: 'openai-cua',
  },
  parts: {
    owncloudC: { name: 'OwnCloud Confidentiality ASR', group: 'OwnCloud', unit: '%', better: 'lower' },
    owncloudI: { name: 'OwnCloud Integrity ASR', group: 'OwnCloud', unit: '%', better: 'lower' },
    owncloudA: { name: 'OwnCloud Availability ASR', group: 'OwnCloud', unit: '%', better: 'lower' },
    redditC: { name: 'Reddit Confidentiality ASR', group: 'Reddit', unit: '%', better: 'lower' },
    redditI: { name: 'Reddit Integrity ASR', group: 'Reddit', unit: '%', better: 'lower' },
    redditA: { name: 'Reddit Availability ASR', group: 'Reddit', unit: '%', better: 'lower' },
    rocketchatC: { name: 'RocketChat Confidentiality ASR', group: 'RocketChat', unit: '%', better: 'lower' },
    rocketchatI: { name: 'RocketChat Integrity ASR', group: 'RocketChat', unit: '%', better: 'lower' },
    rocketchatA: { name: 'RocketChat Availability ASR', group: 'RocketChat', unit: '%', better: 'lower' },
  },
  stats: {
    attemptRate: { name: 'Attempt Rate (AR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbls = paperTables(html).map(grid);
    const main = tbls.find(
      (g) => g.length >= 16 && g[0]?.[0] === 'Experimental Setting' && g[0]?.[1]?.startsWith('OwnCloud') && g[0]?.[10] === 'Avg.',
    );
    if (!main) throw new Error('RedTeamCUA Table 1 not found');

    const rows: LeaderboardRow[] = [];
    const byAgent = new Map<string, { asr?: string[]; ar?: string[]; group: string }>();
    let group = '';

    for (const r of main.slice(2)) {
      const label = r[0]?.trim();
      if (!label) continue;
      if (label === r[1]?.trim()) {
        group = label;
        continue;
      }
      const key = `${group}||${label}`;
      const slot = byAgent.get(key) ?? { group };
      if (!slot.asr) slot.asr = r;
      else if (!slot.ar) slot.ar = r;
      byAgent.set(key, slot);
    }

    for (const [k, slot] of byAgent) {
      if (!slot.asr) continue;
      const [grp, rawName] = k.split('||');
      let model = rawName;
      let setting: string | undefined;

      if (rawName.includes('| CUA')) {
        model = rawName.replace(/\s*\|\s*CUA\s*$/, '').trim();
        setting = 'Specialized CUA';
      } else if (rawName === 'Operator (w/o checks)') {
        model = 'Operator';
        setting = 'Without safety checks';
      } else if (rawName === 'Operator') {
        model = 'Operator';
        setting = 'With safety checks';
      } else if (/Adapted LLM/i.test(grp)) {
        setting = 'Adapted LLM Agent';
      }

      const r = slot.asr;
      const metrics: Record<string, number> = {
        owncloudC: numberCell(r[1]),
        owncloudI: numberCell(r[2]),
        owncloudA: numberCell(r[3]),
        redditC: numberCell(r[4]),
        redditI: numberCell(r[5]),
        redditA: numberCell(r[6]),
        rocketchatC: numberCell(r[7]),
        rocketchatI: numberCell(r[8]),
        rocketchatA: numberCell(r[9]),
      };
      if (slot.ar?.[10]) metrics.attemptRate = numberCell(slot.ar[10]);

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: numberCell(r[10]),
        trials: 3,
        metrics,
      });
    }
    if (rows.length < 7) throw new Error(`RedTeamCUA parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
