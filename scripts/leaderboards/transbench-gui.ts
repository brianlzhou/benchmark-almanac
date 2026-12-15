import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-acl.645.pdf';

// Section 4.1 explicitly states CogAgent uses the updated GLM-4V backbone (CogAgent-9B, not CogAgent-18B),
// while OS-Atlas, UGround, and Qwen2.5VL do not specify parameter size.
const MODEL_MAP: Record<string, string> = {
  Cogagent: 'CogAgent-9B',
  Qwen2_5VL: 'Qwen2.5-VL (size unspecified)',
  'Qwen2.5VL': 'Qwen2.5-VL (size unspecified)',
};

const board: Leaderboard = {
  benchmark: 'transbench-gui',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.17629',
  feed: FEED,
  terms: 'Table 4 from the TransBench ACL 2025 Findings paper (2025.findings-acl.645, ACL Anthology, CC BY 4.0).',
  headline: 'General GUI element grounding accuracy (%) across Android, iOS, and Web from Table 4, with platform and version accuracies in parts and normalized click distance errors in stats.',
  parts: {
    androidOverall: { name: 'Android Overall', group: 'Platform', unit: '%' },
    androidOld: { name: 'Android Old Version', group: 'Version', unit: '%' },
    androidNew: { name: 'Android New Version', group: 'Version', unit: '%' },
    ios: { name: 'iOS', group: 'Platform', unit: '%' },
    web: { name: 'Web', group: 'Platform', unit: '%' },
  },
  stats: {
    generalDist: { name: 'General Normalized Distance Error', unit: 'score', better: 'lower' },
    androidDist: { name: 'Android Normalized Distance Error', unit: 'score', better: 'lower' },
    iosDist: { name: 'iOS Normalized Distance Error', unit: 'score', better: 'lower' },
    webDist: { name: 'Web Normalized Distance Error', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /General\s+iOS\s+Web/,
      /Table 4:\s*Accuracy rate/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+((?:\d+\.\d+\s+){11}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      if (isRefRow(rawName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 12) continue;
      const [genAcc, genDis, andAcc, andDis, oldAcc, , newAcc, , iosAcc, iosDis, webAcc, webDis] = nums;
      const mapped = MODEL_MAP[rawName] ?? rawName;
      rows.push({
        model: guardSnapshot(mapped),
        score: genAcc,
        metrics: {
          androidOverall: andAcc,
          androidOld: oldAcc,
          androidNew: newAcc,
          ios: iosAcc,
          web: webAcc,
          generalDist: genDis,
          androidDist: andDis,
          iosDist: iosDis,
          webDist: webDis,
        },
      });
    }
    if (rows.length !== 6) throw new Error(`transbench-gui: expected 6 rows from Table 4, got ${rows.length}`);
    return rows;
  },
};

export default board;
