import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, cleanLtxCell, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.22143';

function parseOuterRows(figHtml: string): string[][] {
  const flat = figHtml.replace(
    /<table\b[^>]*class="[^"]*\bltx_tabular\b[^"]*"[^>]*>(?![\s\S]*ltx_tbody)[\s\S]*?<\/table>/gi,
    (inner) => cleanLtxCell(inner),
  );
  const rows: string[][] = [];
  for (const tr of flat.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => cleanLtxCell(c[1]));
    if (cells.length >= 1) rows.push(cells);
  }
  return rows;
}

export default {
  benchmark: 'olabench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OlaBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 3.`,
  headline: 'Overall composite customer-service score on OlaBench from Table 3, with dialogue quality, policy compliance, tool calling, risk rate, hallucination rate, latency, CoT length, and response length in stats.',
  stats: {
    dialogueQuality: { name: 'Dialogue Quality', unit: 'score', better: 'higher' },
    policyCompliance: { name: 'Policy Compliance', unit: 'score', better: 'higher' },
    toolCalling: { name: 'Tool Calling', unit: 'score', better: 'higher' },
    riskRate: { name: 'Critical Business Risk Rate', unit: '%', better: 'lower' },
    hallucinationRate: { name: 'Hallucination Rate', unit: '%', better: 'lower' },
    latencySec: { name: 'Latency', unit: 'seconds', better: 'lower' },
    cotLength: { name: 'Chain-of-Thought Length', unit: 'count', better: 'lower' },
    responseLength: { name: 'Response Length', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const figs = [...html.matchAll(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi)].map((m) => m[1]);
    const capOf = (f: string) => {
      const cm = f.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
      return cm ? cleanLtxCell(cm[1]) : '';
    };
    const fig = figs.find((f) => /Table 3:/i.test(capOf(f)) && /OlaBench/i.test(capOf(f)));
    if (!fig) throw new Error('olabench: Table 3 not found');

    let group = '';
    const rows: LeaderboardRow[] = [];
    for (const r of parseOuterRows(fig)) {
      const label = (r[0] ?? '').trim();
      if (!label || /^Model$/i.test(label) || /^General LLMs$/i.test(label)) continue;
      if (/^(?:Qwen3-8B|Qwen3-14B|Proprietary Model-B)$/i.test(label) && firstNum(r[1]) === undefined) {
        group = label;
        continue;
      }
      const overall = firstNum(r[1]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number, number][] = [
        ['dialogueQuality', 2, 2],
        ['policyCompliance', 3, 2],
        ['toolCalling', 4, 2],
        ['riskRate', 5, 1],
        ['hallucinationRate', 6, 1],
        ['latencySec', 7, 2],
        ['cotLength', 8, 0],
        ['responseLength', 9, 0],
      ];
      for (const [k, idx, dp] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, dp);
      }

      // Within Qwen3-8B/14B/Proprietary Model-B sections, "Base Model" is the untouched backbone;
      // Zero-Think and OlaMind-* are fine-tuned variants and must stay separate.
      let modelName = label;
      if (group) {
        modelName = /^Base Model$/i.test(label) ? group : `${group} (${label})`;
      }
      rows.push({
        model: guardSnapshot(modelName),
        score: round(overall, 2),
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`olabench: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
