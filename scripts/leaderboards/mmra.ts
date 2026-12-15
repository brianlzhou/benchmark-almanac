import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-eacl.287.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2407.17379';

export default {
  benchmark: 'mmra',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MMRA (EACL 2026 Findings, Table 1), licensed under CC BY 4.0.',
  parts: {
    rp: { name: 'Related Parts (RP)', group: 'Entity Level', unit: '%', better: 'higher' },
    us: { name: 'Usage (US)', group: 'Entity Level', unit: '%', better: 'higher' },
    ms: { name: 'Made of / Style (MS)', group: 'Entity Level', unit: '%', better: 'higher' },
    sm: { name: 'Similar Meaning (SM)', group: 'Entity Level', unit: '%', better: 'higher' },
    as_: { name: 'At Location / State (AS)', group: 'Entity Level', unit: '%', better: 'higher' },
    nse: { name: 'Non-Spatial Event (NSE)', group: 'Entity Level', unit: '%', better: 'higher' },
    env: { name: 'Environment (Env)', group: 'Image Level', unit: '%', better: 'higher' },
    loc: { name: 'Location (LO)', group: 'Image Level', unit: '%', better: 'higher' },
    sime: { name: 'Similar Event (SimE)', group: 'Image Level', unit: '%', better: 'higher' },
    sube: { name: 'Sub-Event (SubE)', group: 'Image Level', unit: '%', better: 'higher' },
    oa: { name: 'Overall Association (OA)', group: 'Image Level', unit: '%', better: 'higher' },
  },
  headline:
    'Overall multi-image relational association accuracy (%) under the canonical Image+Question (IQ) multimodal setting in Table 1 of the MMRA paper (EACL 2026 Findings), with all 11 entity-level and image-level subtasks in parts. Higher is better. Question-Only (QO) text-only ablation rows are excluded. Undated GPT-4o, GPT-4V, Gemini-Pro, and Gemini-Flash checkpoints are guarded.',
  aliases: {
    Idefics2: 'idefics2-8b',
    Phi3v: 'phi-3-vision-128k-instruct',
    'Qwen-VL-Chat': 'qwen-vl-chat',
    'InternVL2-26B': 'internvl2-26b',
    'InternVL2-2B': 'internvl2-2b',
    'InternVL2-1B': 'internvl2-1b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Entity Level\s+Image Level/i, /LLaMA-3-8B-Instruct/i, 4000);
    const mapName = (raw: string): string => {
      if (/^GPT4o$/i.test(raw)) return 'GPT-4o (snapshot unspecified)';
      if (/^GPT4v$/i.test(raw)) return 'GPT-4V (snapshot unspecified)';
      if (/^Gemini-Pro$/i.test(raw)) return 'Gemini Pro (snapshot unspecified)';
      if (/^Gemini-Flash$/i.test(raw)) return 'Gemini Flash (snapshot unspecified)';
      return guardSnapshot(raw);
    };

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const cleaned = line.replace(/^\s*IQ\s+/, '   ');
      const parsed = parsePdfRows(cleaned, { minNums: 12, maxNums: 12 });
      if (parsed.length !== 1) continue;
      const r = parsed[0];
      const [overall, rp, us, ms, sm, as_, nse, env, loc, sime, sube, oa] = r.nums;
      rows.push({
        model: mapName(r.label),
        score: overall,
        metrics: { rp, us, ms, sm, as_, nse, env, loc, sime, sube, oa },
      });
    }
    if (rows.length !== 13) throw new Error(`mmra: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
