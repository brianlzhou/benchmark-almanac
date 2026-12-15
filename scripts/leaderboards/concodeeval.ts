import { pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-industry.104.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2407.03387';

const SCHEMAS = ['json', 'xml', 'yaml', 'python', 'nl'] as const;

function mapModel(raw: string): string {
  const s = raw.replace(/^3\s+/, '').trim();
  if (/^Llama3 8B$/i.test(s)) return 'Meta-Llama-3-8B-Instruct';
  if (/^Llama3 70B$/i.test(s)) return 'Meta-Llama-3-70B-Instruct';
  if (/^Codellama 34B$/i.test(s)) return 'CodeLlama-34B-Instruct';
  if (/^Granite 8B$/i.test(s)) return 'Granite-8B-Code-Instruct';
  if (/^Granite 20B$/i.test(s)) return 'Granite-20B-Code-Instruct';
  if (/^Granite 34B$/i.test(s)) return 'Granite-34B-Code-Instruct';
  return s;
}

export default {
  benchmark: 'concodeeval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ConCodeEval (ACL 2025 Industry Track, Table 1), licensed under CC BY 4.0.',
  parts: {
    genAvg: { name: 'DSL Generation Average', group: 'Task', unit: '%', better: 'higher' },
    valAvg: { name: 'DSL Validation Average', group: 'Task', unit: '%', better: 'higher' },
    schemaJson: { name: 'JSON Schema Input', group: 'Input Schema', unit: '%', better: 'higher' },
    schemaXml: { name: 'XML Schema Input', group: 'Input Schema', unit: '%', better: 'higher' },
    schemaYaml: { name: 'YAML Schema Input', group: 'Input Schema', unit: '%', better: 'higher' },
    schemaPython: { name: 'Python Schema Input', group: 'Input Schema', unit: '%', better: 'higher' },
    schemaNl: { name: 'Natural Language Input', group: 'Input Schema', unit: '%', better: 'higher' },
    outJson: { name: 'JSON Output', group: 'Output Format', unit: '%', better: 'higher' },
    outYaml: { name: 'YAML Output', group: 'Output Format', unit: '%', better: 'higher' },
    outXml: { name: 'XML Output', group: 'Output Format', unit: '%', better: 'higher' },
  },
  headline:
    'Mean zero-shot accuracy (%) averaged across all five schema input representations (JSON, XML, YAML, Python, and NL), all three output formats (JSON, YAML, and XML), and both DSL generation and validation tasks in Table 1 of the ConCodeEval paper (ACL 2025 Industry Track). Higher is better.',
  aliases: {
    'Meta-Llama-3-8B-Instruct': 'llama-3-8b',
    'Meta-Llama-3-70B-Instruct': 'llama-3-70b',
    'CodeLlama-34B-Instruct': 'codellama-34b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Schema\s+Gen Acc\s+Val Acc\s+Gen Acc\s+Val Acc\s+Gen Acc\s+Val Acc/i,
      /Table 1:/i,
      5000,
    );

    const byModel = new Map<string, number[][]>();
    const modelOrder: string[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(3?\s*(?:Llama3 (?:8|70)B|Granite (?:8|20|34)B|Codellama 34B))\s+(?:(?:JSON|XML|YAML|Python|NL)\s+)?([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/,
      );
      if (!m) continue;
      const model = mapModel(m[1]);
      const nums = m.slice(2, 8).map(Number);
      if (!byModel.has(model)) {
        byModel.set(model, []);
        modelOrder.push(model);
      }
      byModel.get(model)!.push(nums);
    }

    if (modelOrder.length !== 6) throw new Error(`concodeeval: expected 6 models, got ${modelOrder.length}`);
    const avg = (xs: number[]) => round(xs.reduce((a, b) => a + b, 0) / xs.length, 2);

    const rows: LeaderboardRow[] = [];
    for (const model of modelOrder) {
      const blocks = byModel.get(model)!;
      if (blocks.length !== SCHEMAS.length) {
        throw new Error(`concodeeval: expected 5 schema rows for ${model}, got ${blocks.length}`);
      }
      const allNums = blocks.flat();
      const gens = blocks.flatMap((b) => [b[0], b[2], b[4]]);
      const vals = blocks.flatMap((b) => [b[1], b[3], b[5]]);
      const outJson = blocks.flatMap((b) => [b[0], b[1]]);
      const outYaml = blocks.flatMap((b) => [b[2], b[3]]);
      const outXml = blocks.flatMap((b) => [b[4], b[5]]);
      rows.push({
        model,
        score: avg(allNums),
        metrics: {
          genAvg: avg(gens),
          valAvg: avg(vals),
          schemaJson: avg(blocks[0]),
          schemaXml: avg(blocks[1]),
          schemaYaml: avg(blocks[2]),
          schemaPython: avg(blocks[3]),
          schemaNl: avg(blocks[4]),
          outJson: avg(outJson),
          outYaml: avg(outYaml),
          outXml: avg(outXml),
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
