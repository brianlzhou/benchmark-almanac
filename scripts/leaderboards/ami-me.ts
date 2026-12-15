import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.229.pdf';

const board: Leaderboard = {
  benchmark: 'ami-me',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.229/',
  feed: FEED,
  terms: 'Table 1 from the AMI-ME ACL 2026 paper (2026.acl-long.229, ACL Anthology, CC BY 4.0).',
  headline: 'All Meetings segment-level Spearman rank correlation with human effectiveness annotations using ground-truth inputs from Table 1, with Kendall rank correlation in stats.',
  aliases: {
    // Appendix D cites DeepSeek-AI et al. (2025) for DeepSeek-R1-70B (DeepSeek-R1-Distill-Llama-70B).
    'DeepSeek-R1-70B': 'deepseek-r1-distill-llama-70b',
  },
  parts: {
    scenarioSpearman: { name: 'Scenario Meetings', group: 'Meeting Type' },
    nonScenarioSpearman: { name: 'Non-Scenario Meetings', group: 'Meeting Type' },
  },
  stats: {
    kendall: { name: 'All Meetings Kendall tau', unit: 'score', better: 'higher' },
    scenarioKendall: { name: 'Scenario Meetings Kendall tau', unit: 'score', better: 'higher' },
    nonScenarioKendall: { name: 'Non-Scenario Meetings Kendall tau', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Scenario Meetings\s+Non-Scenario Meetings\s+All Meetings/, /Table 1:\s*Meta-evaluation of effectiveness scoring/i, 4000);
    const rawLines = sec.split(/\r?\n/);
    const joined: string[] = [];
    for (const line of rawLines) {
      if (!line.trim() || /Scenario Meetings|Spearman|Model\s+Spearman/.test(line)) continue;
      if (/^[A-Za-z]/.test(line.trim())) {
        joined.push(line.trim());
      } else if (joined.length && /\d\.\d{4}/.test(line)) {
        joined[joined.length - 1] += ' ' + line.trim();
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const line of joined) {
      const nums = [...line.matchAll(/\b0\.\d{4}\b/g)].map((m) => Number(m[0]));
      if (nums.length !== 6) continue;
      const rawLabel = line.slice(0, line.search(/\b0\.\d{4}\b/)).trim();
      let setting: string | undefined;
      let modelRaw = rawLabel;
      const modeM = rawLabel.match(/^(.+?)\s*\((reasoning|non-reasoning)\)$/i);
      if (modeM) {
        modelRaw = modeM[1].trim();
        setting = modeM[2].toLowerCase();
      }
      const [scenS, scenK, nonScenS, nonScenK, allS, allK] = nums;
      rows.push({
        model: guardSnapshot(modelRaw),
        setting,
        score: round(allS, 4),
        metrics: {
          scenarioSpearman: round(scenS, 4),
          nonScenarioSpearman: round(nonScenS, 4),
          kendall: round(allK, 4),
          scenarioKendall: round(scenK, 4),
          nonScenarioKendall: round(nonScenK, 4),
        },
      });
    }
    if (rows.length !== 6) throw new Error(`ami-me: expected 6 rows from Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
