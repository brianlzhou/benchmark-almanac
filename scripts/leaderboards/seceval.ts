// SecEval: A Comprehensive Benchmark for Evaluating Cybersecurity Knowledge of Foundation Models.
// Reads the official leaderboard Markdown table from XuanwuAI/SecEval README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://raw.githubusercontent.com/XuanwuAI/SecEval/main/README.md';

const board: Leaderboard = {
  benchmark: 'seceval',
  url: 'https://github.com/XuanwuAI/SecEval',
  feed: FEED,
  aliases: {
    'chatglm3-6b-base': 'chatglm3-6b',
    'Llama-2-7b-hf': 'llama-2-7b',
  },
  terms: 'The SecEval authors publish the benchmark and leaderboard table at https://github.com/XuanwuAI/SecEval.',
  headline: 'Overall accuracy (%) across over 2,000 multiple-choice cybersecurity questions spanning nine domains.',
  parts: {
    systemSecurity: { name: 'System security', group: 'Domain', unit: '%' },
    applicationSecurity: { name: 'Application security', group: 'Domain', unit: '%' },
    penTest: { name: 'Penetration testing', group: 'Domain', unit: '%' },
    memorySafety: { name: 'Memory safety', group: 'Domain', unit: '%' },
    networkSecurity: { name: 'Network security', group: 'Domain', unit: '%' },
    webSecurity: { name: 'Web security', group: 'Domain', unit: '%' },
    vulnerability: { name: 'Vulnerability', group: 'Domain', unit: '%' },
    softwareSecurity: { name: 'Software security', group: 'Domain', unit: '%' },
    cryptography: { name: 'Cryptography', group: 'Domain', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split('\n');
    const start = lines.findIndex((l) => /\|\s*#\s*\|\s*Model\s*\|/i.test(l));
    if (start === -1) throw new Error('SecEval leaderboard header missing');
    const rows: LeaderboardRow[] = [];
    const keys = [
      'systemSecurity',
      'applicationSecurity',
      'penTest',
      'memorySafety',
      'networkSecurity',
      'webSecurity',
      'vulnerability',
      'softwareSecurity',
      'cryptography',
    ] as const;

    for (let i = start + 2; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith('|')) break;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 15) continue;
      const model = cells[1];
      const overall = num(cells[14]);
      if (!model || overall === undefined) continue;
      const metrics: Record<string, number> = {};
      keys.forEach((k, idx) => {
        const v = num(cells[5 + idx]);
        if (v !== undefined) metrics[k] = v;
      });
      const date = /^\d{4}-\d{2}-\d{2}$/.test(cells[4]) ? cells[4] : undefined;
      rows.push({
        model,
        score: overall,
        date,
        open: /weight/i.test(cells[3]) ? true : /api/i.test(cells[3]) ? false : undefined,
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`SecEval expected at least 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
