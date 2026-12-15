import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2603.26362';

function canonModel(raw: string): string {
  const s = raw.trim();
  if (/Qwen\s*2\.5\s*VL\s*7B/i.test(s)) return 'Qwen2.5-VL-7B-Instruct';
  if (/DeepSeek\s*Janus\s*Pro\s*7B/i.test(s)) return 'DeepSeek Janus Pro 7B';
  if (/LLaVA\s*Mistral\s*7B/i.test(s)) return 'LLaVA Mistral 7B';
  return s;
}

const board: Leaderboard = {
  benchmark: 'handvqa',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY 4.0 (arXiv:2603.26362)',
  headline: 'Mean zero-shot accuracy (%) across five 3D hand pose descriptors and three datasets (Tables 2 and 3)',
  parts: {
    angle: { name: 'Angle Accuracy', group: 'Task', unit: '%', better: 'higher' },
    distance: { name: 'Distance Accuracy', group: 'Task', unit: '%', better: 'higher' },
    relPosX: { name: 'Relative Position X', group: 'Task', unit: '%', better: 'higher' },
    relPosY: { name: 'Relative Position Y', group: 'Task', unit: '%', better: 'higher' },
    relPosZ: { name: 'Relative Position Z', group: 'Task', unit: '%', better: 'higher' },
    interhand: { name: 'InterHand2.6M', group: 'Dataset', unit: '%', better: 'higher' },
    freihand: { name: 'FreiHAND', group: 'Dataset', unit: '%', better: 'higher' },
    fpha: { name: 'FPHA', group: 'Dataset', unit: '%', better: 'higher' },
  },
  stats: {
    angleMae: { name: 'Angle MAE', unit: 'score', better: 'lower' },
    distanceMae: { name: 'Distance MAE', unit: 'score', better: 'lower' },
  },
  aliases: {
    'DeepSeek Janus Pro 7B': 'janus-pro-7b',
    'LLaVA Mistral 7B': 'llava-v1-6-mistral-7b',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table 2\b/i.test(t.caption) && /Angle and Distance/i.test(t.caption));
    const t3 = tables.find((t) => /Table 3\b/i.test(t.caption) && /Relative Position/i.test(t.caption));
    if (!t2 || !t3) throw new Error('HandVQA Tables 2 and 3 not found');

    interface DsRec {
      angle?: number;
      angleMae?: number;
      dist?: number;
      distMae?: number;
      rx?: number;
      ry?: number;
      rz?: number;
    }
    const byModel = new Map<string, Map<string, DsRec>>();
    const ensure = (m: string, ds: string): DsRec => {
      if (!byModel.has(m)) byModel.set(m, new Map());
      const mm = byModel.get(m)!;
      if (!mm.has(ds)) mm.set(ds, {});
      return mm.get(ds)!;
    };

    for (const r of t2.rows) {
      const tuned = r[1]?.trim() ?? '';
      if (tuned !== '-') continue;
      const model = canonModel(r[0] ?? '');
      const ds = r[2]?.trim() ?? '';
      if (!model || !ds) continue;
      const rec = ensure(model, ds);
      rec.angle = firstNum(r[3]);
      rec.angleMae = firstNum(r[4]);
      rec.dist = firstNum(r[5]);
      rec.distMae = firstNum(r[6]);
    }

    for (const r of t3.rows) {
      const tuned = r[1]?.trim() ?? '';
      if (tuned !== '-') continue;
      const model = canonModel(r[0] ?? '');
      const ds = r[2]?.trim() ?? '';
      if (!model || !ds) continue;
      const rec = ensure(model, ds);
      rec.rx = firstNum(r[3]);
      rec.ry = firstNum(r[4]);
      rec.rz = firstNum(r[5]);
    }

    const avg = (xs: Array<number | undefined>): number | undefined => {
      const vs = xs.filter((x): x is number => x !== undefined);
      return vs.length ? round(vs.reduce((a, b) => a + b, 0) / vs.length, 2) : undefined;
    };

    const rows: LeaderboardRow[] = [];
    for (const [model, dsMap] of byModel) {
      const ih = dsMap.get('InterHand2.6M');
      const fh = dsMap.get('FreiHAND');
      const fp = dsMap.get('FPHA');
      const allDs = [ih, fh, fp].filter((x): x is DsRec => !!x);
      if (allDs.length < 3) continue;

      const angle = avg(allDs.map((d) => d.angle));
      const distance = avg(allDs.map((d) => d.dist));
      const relPosX = avg(allDs.map((d) => d.rx));
      const relPosY = avg(allDs.map((d) => d.ry));
      const relPosZ = avg(allDs.map((d) => d.rz));
      const interhand = avg([ih?.angle, ih?.dist, ih?.rx, ih?.ry, ih?.rz]);
      const freihand = avg([fh?.angle, fh?.dist, fh?.rx, fh?.ry, fh?.rz]);
      const fpha = avg([fp?.angle, fp?.dist, fp?.rx, fp?.ry, fp?.rz]);
      const score = avg([angle, distance, relPosX, relPosY, relPosZ]);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      if (angle !== undefined) metrics.angle = angle;
      if (distance !== undefined) metrics.distance = distance;
      if (relPosX !== undefined) metrics.relPosX = relPosX;
      if (relPosY !== undefined) metrics.relPosY = relPosY;
      if (relPosZ !== undefined) metrics.relPosZ = relPosZ;
      if (interhand !== undefined) metrics.interhand = interhand;
      if (freihand !== undefined) metrics.freihand = freihand;
      if (fpha !== undefined) metrics.fpha = fpha;
      const angleMae = avg(allDs.map((d) => d.angleMae));
      const distanceMae = avg(allDs.map((d) => d.distMae));
      if (angleMae !== undefined) metrics.angleMae = round(angleMae, 3);
      if (distanceMae !== undefined) metrics.distanceMae = round(distanceMae, 3);

      rows.push({ model, score, metrics });
    }
    return rows;
  },
};

export default board;
