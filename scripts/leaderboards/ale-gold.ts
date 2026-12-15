// ALE-Gold (96-task Linux CLI subset of Agents' Last Exam), read from the author's evaluation write-up.
// The domain table reports per-domain accuracy (0-1) with task counts summing to 96; the headline score is
// the exact task-weighted accuracy (%) across all 96 tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://sankalp.bearblog.dev/porting-ale-linux-cli-i-looked-at-the-data-of-a-frontier-benchmark-and-found-some-issues/';

const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Sol xhigh': { model: 'GPT-6 Sol', setting: 'xhigh' },
  'Luna xhigh': { model: 'GPT-6 Luna', setting: 'xhigh' },
  'Kimi K3': { model: 'Kimi K3' },
  'GLM 5.3 Flash': { model: 'GLM 5.3 Flash' },
};

const board: Leaderboard = {
  benchmark: 'ale-gold',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Public benchmark write-up on bearblog.dev; scores are credited to the author.',
  headline: 'Task-weighted mean accuracy (%) across the 12 domains (96 tasks total) in the evaluation table.',
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(URL)).find((tbl) => tbl[0]?.[0]?.text === 'Domain' && tbl[0]?.some((c) => c.text.includes('Sol')));
    if (!t) throw new Error('Missing ALE-Gold domain results table');
    const headers = t[0].slice(1).map((c) => c.text.trim());
    const parts: Record<string, { name: string; group: string }> = {};
    const totals = headers.map(() => ({ weighted: 0, tasks: 0, metrics: {} as Record<string, number> }));
    for (const r of t.slice(1)) {
      const label = r[0]?.text.trim();
      const tm = label?.match(/^(.*?)\s+(\d+)\s+tasks?$/i);
      if (!tm) continue;
      const domainName = tm[1].trim();
      const count = Number(tm[2]);
      const key = domainName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      parts[key] = { name: domainName, group: 'Domain' };
      headers.forEach((_, idx) => {
        const v = num(r[idx + 1]?.text);
        if (v === undefined) return;
        totals[idx].weighted += v * count;
        totals[idx].tasks += count;
        totals[idx].metrics[key] = v * 100;
      });
    }
    board.parts = parts;
    const rows: LeaderboardRow[] = [];
    headers.forEach((h, idx) => {
      if (totals[idx].tasks < 90) return;
      const mapped = MODEL_MAP[h] ?? { model: h };
      rows.push({
        model: mapped.model,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        score: (totals[idx].weighted / totals[idx].tasks) * 100,
        date: '2026-09-25',
        metrics: totals[idx].metrics,
      });
    });
    if (rows.length < 4) throw new Error(`Expected 4 ALE-Gold rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
