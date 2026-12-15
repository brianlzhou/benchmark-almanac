import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2512.14720';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^Kimi-K2-Instruct$/i.test(s)) return 'Kimi-K2-Instruct (snapshot unspecified)';
  if (/^DeepSeek-V3$/i.test(s)) return guardSnapshot('DeepSeek-V3');
  if (/^GLM-4-(?:32B|9B)-0414$/i.test(s)) return s;
  return guardSnapshot(s);
}

export default {
  benchmark: 'some-social-media',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SoMe (arXiv:${ARXIV}, Table 3), licensed under CC BY 4.0.`,
  parts: {
    red: { name: 'RED', group: 'Social Tasks', unit: '%', better: 'higher' },
    ses: { name: 'SES', group: 'Social Tasks', unit: '%', better: 'higher' },
    mid: { name: 'MID', group: 'Social Tasks', unit: '%', better: 'higher' },
    ubp: { name: 'UBP', group: 'Social Tasks', unit: '%', better: 'higher' },
    uea: { name: 'UEA', group: 'Social Tasks', unit: '%', better: 'higher' },
    ucs: { name: 'UCS', group: 'Social Tasks', unit: '%', better: 'higher' },
    mcr: { name: 'MCR', group: 'Social Tasks', unit: '%', better: 'higher' },
    smq: { name: 'SMQ', group: 'Social Tasks', unit: '%', better: 'higher' },
  },
  headline:
    'Overall average accuracy (%) across all 8 social media agent tasks (RED, SES, MID, UBP, UEA, UCS, MCR, SMQ) in Table 3 of the SoMe paper (arXiv:2512.14720), with each task score in parts. Higher is better. Undated API checkpoints (GPT-4o, Gemini-2.5-Flash, Kimi-K2-Instruct, DeepSeek-V3) are guarded.',
  aliases: {
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Qwen3-32B': 'qwen3-32b',
    'Devstral-Small-2507': 'devstral-small-1-1',
    'Qwen3-14B': 'qwen3-14b',
    'Qwen3-8B': 'qwen3-8b',
    'DeepSeek-R1-0528-Qwen3-8B': 'deepseek-r1-0528-qwen3-8b',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) =>
        /Table 3:/i.test(tbl.caption) &&
        tbl.rows.some((r) => /Devstral-Small-2507/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('some-social-media: Table 3 not found');

    // API access and weight availability differ. The paper names two open API models
    // in the evaluation setup and identifies the closed models in Appendix D.
    const setup = cleanLtxCell(html.match(/<p\b[^>]*\bid="Sx4\.SSx1\.p1\.1"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '');
    const appendix = cleanLtxCell(html.match(/<p\b[^>]*\bid="A4\.p2\.1"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '');
    const source = setup.match(/Though (Kimi-K2-Instruct) and (DeepSeek-V3) are also open-source/);
    if (!source || !setup.includes('Gemini-2.5-Flash') ||
        !appendix.includes('closed-source models (such as Gemini and GPT-4o)'))
      throw new Error('some-social-media: missing weight statements');
    const apiFlags = new Map<string, boolean>([
      ['GPT-4o', false], ['Gemini-2.5-Flash', false], [source[1], true], [source[2], true],
    ]);
    let group: string | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = cleanLtxCell(r[0] ?? '');
      if (raw === 'API-based' || raw === 'Open-source') {
        group = raw;
        continue;
      }
      if (!raw || isRefRow(raw)) continue;
      const vals = r.slice(2, 11).map(firstNum);
      if (vals.some((v) => v === undefined)) continue;
      const [red, ses, mid, ubp, uea, ucs, mcr, smq, avg] = vals as number[];
      const open = group === 'Open-source' ? true : group === 'API-based' ? apiFlags.get(raw) : undefined;
      if (open === undefined || (group === 'Open-source' && apiFlags.has(raw)))
        throw new Error('some-social-media: check group for ' + raw);
      rows.push({
        model: mapModel(raw),
        open,
        score: avg,
        metrics: { red, ses, mid, ubp, uea, ucs, mcr, smq },
      });
    }
    if (rows.length !== 13) throw new Error(`some-social-media: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
