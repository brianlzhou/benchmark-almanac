// The source reports no overall score. The headline is the plain mean of the 4 parts, computed by this importer.
// Audio-NTREX-4L tests simultaneous long-form speech translation from French, Spanish, Portuguese and German into English.
// Table 1 compares Seamless, Hibiki and Hibiki-Zero on Long-form Audio-NTREX-4L. Hibiki is omitted because it reports only French.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2602.11072';
const r2 = (v: number) => Math.round(v * 100) / 100;
const LANGS = ['French', 'Spanish', 'Portuguese', 'German'] as const;

const board: Leaderboard = {
  benchmark: 'audio-ntrex-4l',
  static: 'paper',
  url: 'https://arxiv.org/abs/2602.11072',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2602.11072 with robots.txt allowing HTML access.',
  headline: 'The paper reports per-language Audio-NTREX-4L scores without a four-language average, so this is the plain mean of French, Spanish, Portuguese and German long-form BLEU scores from Table 1.',
  parts: {
    french: { name: 'French', unit: 'score', better: 'higher' },
    spanish: { name: 'Spanish', unit: 'score', better: 'higher' },
    portuguese: { name: 'Portuguese', unit: 'score', better: 'higher' },
    german: { name: 'German', unit: 'score', better: 'higher' },
  },
  stats: {
    asrBleu: { name: 'Mean ASR-BLEU', unit: 'score', better: 'higher' },
    asrComet: { name: 'Mean ASR-COMET', unit: 'score', better: 'higher' },
    speakerSim: { name: 'Mean speaker similarity', unit: '%', better: 'higher' },
    endOffset: { name: 'Mean end offset', unit: 'seconds', better: 'lower' },
    laal: { name: 'Mean LAAL latency', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.some((c) => c === 'Long-form') && g.some((r) => r[0] === 'Seamless') && g.some((r) => r[0] === 'Hibiki-Zero'));
    if (!t) throw new Error('Audio-NTREX-4L Table 1 not found');

    type LangRow = { bleu: number; asrBleu?: number; asrComet?: number; sim?: number; offset?: number; laal?: number };
    const byModel = new Map<string, Map<string, LangRow>>();
    let current = '';
    for (const r of t.slice(3)) {
      const label = (r[0] ?? '').trim();
      if (!label) continue;
      if (!LANGS.includes(label as (typeof LANGS)[number])) {
        current = label;
        byModel.set(current, new Map());
        continue;
      }
      const bleu = num(r[7]);
      if (!current || bleu === undefined) continue;
      byModel.get(current)!.set(label, {
        bleu,
        asrBleu: num(r[8]),
        asrComet: num(r[9]),
        sim: num(r[10]),
        offset: num(r[11]),
        laal: num(r[12]),
      });
    }

    const avg = (xs: (number | undefined)[]) => {
      const vs = xs.filter((v): v is number => v !== undefined);
      return vs.length === 4 ? r2(vs.reduce((a, b) => a + b, 0) / 4) : undefined;
    };

    const rows: LeaderboardRow[] = [];
    for (const [model, langs] of byModel) {
      if (!LANGS.every((l) => langs.has(l))) continue;
      const entries = LANGS.map((l) => langs.get(l)!);
      const metrics: Record<string, number> = {
        french: langs.get('French')!.bleu,
        spanish: langs.get('Spanish')!.bleu,
        portuguese: langs.get('Portuguese')!.bleu,
        german: langs.get('German')!.bleu,
      };
      const asrBleu = avg(entries.map((e) => e.asrBleu));
      const asrComet = avg(entries.map((e) => e.asrComet));
      const speakerSim = avg(entries.map((e) => e.sim));
      const endOffset = avg(entries.map((e) => e.offset));
      const laal = avg(entries.map((e) => e.laal));
      if (asrBleu !== undefined) metrics.asrBleu = asrBleu;
      if (asrComet !== undefined) metrics.asrComet = asrComet;
      if (speakerSim !== undefined) metrics.speakerSim = speakerSim;
      if (endOffset !== undefined) metrics.endOffset = endOffset;
      if (laal !== undefined) metrics.laal = laal;
      rows.push({
        model,
        score: r2(entries.reduce((a, e) => a + e.bleu, 0) / 4),
        metrics,
      });
    }
    return checked(rows, 2);
  },
};

export default board;
