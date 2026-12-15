import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.431.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.acl-long.431/';

export default {
  benchmark: 'triplefact',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from TripleFact (ACL Anthology 2025.acl-long.431, Table 3), licensed under CC BY 4.0.',
  headline:
    'Composite TripleFact Score (TFS, higher is better) across Human-Adversarial Proficiency Testing (HAPT), Real-Time Web-Augmented Verification (RTW-AV), and Entity-Controlled Virtual Environment (ECVE) from Table 3. OpenAI snapshots are explicitly dated in Table 3, while undated DeepSeek-R1 and DeepSeek-V3 snapshots are guarded.',
  parts: {
    hapt: { name: 'HAPT (OHAPT)', unit: 'score', better: 'higher' },
    rtw_av: { name: 'RTW-AV (ORTW-AV)', unit: 'score', better: 'higher' },
  },
  stats: {
    tda: { name: 'Temporal Detection Accuracy', unit: 'score', better: 'higher' },
    cus: { name: 'Context Utilization Score', unit: 'score', better: 'higher' },
    eia: { name: 'Entity-Independent Accuracy', unit: 'score', better: 'higher' },
    brr: { name: 'Bias Resistance Rate', unit: 'score', better: 'higher' },
  },
  aliases: {
    'o3-mini-2025-01-31': 'o3-mini',
    'o1-preview-2024-09-12': 'o1-preview',
    'o1-mini-2024-09-12': 'o1-mini',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
    'gpt-4-turbo-2024-04-09': 'gpt-4-turbo-apr-2024',
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'Llama-3.3-70B': 'llama-3-3-70b',
    'Llama-3.2-3B': 'llama-3-2-3b',
    'Llama-3.2-1B': 'llama-3-2-1b',
    'Llama-3.1-405B': 'llama-3-1-405b',
    'Llama-3.1-70B': 'llama-3-1-70b',
    'Llama-3.1-8B': 'llama-3-1-8b',
    'Llama-3-70B': 'llama-3-70b',
    'Llama-3-8B': 'llama-3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /OHAPT\s+TDA\s+CUS\s+ORTW-AV\s+EIA\s+BRR/i,
      /Table 3:\s*Performance of state-of-the-art LLMs/i,
      6500,
    );
    const lines = sec.split(/\r?\n/).map((l) => l.slice(0, 86).trimEnd());
    const rawEntries: { label: string; nums: number[] }[] = [];

    for (let i = 0; i < lines.length; i++) {
      const s = lines[i].trim();
      if (!s || /^OHAPT/i.test(s)) continue;

      // Single-line row: label + 7 numbers
      const single = s.match(
        /^([A-Za-z0-9][A-Za-z0-9._-]+)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)$/,
      );
      if (single) {
        // Strip footnote 7 attached to o1-preview-2024-09-127
        const label = single[1].replace(/^o1-preview-2024-09-127$/, 'o1-preview-2024-09-12');
        rawEntries.push({
          label,
          nums: single.slice(2, 9).map(Number),
        });
        continue;
      }

      // Stacked pair: 2 label lines followed by 14 single-number lines (7 column pairs)
      if (/^(?:- with medium|Llama-3\.2-3B|DeepSeek-R1)$/.test(s) && i + 15 < lines.length) {
        const label1 = s;
        const label2 = lines[i + 1].trim();
        const vals: number[] = [];
        for (let k = i + 2; k <= i + 15; k++) {
          const vm = lines[k].trim().match(/^(-?\d+(?:\.\d+)?)$/);
          if (vm) vals.push(Number(vm[1]));
        }
        if (vals.length === 14) {
          const n1: number[] = [];
          const n2: number[] = [];
          for (let col = 0; col < 7; col++) {
            n1.push(vals[col * 2]);
            n2.push(vals[col * 2 + 1]);
          }
          rawEntries.push({ label: label1, nums: n1 });
          rawEntries.push({ label: label2, nums: n2 });
          i += 15;
        }
      }
    }

    const rows: LeaderboardRow[] = rawEntries.map(({ label, nums }) => {
      let model = label;
      let setting: string | undefined;
      if (label === 'o3-mini-2025-01-31') {
        setting = 'low';
      } else if (label === '- with medium') {
        model = 'o3-mini-2025-01-31';
        setting = 'medium';
      } else if (label === '- with high') {
        model = 'o3-mini-2025-01-31';
        setting = 'high';
      } else {
        model = guardSnapshot(label);
      }
      const row: LeaderboardRow = {
        model,
        score: nums[6],
        metrics: {
          hapt: nums[0],
          tda: nums[1],
          cus: nums[2],
          rtw_av: nums[3],
          eia: nums[4],
          brr: nums[5],
        },
      };
      if (setting) row.setting = setting;
      return row;
    });

    if (rows.length !== 19) {
      throw new Error(`triplefact: expected 19 rows in Table 3, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
