// Cyber Defense Benchmark (Simbian).
// Parses the public HTML results and tactic-by-model tables on simbian.ai (robots.txt allows /, disallows /api/).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const URL = 'https://simbian.ai/research/cyber-defense-benchmark';

const toKey = (tactic: string) =>
  tactic
    .replace(/^\d+\s*\/\s*\d+\s*/, '')
    .trim()
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, c: string) => c.toUpperCase())
    .replace(/^./, (c) => c.toLowerCase());

const board: Leaderboard = {
  benchmark: 'cyber-defense-benchmark',
  url: URL,
  feed: `${URL} (public HTML tables)`,
  terms: 'Public research benchmark page published by Simbian; robots.txt allows / and disallows /api/.',
  aliases: {
    'DeepSeek 4 Pro 0813': 'deepseek-v4-pro-0813',
    'DeepSeek 4 Flash 0731': 'deepseek-v4-flash-0731',
    'Minimax 3': 'minimax-m3',
  },
  stats: {
    flagPct: { name: 'Flag rate', unit: '%', better: 'higher', note: 'Mean share of investigation flags recovered.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const all = tables(html);
    const main = all.find(
      (t) => t[0]?.some((c) => c.text === 'Model') && t[0]?.some((c) => /Coverage Score/i.test(c.text)),
    );
    if (!main) throw new Error('Cyber Defense Benchmark main table not found');
    const tacticTable = all.find(
      (t) => t[0]?.[0]?.text === 'Tactic' && t[0].length > 10,
    );
    const tacticByModel = new Map<string, Record<string, number>>();
    const parts: Record<string, { name: string; group: string; unit: '%' }> = {};
    if (tacticTable) {
      const modelCols = tacticTable[0].slice(1).map((c) => c.text.trim());
      for (const r of tacticTable.slice(1)) {
        const rawTactic = r[0]?.text.trim();
        if (!rawTactic) continue;
        const label = rawTactic.replace(/^\d+\s*\/\s*\d+\s*/, '').trim();
        const k = toKey(rawTactic);
        if (!k || !label) continue;
        parts[k] = { name: label, group: 'MITRE ATT&CK tactic', unit: '%' };
        for (let i = 0; i < modelCols.length; i++) {
          const val = num(r[i + 1]?.text);
          if (val === undefined) continue;
          const rec = tacticByModel.get(modelCols[i]) ?? {};
          rec[k] = val;
          tacticByModel.set(modelCols[i], rec);
        }
      }
      if (Object.keys(parts).length) board.parts = parts;
    }
    const head = main[0].map((c) => c.text);
    const iModel = head.findIndex((h) => h === 'Model');
    const iScore = head.findIndex((h) => /Coverage Score/i.test(h));
    const iFlag = head.findIndex((h) => /Flag/i.test(h));
    const iCost = head.findIndex((h) => /Cost/i.test(h));
    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(1)) {
      const rawModel = r[iModel]?.text.trim();
      const score = num(r[iScore]?.text);
      if (!rawModel || score === undefined) continue;
      const flagPct = iFlag >= 0 ? num(r[iFlag]?.text) : undefined;
      const cost = iCost >= 0 ? num(r[iCost]?.text) : undefined;
      const metrics: Record<string, number> = { ...(tacticByModel.get(rawModel) ?? {}) };
      if (flagPct !== undefined) metrics.flagPct = flagPct;
      const refusal = r[0]?.text.trim() === '-';
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score,
        ...(refusal ? { setting: 'refusal' } : {}),
        ...(cost !== undefined && cost > 0 ? { cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`Cyber Defense Benchmark has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
