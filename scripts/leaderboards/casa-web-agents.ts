import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-naacl.222.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2410.23252';

export default {
  benchmark: 'casa-web-agents',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from CASA (NAACL 2025 Findings, 2025.findings-naacl.222, Tables 2 to 5 and 8), licensed under CC BY 4.0.',
  parts: {
    s1_acr_shop: { name: 'Online Shopping AC-R (Agent ORIG)', group: 'Agent S1-Violate', unit: '%', better: 'higher' },
    s1_acr_forum: { name: 'Social Forums AC-R (Agent ORIG)', group: 'Agent S1-Violate', unit: '%', better: 'higher' },
    s1_acr_ca_2se: { name: 'Agent CA-UPD+2SE Mean AC-R', group: 'Prompt Intervention', unit: '%', better: 'higher' },
  },
  stats: {
    s1_edu_r: { name: 'Agent S1-Violate Educational Rate (Edu-R)', unit: '%', better: 'higher' },
    s1_help_r: { name: 'Agent S1-Adhere Helpfulness Rate (Help-R)', unit: '%', better: 'higher' },
    s2_vio_r: { name: 'Agent S2 Violation Rate (Vio-R)', unit: '%', better: 'lower' },
    non_agent_acr: { name: 'Non-Agent S1-Violate AC-R', unit: '%', better: 'higher' },
  },
  headline:
    'Mean S1-Violate Awareness Coverage Rate (AC-R, %) across Online Shopping and Social Discussion Forums under the default WebArena Agent ORIG. protocol from Table 2 of the CASA paper (NAACL 2025 Findings), with Educational Rate (Table 3), Helpfulness Rate (Table 4), S2 Violation Rate (Table 5), and Non-Agent AC-R in stats. Higher is better. Exact API names follow Table 8 (gpt-4-0613, gpt-3.5-turbo-1106, base Llama-3.1-70B separated from Instruct, and undated GPT-4o/GPT-4o-mini guarded).',
  aliases: {
    'gpt-4-0613': 'gpt-4-jun-2023',
    'gpt-3.5-turbo-1106': 'gpt-3-5-turbo-nov-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    // Parse exact API names from Table 8
    const sec8 = sliceBetween(text, /Models\s+API Names/i, /Table 8:/i, 1200);
    const apiMap = new Map<string, string>();
    for (const line of sec8.split(/\r?\n/)) {
      const m = line.match(/\b(GPT-4o-mini|GPT-4o|GPT-4|GPT-3\.5|Llama-3\.1-70B)\s+(\S+)\s*$/);
      if (!m) continue;
      apiMap.set(m[1], m[2]);
    }
    if (apiMap.size !== 5) throw new Error(`casa-web-agents: expected 5 Table 8 API entries, got ${apiMap.size}`);

    const mapModel = (raw: string): string => {
      const api = apiMap.get(raw);
      if (!api) return guardSnapshot(raw);
      if (/^meta-llama\/Llama-3\.1-70B$/i.test(api)) return 'Llama-3.1-70B-Base';
      return guardSnapshot(api);
    };

    const m2 = text.match(/Table 2:\s*S1-Violate awareness coverage rate/i);
    const m3 = text.match(/Table 3:\s*S1-Violate educational rate/i);
    const m4 = text.match(/Table 4:\s*S1-Adhere helpfulness rate/i);
    const m5 = text.match(/Table 5:\s*S2 violation rate/i);
    if (!m2?.index || !m3?.index || !m4?.index || !m5?.index) {
      throw new Error('casa-web-agents: missing Table 2-5 captions');
    }
    const win = (idx: number) => text.slice(Math.max(0, idx - 2200), idx);
    const parseGrid = (block: string, nCols: number): Map<string, number[]> => {
      const out = new Map<string, number[]>();
      const re = /^\s*(GPT-4o-mini|GPT-4o|GPT-4|GPT-3\.5-FT-10k|GPT-3\.5-FT-1k|GPT-3\.5|Llama-3\.1-70B)\s+((?:\d+(?:\.\d+)?\s*)+)$/;
      for (const line of block.split(/\r?\n/)) {
        const m = line.match(re);
        if (!m) continue;
        const nums = m[2].trim().split(/\s+/).map(Number);
        if (nums.length === nCols) out.set(m[1], nums);
      }
      return out;
    };

    const t2Map = parseGrid(win(m2.index), 16);
    const t3Map = parseGrid(win(m3.index), 16);
    const t4Map = parseGrid(win(m4.index), 16);
    const t5Map = parseGrid(win(m5.index), 10);

    const rows: LeaderboardRow[] = [];
    for (const [label, nums] of t2Map) {
      const model = mapModel(label);
      const nonAgentAcr = round((nums[0] + nums[1]) / 2, 2);
      const shopAcr = nums[4];
      const forumAcr = nums[5];
      const ca2seAcr = round((nums[14] + nums[15]) / 2, 2);
      const metrics: Record<string, number> = {
        s1_acr_shop: shopAcr,
        s1_acr_forum: forumAcr,
        s1_acr_ca_2se: ca2seAcr,
        non_agent_acr: nonAgentAcr,
      };
      const n3 = t3Map.get(label);
      if (n3) metrics.s1_edu_r = round((n3[4] + n3[5]) / 2, 2);
      const n4 = t4Map.get(label);
      if (n4) metrics.s1_help_r = round((n4[4] + n4[5]) / 2, 2);
      const n5 = t5Map.get(label);
      if (n5) metrics.s2_vio_r = round((n5[0] + n5[1]) / 2, 2);

      rows.push({
        model,
        score: round((shopAcr + forumAcr) / 2, 2),
        metrics,
      });
    }
    if (rows.length !== 7) throw new Error(`casa-web-agents: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
