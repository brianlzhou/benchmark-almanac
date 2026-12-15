import { round } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const SITE = 'https://huggingface.co/spaces/timm/leaderboard';
const BASE = 'https://raw.githubusercontent.com/huggingface/pytorch-image-models/main/results';

const FEEDS = {
  imagenet: `${BASE}/results-imagenet.csv`,
  real: `${BASE}/results-imagenet-real.csv`,
  v2: `${BASE}/results-imagenetv2-matched-frequency.csv`,
  sketch: `${BASE}/results-sketch.csv`,
  imagenetA: `${BASE}/results-imagenet-a.csv`,
  imagenetR: `${BASE}/results-imagenet-r.csv`,
} as const;

function parseCsvMap(csv: string): Map<string, { top1: number; paramsM?: number }> {
  const out = new Map<string, { top1: number; paramsM?: number }>();
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length < 2) return out;
  const hdr = lines[0].split(',').map((h) => h.trim());
  const modelIdx = hdr.indexOf('model');
  const top1Idx = hdr.indexOf('top1');
  const paramIdx = hdr.indexOf('param_count');
  if (modelIdx < 0 || top1Idx < 0) return out;
  for (const line of lines.slice(1)) {
    const cols = line.split(',');
    const model = cols[modelIdx]?.trim();
    const top1 = Number(cols[top1Idx]);
    if (!model || !Number.isFinite(top1)) continue;
    const paramsM = paramIdx >= 0 ? Number(cols[paramIdx]) : Number.NaN;
    const prev = out.get(model);
    if (!prev || top1 > prev.top1) {
      out.set(model, { top1, ...(Number.isFinite(paramsM) && paramsM > 0 ? { paramsM } : {}) });
    }
  }
  return out;
}

export default {
  benchmark: 'timm-imagenet-robustness',
  url: SITE,
  feed: FEEDS.imagenet,
  terms:
    'Live official evaluation CSVs published by Hugging Face pytorch-image-models (timm) and aggregated by the timm leaderboard Space under Apache 2.0.',
  parts: {
    imagenet: { name: 'ImageNet-1k', group: 'Datasets', unit: '%', better: 'higher' },
    real: { name: 'ImageNet-ReaL', group: 'Datasets', unit: '%', better: 'higher' },
    v2: { name: 'ImageNet-V2', group: 'Datasets', unit: '%', better: 'higher' },
    sketch: { name: 'ImageNet-Sketch', group: 'Datasets', unit: '%', better: 'higher' },
    imagenetR: { name: 'ImageNet-R', group: 'Datasets', unit: '%', better: 'higher' },
    imagenetA: { name: 'ImageNet-A', group: 'Datasets', unit: '%', better: 'higher' },
  },
  headline:
    'Average top-1 accuracy (%) across ImageNet-1k, ImageNet-ReaL, ImageNet-V2, ImageNet-Sketch, and ImageNet-R (matching the timm leaderboard default avg_top1 ranking, which excludes ImageNet-A from the average and reports ImageNet-A separately in parts). Higher is better. All entries are open-weight vision checkpoints from pytorch-image-models.',
  aliases: {
    'resnet18.tv_in1k': 'resnet-18',
    'resnet34.tv_in1k': 'resnet-34',
    'resnet50.tv_in1k': 'resnet-50',
    'resnet101.tv_in1k': 'resnet-101',
    'resnet152.tv_in1k': 'resnet-152',
    'vgg16.tv_in1k': 'vgg16',
    'inception_v3.tv_in1k': 'inception-v3',
    'densenet121.tv_in1k': 'densenet-121',
    'vit_base_patch16_224.orig_in21k_ft_in1k': 'vit-b-16',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const entries = await Promise.all(
      (Object.entries(FEEDS) as [keyof typeof FEEDS, string][]).map(async ([k, url]) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`timm-imagenet-robustness: HTTP ${res.status} on ${k}`);
        return [k, parseCsvMap(await res.text())] as const;
      }),
    );
    const maps = Object.fromEntries(entries) as Record<keyof typeof FEEDS, Map<string, { top1: number; paramsM?: number }>>;

    const rows: LeaderboardRow[] = [];
    for (const [model, in1k] of maps.imagenet) {
      const real = maps.real.get(model);
      const v2 = maps.v2.get(model);
      const sketch = maps.sketch.get(model);
      const inr = maps.imagenetR.get(model);
      if (!real || !v2 || !sketch || !inr) continue;
      const ina = maps.imagenetA.get(model);
      const avgTop1 = round((in1k.top1 + real.top1 + v2.top1 + sketch.top1 + inr.top1) / 5, 2);
      const metrics: Record<string, number> = {
        imagenet: round(in1k.top1, 2),
        real: round(real.top1, 2),
        v2: round(v2.top1, 2),
        sketch: round(sketch.top1, 2),
        imagenetR: round(inr.top1, 2),
      };
      if (ina) metrics.imagenetA = round(ina.top1, 2);
      rows.push({
        model,
        score: avgTop1,
        open: true,
        ...(in1k.paramsM ? { params: round(in1k.paramsM / 1000, 4) } : {}),
        metrics,
      });
    }
    if (rows.length < 500) {
      throw new Error(`timm-imagenet-robustness: expected >=500 models, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
