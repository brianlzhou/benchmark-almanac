import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.acl-long.1179.pdf';

const board: Leaderboard = {
  benchmark: 'instructpart',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.18291',
  feed: FEED,
  terms: 'Table 2 from the InstructPart ACL 2025 paper (2025.acl-long.1179, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean gIoU across the four ORPS and TRPS tasks in Table 2 (Object-Part, Object-Part-Affordance, Human-Annotated, and GPT-4-Rewritten), with per-task gIoU in parts and cIoU and P50 scores in stats.',
  parts: {
    orpsOpGiou: { name: 'ORPS Object-Part gIoU', group: 'ORPS', unit: 'score' },
    orpsOpaGiou: { name: 'ORPS Object-Part-Affordance gIoU', group: 'ORPS', unit: 'score' },
    trpsHumanGiou: { name: 'TRPS Human-Annotated gIoU', group: 'TRPS', unit: 'score' },
    trpsGpt4Giou: { name: 'TRPS GPT-4-Rewritten gIoU', group: 'TRPS', unit: 'score' },
  },
  stats: {
    orpsOpCiou: { name: 'ORPS Object-Part cIoU', unit: 'score', better: 'higher' },
    orpsOpaCiou: { name: 'ORPS Object-Part-Affordance cIoU', unit: 'score', better: 'higher' },
    trpsHumanCiou: { name: 'TRPS Human-Annotated cIoU', unit: 'score', better: 'higher' },
    trpsGpt4Ciou: { name: 'TRPS GPT-4-Rewritten cIoU', unit: 'score', better: 'higher' },
    trpsHumanP50: { name: 'TRPS Human-Annotated P50', unit: 'score', better: 'higher' },
    trpsGpt4P50: { name: 'TRPS GPT-4-Rewritten P50', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Oracle Referring Part Segmentation\s+Task Reasoning Part Segmentation/,
      /Table 2:\s*Results on ORPS/i,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:OVS|RES|RS)\s+)?([A-Za-z][A-Za-z0-9\-]+)\s+((?:\d+\.\d+\s+){15}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      if (isRefRow(rawName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 16) continue;
      const [g1, c1, , , g2, c2, , , g3, c3, , p3, g4, c4, , p4] = nums;
      const meanGiou = round((g1 + g2 + g3 + g4) / 4, 2);
      rows.push({
        model: guardSnapshot(rawName),
        score: meanGiou,
        metrics: {
          orpsOpGiou: g1,
          orpsOpaGiou: g2,
          trpsHumanGiou: g3,
          trpsGpt4Giou: g4,
          orpsOpCiou: c1,
          orpsOpaCiou: c2,
          trpsHumanCiou: c3,
          trpsGpt4Ciou: c4,
          trpsHumanP50: p3,
          trpsGpt4P50: p4,
        },
      });
    }
    if (rows.length !== 10) throw new Error(`instructpart: expected 10 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
