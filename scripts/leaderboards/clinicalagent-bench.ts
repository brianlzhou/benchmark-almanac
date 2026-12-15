// ClinicalAgent Bench tests clinical reasoning, multimodal interpretation, and tool use across five abilities.
// Reads the LeaderBoard table from the official BlueZeros/ReflecTool README, using Total (%) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/BlueZeros/ReflecTool/main/README.md';

const board: Leaderboard = {
  benchmark: 'clinicalagent-bench',
  url: 'https://github.com/BlueZeros/ReflecTool#-leaderboard',
  feed: FEED,
  static: 'paper',
  harnesses: 'system',
  terms: 'Public leaderboard table published by the authors in the BlueZeros/ReflecTool repository on GitHub.',
  parts: {
    knowledgeReasoning: 'Knowledge and Reasoning',
    multimodal: 'Multimodal',
    drugDiscovery: 'Drug Discovery',
    clinicalTrial: 'Clinical Trial',
    biomedicalData: 'Biomedical Data',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.[0] === 'Methods' && t[0]?.[2] === 'Total');
    if (!table) throw new Error('ClinicalAgent Bench leaderboard table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const method = r[0]?.replace(/\\?\*/g, '').trim();
      const kind = r[1]?.trim() ?? '';
      const score = num(r[2]);
      if (!method || score === undefined) continue;
      let model = method;
      let harness: string | undefined;
      const agentMatch = kind.match(/^(.+?)\s+Agent$/i);
      if (agentMatch) {
        model = agentMatch[1].trim();
        harness = method;
      }
      const metrics: Record<string, number> = {};
      const kr = num(r[7]); if (kr !== undefined) metrics.knowledgeReasoning = kr;
      const mm = num(r[11]); if (mm !== undefined) metrics.multimodal = mm;
      const dd = num(r[16]); if (dd !== undefined) metrics.drugDiscovery = dd;
      const ct = num(r[20]); if (ct !== undefined) metrics.clinicalTrial = ct;
      const bd = num(r[24]); if (bd !== undefined) metrics.biomedicalData = bd;
      rows.push({
        model,
        ...(harness ? { harness } : {}),
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 20);
  },
};

export default board;
