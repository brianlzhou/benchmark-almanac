import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'mmscicode',
  static: 'paper',
  harnesses: 'system',
  url: 'https://aclanthology.org/2026.acl-long.1566/',
  feed: 'https://aclanthology.org/2026.acl-long.1566.pdf',
  terms: 'Table 3 from the MMSciCode paper in ACL 2026 (CC BY 4.0).',
  headline: 'Overall accuracy across scientific disciplines and programming languages using CoT prompts.',
  stats: {
    python: { name: 'Python Accuracy', unit: '%' },
    cpp: { name: 'C/C++ Accuracy', unit: '%' },
    rLang: { name: 'R Accuracy', unit: '%' },
    disciplineAvg: { name: 'Discipline Average', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Phys\.\s+Earth\s+Bio\.\s+Health\s+SocSci\s+CS/, /Table 3:/, 12000);
    const parsed = parsePdfRows(sec, { minNums: 12, maxNums: 12 });
    return parsed.map((r) => {
      let model = r.label;
      let harness: string | undefined;
      const agentM = model.match(/^Claude Code \((.+)\)$/i);
      if (agentM) {
        harness = 'Claude Code';
        model = 'Claude ' + agentM[1].trim();
      }
      return {
        model: guardSnapshot(model),
        ...(harness ? { harness } : {}),
        score: r.nums[11],
        metrics: {
          python: r.nums[7],
          cpp: r.nums[8],
          rLang: r.nums[9],
          disciplineAvg: r.nums[6],
        },
      };
    });
  },
};

export default board;
