// AIOpsLab (arXiv:2501.06706, Microsoft Research and UIUC): live microservice cloud benchmark with
// 48 problems spanning detection, localization, root cause analysis (RCA) and mitigation.
// Table 3 reports overall accuracy, runtime, steps and total tokens across four LLM-based agents;
// Table 4 (subtables sf1 to sf4) reports per-task accuracy.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2501.06706';

function pct(raw: string): number {
  const m = raw.replace(/\\downarrow|\\uparrow/g, '').trim().match(/^(\d+(?:\.\d+)?)%$/);
  if (!m) throw new Error(`AIOpsLab unexpected percentage: ${raw}`);
  return Number(m[1]);
}

function getFigTable(html: string, id: string): string[][] {
  const parts = html.split(`id="${id}"`);
  if (parts.length < 2) throw new Error(`AIOpsLab figure ${id} not found`);
  const chunk = parts[1].split('</figure>')[0];
  const ts = paperTables(chunk);
  if (!ts.length) throw new Error(`AIOpsLab table missing in ${id}`);
  return grid(ts[0]);
}

const AGENTS = ['GPT-4-w-Shell', 'GPT-3.5-w-Shell', 'ReAct', 'Flash'] as const;

const board: Leaderboard = {
  benchmark: 'aiopslab',
  url: `${FEED}#S3.T3`,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    detection: { name: 'Detection', unit: '%', better: 'higher', group: 'Task' },
    localization: { name: 'Localization (Acc@3)', unit: '%', better: 'higher', group: 'Task' },
    rca: { name: 'Root cause analysis', unit: '%', better: 'higher', group: 'Task' },
    mitigation: { name: 'Mitigation', unit: '%', better: 'higher', group: 'Task' },
  },
  stats: {
    localizationAcc1: { name: 'Localization Acc@1', unit: '%', better: 'higher' },
    latency: { name: 'Average runtime', unit: 'seconds', better: 'lower' },
    steps: { name: 'Average steps', unit: 'count', better: 'lower' },
    totalTokens: { name: 'Average tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const t3 = getFigTable(html, 'S3.T3');
    if (t3.length !== 5 || t3[0].join('|') !== 'Agent|LoC|Time (s)|# Steps|Tokens|Acc.') {
      throw new Error(`AIOpsLab Table 3 header changed: ${t3[0]?.join('|')}`);
    }
    const tDet = getFigTable(html, 'S3.F5.sf1');
    const tLoc = getFigTable(html, 'S3.F5.sf2');
    const tRca = getFigTable(html, 'S3.F5.sf3');
    const tMit = getFigTable(html, 'S3.F5.sf4');

    const findRow = (g: string[][], name: string, label: string) => {
      const r = g.find((x) => x[0]?.trim() === name);
      if (!r) throw new Error(`AIOpsLab ${label} missing ${name}`);
      return r;
    };

    const rows: LeaderboardRow[] = AGENTS.map((agent) => {
      const r = findRow(t3, agent, 'Table 3');
      const latency = numberCell(r[2]);
      const steps = numberCell(r[3]);
      const totalTokens = Number(r[4].replace(/,/g, '').trim());
      const score = pct(r[5]);
      if (!Number.isFinite(totalTokens)) throw new Error(`AIOpsLab bad token count for ${agent}: ${r[4]}`);
      const det = pct(findRow(tDet, agent, 'Detection')[1]);
      const locRow = findRow(tLoc, agent, 'Localization');
      const localization = pct(locRow[1]);
      const localizationAcc1 = pct(locRow[2]);
      const rca = pct(findRow(tRca, agent, 'RCA')[1]);
      const mitigation = pct(findRow(tMit, agent, 'Mitigation')[1]);
      return {
        model: agent,
        score,
        metrics: { detection: det, localization, localizationAcc1, rca, mitigation, latency, steps, totalTokens },
      };
    });
    return checked(rows, 4);
  },
};

export default board;
