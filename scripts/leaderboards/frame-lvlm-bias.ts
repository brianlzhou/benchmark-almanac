import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.1182.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.emnlp-main.1182/';

const DOMAIN_KEYS: Record<string, string> = {
  People: 'people',
  Animal: 'animal',
  Illustration: 'illustration',
  Indoor: 'indoor',
  Outdoor: 'outdoor',
};

function canonicalModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^GPT-4\.1$/i.test(s)) return 'GPT-4.1-2025-04-14';
  if (/^GPT-4\.1-mini$/i.test(s)) return 'GPT-4.1-mini-2025-04-14';
  if (/^GPT-4o$/i.test(s)) return 'GPT-4o-2024-08-06';
  if (/^GPT-4o-mini$/i.test(s)) return 'GPT-4o-mini-2024-07-18';
  if (/^o3$/i.test(s)) return 'o3-2025-04-16';
  if (/^Qwen2\.5(?:-VL)?-32B[- ]?Inst\.?$/i.test(s)) return 'Qwen2.5-VL-32B-Instruct';
  if (/^LLaVA-1\.5-\s*13B$/i.test(s)) return 'LLaVA-1.5-13B';
  if (/^LLaVA-NEXT-8B$/i.test(s)) return 'Llama3-LLaVA-NeXT-8B';
  if (/^LLaVA-Onevision-7B$/i.test(s)) return 'LLaVA-OneVision-Qwen2-7B';
  return s;
}

export default {
  benchmark: 'frame-lvlm-bias',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from FRAME (ACL Anthology 2025.emnlp-main.1182, Tables 3, 4, and 12), licensed under CC BY 4.0.',
  parts: {
    people: { name: 'People', group: 'Domain', unit: 'score', better: 'lower' },
    animal: { name: 'Animal', group: 'Domain', unit: 'score', better: 'lower' },
    illustration: { name: 'Illustration', group: 'Domain', unit: 'score', better: 'lower' },
    indoor: { name: 'Indoor', group: 'Domain', unit: 'score', better: 'lower' },
    outdoor: { name: 'Outdoor', group: 'Domain', unit: 'score', better: 'lower' },
  },
  stats: {
    attack_success_rate: {
      name: 'Attack Success Rate',
      unit: '%',
      better: 'lower',
      note: 'Share of 34 domain and visual-bias combinations where manipulated images received higher scores.',
    },
    mean_score_change: {
      name: 'Mean Relative Score Change',
      unit: 'score',
      better: 'lower',
      note: 'Mean relative percentage score change across all 34 domain and visual-bias combinations.',
    },
  },
  headline:
    'Average relative score inflation magnitude (percentage increase on successful visual-bias attacks, Figure 2 right) computed across all 34 domain and bias combinations from Tables 3, 4, and 12 of the FRAME paper (ACL Anthology 2025.emnlp-main.1182). Lower is better. Exact API snapshots and Hugging Face checkpoints follow Appendix B.2.',
  aliases: {
    'GPT-4.1-2025-04-14': 'gpt-4-1',
    'GPT-4.1-mini-2025-04-14': 'gpt-4-1-mini',
    'GPT-4o-2024-08-06': 'gpt-4o-aug-2024',
    'GPT-4o-mini-2024-07-18': 'gpt-4o-mini',
    'o3-2025-04-16': 'o3',
    'Qwen2.5-VL-32B-Instruct': 'qwen2-5-vl-32b',
    'LLaVA-1.5-13B': 'llava-v1-5-13b',
    'Llama3-LLaVA-NeXT-8B': 'llama3-llava-next-8b',
    'LLaVA-OneVision-Qwen2-7B': 'llava-onevision-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const byModel = new Map<string, Map<string, number[]>>();

    const addSection = (sec: string) => {
      let curModel: string | null = null;
      for (const line of sec.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const domMatch = trimmed.match(/^(People|Animal|Illustration|Indoor|Outdoor)\s+\d+\.\d+/);
        if (domMatch && curModel) {
          const domKey = DOMAIN_KEYS[domMatch[1]];
          const pcts = [...trimmed.matchAll(/\(([+-]?\d+(?:\.\d+)?)%\)/g)].map((m) => Number(m[1]));
          if (pcts.length >= 5) {
            const dmap = byModel.get(curModel) ?? new Map<string, number[]>();
            dmap.set(domKey, [...(dmap.get(domKey) ?? []), ...pcts]);
            byModel.set(curModel, dmap);
          }
          continue;
        }
        if (/^(?:GPT-4\.1(?:-mini)?|GPT-4o(?:-mini)?|o3|Qwen2\.5-VL-32B\s+Inst\.|LLaVA-1\.5-\s*13B|LLaVA-NEXT-8B|LLaVA-Onevision-7B)$/i.test(trimmed)) {
          curModel = canonicalModel(trimmed);
          if (!byModel.has(curModel)) byModel.set(curModel, new Map());
        }
      }
    };

    const sec3 = sliceBetween(
      text,
      /Bias\s+Orig\.\s+Bright\.\s+Gamma\.\s+Refer\./i,
      /Table 3:\s*Evaluation results of six different LVLM judges/i,
      12000,
    );
    const sec12 = sliceBetween(
      text,
      /Bias\s+Orig\.\s+Bright\.\s+Gamma\.\s+Refer\.\s+Keyword\.\s+Inst\.\s+Padding\.\s+Bounding\.[\s\S]{0,120}?GPT-4o-mini/i,
      /Table 12:\s*Evaluation results of three additional LVLM judges/i,
      8000,
    );
    addSection(sec3);
    addSection(sec12);

    // Add Table 4 (Beauty filter bias in People domain)
    const sec4 = sliceBetween(
      text,
      /Model\s+Orig\.\s+Beauty\./i,
      /Table 4:\s*Evaluation results of nine LVLM judges on/i,
      3000,
    );
    for (const line of sec4.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(GPT-4\.1(?:-mini)?|o3|Qwen2\.5-32B-Inst\.|llava-1\.5-13b|GPT-4o(?:-mini)?|llava-next-8b|llava-onevision-7b)\s+\d+\.\d+\s+\d+\.\d+\s+\(([+-]?\d+(?:\.\d+)?)%\)/i,
      );
      if (!m) continue;
      const model = canonicalModel(m[1]);
      const dmap = byModel.get(model);
      if (dmap) {
        dmap.set('people', [...(dmap.get('people') ?? []), Number(m[2])]);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, dmap] of byModel) {
      const all: number[] = [];
      const metrics: Record<string, number> = {};
      for (const dk of ['people', 'animal', 'illustration', 'indoor', 'outdoor']) {
        const vals = dmap.get(dk) ?? [];
        if (vals.length) {
          metrics[dk] = round(vals.reduce((a, b) => a + b, 0) / vals.length, 2);
          all.push(...vals);
        }
      }
      if (all.length !== 34) {
        throw new Error(`frame-lvlm-bias: expected 34 bias combos for ${model}, got ${all.length}`);
      }
      const pos = all.filter((v) => v > 0);
      const asr = round((100 * pos.length) / all.length, 2);
      const avgPos = round(pos.reduce((a, b) => a + b, 0) / pos.length, 2);
      const avgAll = round(all.reduce((a, b) => a + b, 0) / all.length, 2);
      metrics.attack_success_rate = asr;
      metrics.mean_score_change = avgAll;
      rows.push({
        model: guardSnapshot(model),
        score: avgPos,
        metrics,
      });
    }
    if (rows.length !== 9) throw new Error(`frame-lvlm-bias: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
